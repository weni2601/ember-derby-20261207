// Ball flight, bouncing, collecting, posts, goals and touchline rulings.
import { GOAL, PITCH, clamp } from './config.js';

export function kickGroundPass(match, passer, aimX, aimY, receiver) {
  const ball = match.ball;
  const dx = aimX - ball.x; const dy = aimY - ball.y;
  const dist = Math.max(24, Math.hypot(dx, dy));
  const speed = clamp(250 + dist * 1.15, 320, 660);
  ball.vx = (dx / dist) * speed; ball.vy = (dy / dist) * speed;
  ball.z = 0; ball.vz = 0; ball.owner = null;
  ball.passTarget = receiver || null; ball.shot = false;
  ball.lastTouch = passer.team; ball.kickCooldown = 0.28; ball.lastKickerId = passer.id;
  passer.facing = Math.atan2(dy, dx);
  match.stats.passes[passer.team]++;
  return speed;
}

export function kickChargedShot(match, shooter, aimX, aimY, charge) {
  const ball = match.ball;
  const dx = aimX - ball.x; const dy = aimY - ball.y;
  const dist = Math.max(30, Math.hypot(dx, dy));
  const speed = 540 + charge * 430;
  ball.vx = (dx / dist) * speed; ball.vy = (dy / dist) * speed;
  ball.vz = 70 + charge * 195; ball.z = 2;
  ball.owner = null; ball.passTarget = null; ball.shot = true;
  ball.lastTouch = shooter.team; ball.kickCooldown = 0.3; ball.lastKickerId = shooter.id;
  shooter.facing = Math.atan2(dy, dx);
  match.stats.shots[shooter.team]++;
  return speed;
}

export function clearBallUpfield(match, player, aimX, aimY) {
  const ball = match.ball;
  const dx = aimX - ball.x; const dy = aimY - ball.y;
  const dist = Math.max(30, Math.hypot(dx, dy));
  ball.vx = (dx / dist) * 560; ball.vy = (dy / dist) * 560;
  ball.vz = 300; ball.z = 2; ball.owner = null; ball.passTarget = null;
  ball.shot = false; ball.lastTouch = player.team; ball.kickCooldown = 0.35; ball.lastKickerId = player.id;
  player.facing = Math.atan2(dy, dx);
}

function tryCollectBall(match, events) {
  const ball = match.ball;
  if (ball.owner) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  let best = null; let bestDist = Infinity;
  for (const player of match.players) {
    if (player.stumble > 0) continue;
    if (ball.kickCooldown > 0 && player.id === ball.lastKickerId) continue;
    let reach = player.role === 'GK' ? 34 : 25;
    if (ball.passTarget && ball.passTarget.id === player.id) reach = 34;
    if (ball.passTarget && player.team !== ball.passTarget.team) reach = 15;
    const d = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (d > reach || d >= bestDist) continue;
    if (player.role === 'GK') { if (ball.z > 48) continue; if (ball.shot && speed > 830 && d > 26) continue; }
    else if (ball.z > 22) continue;
    const intended = ball.passTarget && ball.passTarget.id === player.id;
    if (speed > 470 && !intended && player.role !== 'GK') continue;
    best = player; bestDist = d;
  }
  if (!best) return;
  if (best.role === 'GK' && ball.shot && speed > 300) {
    const away = best.team === 0 ? 1 : -1;
    ball.vx = away * match.rng.range(240, 360);
    ball.vy = (ball.y < PITCH.cy ? -1 : 1) * match.rng.range(120, 300);
    ball.vz = Math.max(ball.vz, 130); ball.shot = false;
    ball.lastTouch = best.team; ball.kickCooldown = 0.4;
    best.dive = 0.55; best.diveDirY = ball.y < best.y ? -1 : 1;
    events.onSave(best);
    return;
  }
  ball.owner = best; best.protect = 0.65; ball.passTarget = null; ball.shot = false;
  ball.vx = best.vx; ball.vy = best.vy; ball.z = 0; ball.vz = 0;
  ball.lastTouch = best.team;
  events.onCollect(best);
}

export function stepBall(match, dt, events) {
  const ball = match.ball;
  ball.kickCooldown = Math.max(0, ball.kickCooldown - dt);
  ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.pop();

  if (ball.owner) {
    const owner = ball.owner;
    ball.x = owner.x + Math.cos(owner.facing) * 21;
    ball.y = owner.y + Math.sin(owner.facing) * 21;
    ball.vx = owner.vx; ball.vy = owner.vy; ball.z = 0; ball.vz = 0;
    return;
  }

  ball.x += ball.vx * dt; ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt; ball.vz -= 920 * dt;
    const drag = Math.exp(-0.12 * dt); ball.vx *= drag; ball.vy *= drag;
    if (ball.z <= 0) {
      ball.z = 0;
      if (Math.abs(ball.vz) > 150) { ball.vz = -ball.vz * 0.42; events.onBounce(); }
      else ball.vz = 0;
    }
  } else {
    const friction = Math.exp(-0.95 * dt); ball.vx *= friction; ball.vy *= friction;
    if (Math.hypot(ball.vx, ball.vy) < 7) { ball.vx = 0; ball.vy = 0; }
  }

  // Uprights: a firm clang and the ball spins back into play.
  for (const postX of [PITCH.left, PITCH.right]) {
    for (const postY of [PITCH.cy - GOAL.halfMouth, PITCH.cy + GOAL.halfMouth]) {
      if (Math.hypot(ball.x - postX, ball.y - postY) < 13 && ball.z < GOAL.barHeight + 8) {
        ball.vx = -ball.vx * 0.62; ball.vy += (ball.y < postY ? -90 : 90);
        ball.x += ball.vx * 0.03; ball.shot = false;
        events.onPost();
      }
    }
  }

  const inMouth = Math.abs(ball.y - PITCH.cy) < GOAL.halfMouth - 4;
  if (inMouth && ball.z < GOAL.barHeight) {
    if (ball.x < PITCH.left - 8) { events.onGoal(1); return; }
    if (ball.x > PITCH.right + 8) { events.onGoal(0); return; }
  }
  if (ball.y < PITCH.top - 6 || ball.y > PITCH.bottom + 6) {
    events.onOutOfPlay('throw', ball.x, clamp(ball.y, PITCH.top, PITCH.bottom)); return;
  }
  if (ball.x < PITCH.left - 10 || ball.x > PITCH.right + 10) {
    const defendingTeam = ball.x < PITCH.left ? 0 : 1;
    const kind = ball.lastTouch === defendingTeam ? 'corner' : 'goalkick';
    events.onOutOfPlay(kind, ball.x, ball.y); return;
  }
  tryCollectBall(match, events);
}
