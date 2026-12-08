// Wiring: fixed-step match loop, human control, phases and drawing order.
import { MATCH, PITCH, TEAMS, VIEW, clamp, distance } from './config.js';
import { activePlayer, arrangeKickoff, burstConfetti, createMatch, nearestOutfielder, showBanner, showMessage, stepConfetti, teamPlayers } from './match-state.js';
import { kickChargedShot, kickGroundPass, stepBall } from './ball-physics.js';
import { attemptTackle, resolvePlayerSpacing, steerPlayerToward, updateAiPlayer } from './player-ai.js';
import { createCrowd, drawConfetti, drawStandsAndCrowd } from './crowd-and-stands-render.js';
import { drawPitchAndGoals } from './pitch-and-goals-render.js';
import { drawBallWithTrail, drawFootballer, drawPlayerShadow } from './players-and-ball-render.js';
import { clockText, drawAimMarker, drawBanner, drawBottomHud, drawFullTimeOverlay, drawMessageToast, drawPauseOverlay, drawScoreboard } from './scoreboard-and-hud-render.js';
import { createInput } from './keyboard-mouse-input.js';
import { createMatchAudio } from './whistle-and-crowd-audio.js';
import { seedFromText } from './seeded-random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const demoSeed = params.get('demo');
const isDemo = demoSeed !== null;
const speedMultiplier = clamp(Number(params.get('speed') || 1), 1, 40);
const sceneName = params.get('scene');
const baseSeed = isDemo ? seedFromText(demoSeed || 'derby') : (Date.now() % 2147483647);
let rematches = 0;
let match = createMatch(baseSeed);
let paused = false;
let switchTimer = 0;
const crowd = createCrowd();
const audio = createMatchAudio();
let renderTime = 0;

function placePlayer(player, x, y, facing) {
  player.x = x; player.y = y; player.vx = 0; player.vy = 0;
  if (facing !== undefined) player.facing = facing;
}
function bySlot(team, slot) { return teamPlayers(match, team)[slot]; }

function arrangeShowcaseScene(name) {
  match.phase = 'play';
  if (name === 'cover') {
    match.score = [2, 1]; match.clockMinutes = 63.42;
    const spots = [
      [118, 360, 0], [330, 205, 0.2], [318, 520, -0.2], [560, 392, 0.1], [762, 322, -0.12], [690, 512, -0.4],
      [1162, 360, Math.PI], [958, 190, Math.PI], [972, 528, Math.PI], [852, 430, Math.PI + 0.4], [520, 250, Math.PI], [610, 560, Math.PI - 0.3],
    ];
    match.players.forEach((player, i) => placePlayer(player, spots[i][0], spots[i][1], spots[i][2]));
    match.ball.owner = bySlot(0, 4); match.ball.lastTouch = 0;
    match.ball.x = 784; match.ball.y = 320; match.ball.trail = [];
    match.activeId = bySlot(0, 4).id;
    input.mouse.x = 1015; input.mouse.y = 292;
    match.excitement = 0.25;
  } else if (name === 'shot') {
    match.score = [1, 1]; match.clockMinutes = 78.18;
    const spots = [
      [118, 360, 0], [360, 215, 0.2], [350, 515, -0.2], [640, 405, 0], [928, 414, -0.55], [725, 255, -0.2],
      [1158, 302, Math.PI], [1010, 505, Math.PI], [965, 205, Math.PI], [790, 355, Math.PI], [560, 270, Math.PI], [600, 545, Math.PI],
    ];
    match.players.forEach((player, i) => placePlayer(player, spots[i][0], spots[i][1], spots[i][2]));
    bySlot(1, 0).dive = 0.6; bySlot(1, 0).diveDirY = -1;
    match.ball.owner = null; match.ball.shot = true; match.ball.lastTouch = 0;
    match.ball.x = 992; match.ball.y = 382; match.ball.z = 42; match.ball.vz = 90;
    match.ball.vx = 760; match.ball.vy = -175;
    match.ball.trail = Array.from({ length: 12 }, (_, i) => ({ x: 992 - i * 13, y: 382 + i * 3.2, z: Math.max(0, 42 - i * 3.4) }));
    match.activeId = bySlot(0, 4).id;
    input.mouse.x = 1204; input.mouse.y = 318;
    match.excitement = 0.45;
  } else if (name === 'goal') {
    match.score = [3, 1]; match.clockMinutes = 84.07;
    match.phase = 'goal'; match.phaseTimer = 2.6;
    const spots = [
      [150, 360, 0], [430, 230, 0], [420, 505, 0], [700, 400, -0.3], [1085, 520, -0.7], [820, 250, 0],
      [1145, 430, Math.PI], [980, 215, Math.PI], [990, 520, Math.PI], [760, 330, Math.PI], [560, 265, Math.PI], [610, 545, Math.PI],
    ];
    match.players.forEach((player, i) => placePlayer(player, spots[i][0], spots[i][1], spots[i][2]));
    match.ball.owner = null; match.ball.x = 1224; match.ball.y = 338; match.ball.z = 8;
    match.ball.trail = [];
    match.activeId = bySlot(0, 4).id;
    match.excitement = 1;
    showBanner(match, 'GOAL!', 'Ember Foxes stretch the lead', 2.6);
    burstConfetti(match, 1120, 330, ['#ff7a29', '#ffd23f', '#ffffff', '#19c2b8']);
    burstConfetti(match, 640, 150, ['#ff7a29', '#ffd23f', '#ffffff']);
    for (let i = 0; i < 34; i++) stepConfetti(match, 1 / 60);
  } else if (name === 'fulltime') {
    match.score = [3, 2]; match.clockMinutes = 90;
    match.phase = 'fulltime';
    match.stats = { shots: [11, 9], passes: [64, 57], tackles: [14, 12] };
    const spots = [
      [150, 360, 0], [360, 220, 0], [350, 510, 0], [580, 390, 0], [760, 300, 0], [700, 500, 0],
      [1130, 360, Math.PI], [940, 215, Math.PI], [950, 515, Math.PI], [800, 430, Math.PI], [560, 260, Math.PI], [620, 545, Math.PI],
    ];
    match.players.forEach((player, i) => placePlayer(player, spots[i][0], spots[i][1], spots[i][2]));
    match.ball.owner = null; match.ball.x = PITCH.cx; match.ball.y = PITCH.cy; match.ball.trail = [];
    match.excitement = 0.7;
    burstConfetti(match, 640, 130, ['#ff7a29', '#ffd23f', '#ffffff', '#19c2b8']);
    for (let i = 0; i < 26; i++) stepConfetti(match, 1 / 60);
  }
}

function resetMatch() {
  rematches++;
  match = createMatch(baseSeed + rematches * 7919);
  paused = false;
}

const events = {
  onKick(power) { audio.kick(power); },
  onCollect(player) {
    if (player.team === 0 && !isDemo) match.activeId = player.id;
    if (player.role === 'GK') player.decisionTimer = 0.9;
  },
  onSave(keeper) {
    showMessage(match, `Saved by the ${TEAMS[keeper.team].name} keeper!`);
    match.excitement = Math.max(match.excitement, 0.55);
  },
  onPost() { showMessage(match, 'Off the post!'); audio.post(); match.excitement = Math.max(match.excitement, 0.6); },
  onBounce() {},
  onTackle(tackler, won) {
    if (won) showMessage(match, `${TEAMS[tackler.team].short} win it back with a tackle`, 1.5);
  },
  onGoal(team) {
    if (match.phase !== 'play') return;
    match.score[team]++;
    match.phase = 'goal'; match.phaseTimer = 3.0; match.lastScorer = team;
    match.charging = false; match.charge = 0;
    match.excitement = 1;
    showBanner(match, 'GOAL!', `${TEAMS[team].name} score at ${clockText(match)}`, 3.0);
    const goalX = team === 0 ? PITCH.right - 60 : PITCH.left + 60;
    burstConfetti(match, goalX, PITCH.cy - 30, [TEAMS[team].banner, '#ffd23f', '#ffffff', TEAMS[1 - team].banner]);
    burstConfetti(match, PITCH.cx, 140, [TEAMS[team].banner, '#ffffff', '#ffd23f']);
    audio.crowdSwell(); audio.whistle(false);
  },
  onOutOfPlay(kind, x, y) {
    if (match.phase !== 'play') return;
    const ball = match.ball;
    match.charging = false; match.charge = 0;
    let team; let label;
    if (kind === 'throw') {
      team = 1 - ball.lastTouch; label = 'Throw-in';
      ball.x = clamp(x, PITCH.left + 30, PITCH.right - 30);
      ball.y = y <= PITCH.cy ? PITCH.top + 8 : PITCH.bottom - 8;
    } else if (kind === 'corner') {
      const defending = x < PITCH.left ? 0 : 1;
      team = 1 - defending; label = 'Corner kick';
      ball.x = defending === 0 ? PITCH.left + 10 : PITCH.right - 10;
      ball.y = y < PITCH.cy ? PITCH.top + 10 : PITCH.bottom - 10;
    } else {
      team = x < PITCH.left ? 0 : 1; label = 'Goal kick';
      ball.x = team === 0 ? PITCH.left + 52 : PITCH.right - 52;
      ball.y = PITCH.cy;
    }
    ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0; ball.shot = false; ball.passTarget = null;
    const taker = kind === 'goalkick'
      ? teamPlayers(match, team)[0]
      : nearestOutfielder(match, team, ball);
    taker.x = clamp(ball.x + (team === 0 ? -24 : 24), PITCH.left + 12, PITCH.right - 12);
    taker.y = clamp(ball.y + (ball.y < PITCH.cy ? 20 : -20), PITCH.top + 14, PITCH.bottom - 14);
    taker.vx = 0; taker.vy = 0;
    taker.facing = Math.atan2(ball.y - taker.y, ball.x - taker.x);
    ball.owner = taker; ball.lastTouch = team; ball.kickCooldown = 0.4;
    if (taker.role === 'GK') taker.decisionTimer = 1.0;
    match.restartKind = kind;
    match.phase = 'restart'; match.phaseTimer = 0.95;
    showMessage(match, `${label} — ${TEAMS[team].name}`);
    audio.whistle(false);
    if (!isDemo) match.activeId = team === 0 ? taker.id : nearestOutfielder(match, 0, ball).id;
  },
};

function humanPassOrTackle(mouse) {
  if (match.phase === 'fulltime') { resetMatch(); return; }
  if (paused || isDemo || match.phase !== 'play') return;
  const ball = match.ball;
  if (ball.owner && ball.owner.team === 0) {
    const passer = ball.owner;
    let receiver = null; let bestScore = Infinity;
    for (const mate of teamPlayers(match, 0)) {
      if (mate.id === passer.id || mate.role === 'GK') continue;
      const score = Math.hypot(mate.x - mouse.x, mate.y - mouse.y) + distance(passer, mate) * 0.08;
      if (score < bestScore) { bestScore = score; receiver = mate; }
    }
    const nearAim = receiver && Math.hypot(receiver.x - mouse.x, receiver.y - mouse.y) < 175;
    const aimX = nearAim ? receiver.x + receiver.vx * 0.30 : clamp(mouse.x, PITCH.left + 8, PITCH.right - 8);
    const aimY = nearAim ? receiver.y + receiver.vy * 0.30 : clamp(mouse.y, PITCH.top + 8, PITCH.bottom - 8);
    kickGroundPass(match, passer, aimX, aimY, nearAim ? receiver : null);
    audio.kick(0.45);
  } else {
    const player = activePlayer(match);
    if (player) attemptTackle(match, player, events);
  }
}

const input = createInput(canvas, {
  firstGesture() { audio.unlock(); },
  passPressed: humanPassOrTackle,
  shotChargeStarted() {
    if (paused || isDemo || match.phase !== 'play') return;
    if (match.ball.owner && match.ball.owner.team === 0) { match.charging = true; match.charge = 0; }
  },
  shotReleased(mouse) {
    if (!match.charging) return;
    match.charging = false;
    if (paused || isDemo || match.phase !== 'play') { match.charge = 0; return; }
    const shooter = match.ball.owner;
    if (shooter && shooter.team === 0) {
      kickChargedShot(match, shooter, mouse.x, mouse.y, Math.max(0.18, match.charge));
      audio.kick(0.55 + match.charge * 0.45);
    }
    match.charge = 0;
  },
  tacklePressed() {
    if (paused || isDemo || match.phase !== 'play') return;
    const player = activePlayer(match);
    if (player) attemptTackle(match, player, events);
  },
  switchPressed() {
    if (isDemo) return;
    const outfield = teamPlayers(match, 0).filter((p) => p.role !== 'GK')
      .sort((a, b) => distance(a, match.ball) - distance(b, match.ball));
    const index = outfield.findIndex((p) => p.id === match.activeId);
    match.activeId = outfield[(index + 1) % outfield.length].id;
    match.switchLock = 1.4;
  },
  pausePressed() { if (match.phase !== 'fulltime') paused = !paused; },
  restartPressed() { resetMatch(); },
  confirmPressed() { if (match.phase === 'fulltime') resetMatch(); },
});

function updateHumanPlayer(dt) {
  const player = activePlayer(match);
  if (!player) return;
  player.tackleCooldown = Math.max(0, player.tackleCooldown - dt);
  player.stumble = Math.max(0, player.stumble - dt);
  player.dive = Math.max(0, player.dive - dt);
  player.protect = Math.max(0, player.protect - dt);
  if (player.stumble > 0) { steerPlayerToward(player, player.x, player.y, 0.1, dt); return; }
  const move = input.moveVector();
  const sprint = input.sprinting() && player.stamina > 0.05 && move.active;
  if (sprint) player.stamina = clamp(player.stamina - dt * 0.24, 0, 1);
  const carrierSlow = match.ball.owner && match.ball.owner.id === player.id ? 0.92 : 1;
  if (move.active) {
    steerPlayerToward(player, player.x + move.x * 130, player.y + move.y * 130, (sprint ? 1.30 : 1.04) * carrierSlow, dt);
  } else {
    steerPlayerToward(player, player.x, player.y, 0.2, dt);
    if (match.ball.owner && match.ball.owner.id === player.id) {
      player.facing = Math.atan2(input.mouse.y - player.y, input.mouse.x - player.x);
    }
  }
}

function updateMatch(dt) {
  match.elapsed += dt;
  match.bannerTimer = Math.max(0, match.bannerTimer - dt);
  match.messageTimer = Math.max(0, match.messageTimer - dt);
  match.excitement = Math.max(0.12, match.excitement - dt * 0.22);
  match.tackleGate[0] = Math.max(0, match.tackleGate[0] - dt);
  match.tackleGate[1] = Math.max(0, match.tackleGate[1] - dt);
  stepConfetti(match, dt);
  if (paused) return;

  if (match.phase === 'kickoff' || match.phase === 'restart') {
    match.phaseTimer -= dt;
    for (const player of match.players) {
      if (!isDemo && player.id === match.activeId && match.phase === 'restart') continue;
      if (match.ball.owner && player.id === match.ball.owner.id) continue;
      if (player.role !== 'GK') {
        const plan = match.phase === 'kickoff' ? player.home : { x: player.home.x + (match.ball.x - PITCH.cx) * 0.2, y: player.home.y };
        steerPlayerToward(player, plan.x, plan.y, 0.55, dt);
      }
    }
    if (match.ball.owner) {
      const owner = match.ball.owner;
      match.ball.x = owner.x + Math.cos(owner.facing) * 21;
      match.ball.y = owner.y + Math.sin(owner.facing) * 21;
    }
    if (match.phaseTimer <= 0) {
      match.phase = 'play';
      audio.whistle(false);
      if (match.ball.owner && match.ball.owner.role === 'GK') match.ball.owner.decisionTimer = 0.7;
      if (match.ball.owner && match.ball.owner.team === 1) match.ball.owner.decisionTimer = Math.min(match.ball.owner.decisionTimer || 0.6, 0.6);
    }
    return;
  }

  if (match.phase === 'goal') {
    match.phaseTimer -= dt;
    match.ball.x += match.ball.vx * dt; match.ball.y += match.ball.vy * dt;
    match.ball.vx *= Math.exp(-3.2 * dt); match.ball.vy *= Math.exp(-3.2 * dt);
    match.ball.z = Math.max(0, match.ball.z - 60 * dt);
    for (const player of match.players) {
      if (player.team === match.lastScorer) player.runPhase += dt * 9;
      steerPlayerToward(player, player.home.x, player.home.y, 0.35, dt);
    }
    if (match.phaseTimer <= 0) {
      arrangeKickoff(match, 1 - match.lastScorer);
      match.phase = 'kickoff'; match.phaseTimer = 1.0;
    }
    return;
  }

  if (match.phase === 'fulltime') {
    for (const player of match.players) steerPlayerToward(player, player.x, player.y, 0.1, dt);
    return;
  }

  // Live play.
  match.clockMinutes += dt * (MATCH.minutes / MATCH.realSeconds);
  if (match.clockMinutes >= MATCH.minutes) {
    match.clockMinutes = MATCH.minutes;
    match.phase = 'fulltime'; match.charging = false;
    match.excitement = 0.85;
    burstConfetti(match, PITCH.cx, 150, ['#ff7a29', '#ffd23f', '#ffffff', '#19c2b8']);
    audio.whistle(true); audio.crowdSwell();
    return;
  }
  if (match.charging) {
    if (!match.ball.owner || match.ball.owner.team !== 0) { match.charging = false; match.charge = 0; }
    else match.charge = clamp(match.charge + dt / 0.85, 0, 1);
  }
  if (!isDemo) {
    switchTimer -= dt;
    match.switchLock = Math.max(0, match.switchLock - dt);
    if (match.ball.owner && match.ball.owner.team === 0) match.activeId = match.ball.owner.id;
    else if (switchTimer <= 0 && match.switchLock <= 0) {
      switchTimer = 0.3;
      match.activeId = nearestOutfielder(match, 0, match.ball).id;
    }
  }
  for (const player of match.players) {
    if (!isDemo && player.id === match.activeId) updateHumanPlayer(dt);
    else updateAiPlayer(match, player, dt, events);
  }
  resolvePlayerSpacing(match);
  stepBall(match, dt, events);
}

function render() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawStandsAndCrowd(ctx, crowd, renderTime, match.excitement);
  drawPitchAndGoals(ctx);
  if (!isDemo && !sceneName) drawAimMarker(ctx, match, input.mouse);
  if (sceneName === 'cover') drawAimMarker(ctx, match, input.mouse);
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayerShadow(ctx, player);
  for (const player of sorted) {
    drawFootballer(ctx, player, !isDemo && player.id === match.activeId, renderTime);
  }
  drawBallWithTrail(ctx, match.ball);
  drawConfetti(ctx, match.confetti);
  drawScoreboard(ctx, match);
  drawBottomHud(ctx, match);
  drawBanner(ctx, match);
  drawMessageToast(ctx, match);
  if (paused) drawPauseOverlay(ctx);
  if (match.phase === 'fulltime') drawFullTimeOverlay(ctx, match);
}

if (sceneName) arrangeShowcaseScene(sceneName);

const STEP = 1 / 60;
let accumulator = 0; let lastTimestamp = performance.now();
function frame(now) {
  const frameSeconds = Math.min(0.1, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  renderTime += frameSeconds;
  if (!sceneName) {
    accumulator += frameSeconds * speedMultiplier;
    let guard = 0;
    while (accumulator >= STEP && guard < 2400) { updateMatch(STEP); accumulator -= STEP; guard++; }
    if (guard >= 2400) accumulator = 0;
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small read-only handle so automated play-tests can check the match state.
window.__emberDerby = {
  snapshot() {
    return {
      phase: match.phase, score: [...match.score], clock: match.clockMinutes,
      ballOwnerTeam: match.ball.owner ? match.ball.owner.team : null,
      ball: { x: match.ball.x, y: match.ball.y, z: match.ball.z },
      activeId: match.activeId, elapsed: match.elapsed, stats: JSON.parse(JSON.stringify(match.stats)),
      players: match.players.map((p) => ({ id: p.id, team: p.team, role: p.role, x: p.x, y: p.y, stamina: p.stamina })),
    };
  },
  stepSeconds(seconds) {
    const steps = Math.round(seconds / STEP);
    for (let i = 0; i < steps; i++) updateMatch(STEP);
    render();
    return this.snapshot();
  },
};
