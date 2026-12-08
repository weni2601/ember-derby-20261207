// The whole match in one object: players, ball, clock, score and phase.
import { FORMATION, HAIR_TONES, PITCH, SKIN_TONES, pitchPoint } from './config.js';
import { makeSeededRandom } from './seeded-random.js';

let nextPlayerId = 1;
export function createPlayer(team, slot) {
  const shape = FORMATION[slot];
  const home = pitchPoint(shape.x, shape.y, team);
  return {
    id: nextPlayerId++, team, slot, role: shape.role, pace: shape.pace,
    x: home.x, y: home.y, vx: 0, vy: 0, home,
    facing: team === 0 ? 0 : Math.PI, runPhase: slot * 1.7 + team * 0.8,
    stamina: 1, tackleCooldown: 0, stumble: 0, dive: 0, diveDirY: 0,
    decisionTimer: 0, protect: 0, skin: SKIN_TONES[(slot + team * 3) % SKIN_TONES.length],
    hair: HAIR_TONES[(slot * 2 + team) % HAIR_TONES.length],
    targetX: home.x, targetY: home.y,
  };
}

export function createMatch(seed) {
  nextPlayerId = 1;
  const players = [];
  for (const team of [0, 1]) for (let slot = 0; slot < 6; slot++) players.push(createPlayer(team, slot));
  const match = {
    rng: makeSeededRandom(seed),
    players,
    ball: { x: PITCH.cx, y: PITCH.cy, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, passTarget: null, shot: false, kickCooldown: 0, trail: [] },
    score: [0, 0], clockMinutes: 0, phase: 'kickoff', phaseTimer: 1.1,
    kickoffTeam: 0, activeId: null, charge: 0, charging: false,
    banner: '', bannerSub: '', bannerTimer: 0, excitement: 0,
    confetti: [], message: '', messageTimer: 0, elapsed: 0,
    stats: { shots: [0, 0], passes: [0, 0], tackles: [0, 0] },
    lastScorer: null, restartKind: '', switchLock: 0, tackleGate: [0, 0],
  };
  arrangeKickoff(match, 0);
  return match;
}

export function teamPlayers(match, team) { return match.players.filter((p) => p.team === team); }
export function playerById(match, id) { return match.players.find((p) => p.id === id) || null; }
export function activePlayer(match) { return playerById(match, match.activeId); }

export function arrangeKickoff(match, teamWithBall) {
  for (const player of match.players) {
    const home = pitchPoint(FORMATION[player.slot].x, FORMATION[player.slot].y, player.team);
    player.home = home; player.x = home.x; player.y = home.y;
    player.vx = 0; player.vy = 0; player.stumble = 0; player.dive = 0;
    player.facing = player.team === 0 ? 0 : Math.PI;
  }
  const taker = teamPlayers(match, teamWithBall).find((p) => p.role === 'MF');
  const partner = teamPlayers(match, teamWithBall).filter((p) => p.role === 'FW')[0];
  taker.x = PITCH.cx - (teamWithBall === 0 ? 16 : -16); taker.y = PITCH.cy;
  partner.x = PITCH.cx - (teamWithBall === 0 ? 52 : -52); partner.y = PITCH.cy + 46;
  match.ball.x = PITCH.cx; match.ball.y = PITCH.cy;
  match.ball.vx = 0; match.ball.vy = 0; match.ball.z = 0; match.ball.vz = 0;
  match.ball.owner = taker; match.ball.lastTouch = teamWithBall;
  match.ball.passTarget = null; match.ball.shot = false; match.ball.trail = [];
  match.kickoffTeam = teamWithBall;
  if (teamWithBall === 0) match.activeId = taker.id;
  else match.activeId = nearestOutfielder(match, 0, match.ball).id;
}

export function nearestOutfielder(match, team, point, excludeId = null) {
  let best = null; let bestDist = Infinity;
  for (const player of match.players) {
    if (player.team !== team || player.role === 'GK' || player.id === excludeId) continue;
    const d = Math.hypot(player.x - point.x, player.y - point.y);
    if (d < bestDist) { bestDist = d; best = player; }
  }
  return best;
}

export function showBanner(match, text, sub, seconds) {
  match.banner = text; match.bannerSub = sub; match.bannerTimer = seconds;
}
export function showMessage(match, text, seconds = 2.2) {
  match.message = text; match.messageTimer = seconds;
}

export function burstConfetti(match, x, y, colours) {
  for (let i = 0; i < 150; i++) {
    match.confetti.push({
      x: x + match.rng.range(-30, 30), y: y + match.rng.range(-70, 10),
      vx: match.rng.range(-190, 190), vy: match.rng.range(-330, -60),
      size: match.rng.range(4, 9), spin: match.rng.range(0, 6.28),
      spinSpeed: match.rng.range(-9, 9), life: match.rng.range(1.6, 3.0),
      colour: colours[i % colours.length],
    });
  }
}

export function stepConfetti(match, dt) {
  for (const piece of match.confetti) {
    piece.vy += 330 * dt; piece.vx *= (1 - 0.7 * dt);
    piece.x += piece.vx * dt; piece.y += piece.vy * dt;
    piece.spin += piece.spinSpeed * dt; piece.life -= dt;
  }
  match.confetti = match.confetti.filter((piece) => piece.life > 0 && piece.y < 740);
}
