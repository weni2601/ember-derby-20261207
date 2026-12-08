// Formation shape, pressing, supporting runs, goalkeeping and tackling.
import { PITCH, attackDirection, clamp, distance, goalCentre } from './config.js';
import { clearBallUpfield, kickChargedShot, kickGroundPass } from './ball-physics.js';
import { teamPlayers } from './match-state.js';

export function steerPlayerToward(player, targetX, targetY, speedScale, dt) {
  const dx = targetX - player.x; const dy = targetY - player.y;
  const dist = Math.hypot(dx, dy);
  const topSpeed = player.pace * speedScale * (0.72 + player.stamina * 0.28);
  let wantX = 0; let wantY = 0;
  if (dist > 4) {
    const speed = Math.min(topSpeed, dist * 4.2);
    wantX = (dx / dist) * speed; wantY = (dy / dist) * speed;
  }
  const blend = 1 - Math.exp(-7 * dt);
  player.vx += (wantX - player.vx) * blend;
  player.vy += (wantY - player.vy) * blend;
  player.x += player.vx * dt; player.y += player.vy * dt;
  const moving = Math.hypot(player.vx, player.vy);
  if (moving > 24) {
    player.facing = Math.atan2(player.vy, player.vx);
    player.runPhase += dt * moving * 0.055;
  }
  if (moving > player.pace * 0.94) player.stamina = clamp(player.stamina - dt * 0.10, 0.25, 1);
  else player.stamina = clamp(player.stamina + dt * 0.045, 0.25, 1);
  player.x = clamp(player.x, PITCH.left - 34, PITCH.right + 34);
  player.y = clamp(player.y, PITCH.top - 26, PITCH.bottom + 26);
}

export function resolvePlayerSpacing(match) {
  const players = match.players;
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i]; const b = players[j];
      const dx = b.x - a.x; const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 27) {
        const push = (27 - d) / 2;
        a.x -= (dx / d) * push; a.y -= (dy / d) * push;
        b.x += (dx / d) * push; b.y += (dy / d) * push;
      }
    }
  }
}

export function attemptTackle(match, tackler, events) {
  const ball = match.ball;
  if (!ball.owner || ball.owner.team === tackler.team || tackler.tackleCooldown > 0 || tackler.stumble > 0) return false;
  if (match.tackleGate[tackler.team] > 0) return false;
  match.tackleGate[tackler.team] = 1.25;
  const carrier = ball.owner;
  const dist = distance(tackler, carrier);
  tackler.tackleCooldown = 1.15;
  tackler.facing = Math.atan2(carrier.y - tackler.y, carrier.x - tackler.x);
  if (dist > 46) { tackler.stumble = 0.32; return false; }
  let chance = clamp(0.74 - dist * 0.010 + (tackler.stamina - 0.6) * 0.18, 0.22, 0.64);
  if (carrier.protect > 0) chance *= 0.45;
  match.stats.tackles[tackler.team]++;
  if (match.rng.chance(chance)) {
    carrier.stumble = 0.55;
    if (match.rng.chance(0.62)) {
      ball.owner = tackler; ball.lastTouch = tackler.team; ball.shot = false; ball.passTarget = null;
      events.onCollect(tackler);
    } else {
      ball.owner = null; ball.lastTouch = tackler.team; ball.kickCooldown = 0.18;
      ball.vx = Math.cos(tackler.facing) * 190; ball.vy = Math.sin(tackler.facing) * 190;
    }
    events.onTackle(tackler, true);
    return true;
  }
  tackler.stumble = 0.6;
  events.onTackle(tackler, false);
  return false;
}

function choosePassReceiver(match, passer) {
  const dir = attackDirection(passer.team);
  let best = null; let bestScore = -Infinity;
  for (const mate of teamPlayers(match, passer.team)) {
    if (mate.id === passer.id || mate.role === 'GK') continue;
    const forward = (mate.x - passer.x) * dir;
    let nearestOpponent = Infinity;
    for (const opp of teamPlayers(match, 1 - passer.team)) nearestOpponent = Math.min(nearestOpponent, distance(mate, opp));
    const score = forward * 0.9 + Math.min(nearestOpponent, 170) * 0.8 - distance(passer, mate) * 0.22 + match.rng.range(0, 45);
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

function carrierDecision(match, player, dt, events) {
  player.decisionTimer -= dt;
  const goal = goalCentre(1 - player.team);
  const distToGoal = distance(player, goal);
  let nearestOpponent = null; let nearestDist = Infinity;
  for (const opp of teamPlayers(match, 1 - player.team)) {
    const d = distance(player, opp);
    if (d < nearestDist) { nearestDist = d; nearestOpponent = opp; }
  }
  if (player.role === 'GK') {
    if (player.decisionTimer <= 0) {
      const mate = choosePassReceiver(match, player);
      if (mate) { kickGroundPass(match, player, mate.x, mate.y, mate); events.onKick(0.55); }
      else { clearBallUpfield(match, player, PITCH.cx, PITCH.cy); events.onKick(0.8); }
    }
    return { x: player.x, y: player.y, speed: 0.2 };
  }
  if (player.decisionTimer <= 0) {
    player.decisionTimer = match.rng.range(0.55, 1.15);
    const shootingRange = distToGoal < 305 && Math.abs(player.y - PITCH.cy) < 235;
    if (shootingRange && match.rng.chance(0.52)) {
      const cornerY = PITCH.cy + (match.rng.chance(0.5) ? -50 : 50) + match.rng.range(-8, 8);
      kickChargedShot(match, player, goal.x, cornerY, clamp(0.45 + distToGoal / 620, 0.5, 0.95));
      events.onKick(0.9);
      return { x: player.x, y: player.y, speed: 0.3 };
    }
    if ((nearestDist < 92 && match.rng.chance(0.78)) || match.rng.chance(0.30)) {
      const mate = choosePassReceiver(match, player);
      if (mate) {
        const lead = 0.32;
        kickGroundPass(match, player, mate.x + mate.vx * lead, mate.y + mate.vy * lead, mate);
        events.onKick(0.45);
        return { x: player.x, y: player.y, speed: 0.4 };
      }
    }
  }
  // Dribble at goal, veering away from the closest challenger.
  let targetX = goal.x; let targetY = PITCH.cy + clamp((player.y - PITCH.cy) * 0.55, -120, 120);
  if (nearestOpponent && nearestDist < 120) {
    targetY += (player.y < nearestOpponent.y ? -95 : 95);
    targetX += attackDirection(player.team) * 60;
  }
  if (nearestDist < 78) player.decisionTimer = Math.min(player.decisionTimer, 0.14);
  return { x: targetX, y: clamp(targetY, PITCH.top + 24, PITCH.bottom - 24), speed: 0.97 };
}

function goalkeeperTarget(match, keeper) {
  const ball = match.ball;
  const goal = goalCentre(keeper.team);
  const intoPitch = attackDirection(keeper.team);
  const ballDist = distance(ball, goal);
  const offLine = clamp(96 - ballDist * 0.10, 20, 74);
  let targetX = goal.x + intoPitch * offLine;
  let targetY = PITCH.cy + clamp((ball.y - PITCH.cy) * 0.58, -82, 82);
  const headingAtGoal = ball.shot && Math.sign(ball.vx) === -intoPitch && ballDist < 305;
  if (headingAtGoal) {
    const seconds = Math.max(0, (goal.x - ball.x) / (ball.vx || 1));
    targetY = clamp(ball.y + ball.vy * seconds, PITCH.cy - 92, PITCH.cy + 92);
    targetX = goal.x + intoPitch * 16;
    if (ballDist < 190 && Math.abs(targetY - keeper.y) > 34) {
      keeper.dive = Math.max(keeper.dive, 0.5);
      keeper.diveDirY = targetY < keeper.y ? -1 : 1;
    }
  }
  return { x: targetX, y: targetY, speed: headingAtGoal ? 1.52 : 1.05 };
}

function shapeTarget(match, player) {
  const ball = match.ball;
  const shiftX = (ball.x - PITCH.cx) * 0.30;
  const shiftY = (ball.y - PITCH.cy) * 0.14;
  let x = player.home.x + shiftX;
  let y = player.home.y + shiftY;
  const ownBall = ball.owner && ball.owner.team === player.team;
  if (ownBall && player.role === 'FW') {
    x += attackDirection(player.team) * 118;
    y = player.home.y + (ball.y < PITCH.cy ? 42 : -42) * (player.slot === 4 ? 1 : -1) * 0.4;
  }
  if (ownBall && player.role === 'MF') x += attackDirection(player.team) * 55;
  return { x: clamp(x, PITCH.left + 26, PITCH.right - 26), y: clamp(y, PITCH.top + 26, PITCH.bottom - 26), speed: 0.82 };
}

export function updateAiPlayer(match, player, dt, events) {
  player.tackleCooldown = Math.max(0, player.tackleCooldown - dt);
  player.stumble = Math.max(0, player.stumble - dt);
  player.dive = Math.max(0, player.dive - dt);
  player.protect = Math.max(0, player.protect - dt);
  if (player.stumble > 0) { steerPlayerToward(player, player.x, player.y, 0.1, dt); return; }
  const ball = match.ball;

  if (ball.owner && ball.owner.id === player.id) {
    const plan = carrierDecision(match, player, dt, events);
    if (ball.owner && ball.owner.id === player.id) steerPlayerToward(player, plan.x, plan.y, plan.speed, dt);
    return;
  }
  if (player.role === 'GK') {
    const plan = goalkeeperTarget(match, player);
    steerPlayerToward(player, plan.x, plan.y, plan.speed, dt);
    return;
  }
  if (ball.passTarget && ball.passTarget.id === player.id) {
    steerPlayerToward(player, ball.x + ball.vx * 0.16, ball.y + ball.vy * 0.16, 1.08, dt);
    return;
  }
  const mates = teamPlayers(match, player.team).filter((p) => p.role !== 'GK');
  const rankedByBall = [...mates].sort((a, b) => distance(a, ball) - distance(b, ball));
  const rank = rankedByBall.findIndex((p) => p.id === player.id);

  if (!ball.owner) {
    if (rank === 0) { steerPlayerToward(player, ball.x + ball.vx * 0.14, ball.y + ball.vy * 0.14, 1.1, dt); return; }
  } else if (ball.owner.team !== player.team) {
    if (rank === 0) {
      steerPlayerToward(player, ball.owner.x, ball.owner.y, 1.05, dt);
      if (distance(player, ball.owner) < 38) attemptTackle(match, player, events);
      return;
    }
    if (rank === 1) {
      const goal = goalCentre(player.team);
      const containX = (ball.owner.x + goal.x) / 2;
      const containY = (ball.owner.y + goal.y) / 2;
      steerPlayerToward(player, containX, containY, 0.95, dt);
      return;
    }
  }
  const plan = shapeTarget(match, player);
  steerPlayerToward(player, plan.x, plan.y, plan.speed, dt);
}
