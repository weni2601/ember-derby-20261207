// The marked, striped pitch under floodlights, with both goals and nets.
import { GOAL, PITCH, VIEW } from './config.js';

function drawGrass(ctx) {
  ctx.fillStyle = '#14532d'; ctx.fillRect(0, 92, VIEW.width, 536);
  const stripeW = PITCH.width / 14;
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? '#1d7a3f' : '#176b36';
    ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW + 1, PITCH.height);
  }
  // Apron around the lines, a shade darker than the playing surface.
  ctx.fillStyle = 'rgba(8,45,24,0.55)';
  ctx.fillRect(0, 92, VIEW.width, PITCH.top - 92);
  ctx.fillRect(0, PITCH.bottom, VIEW.width, 628 - PITCH.bottom);
  ctx.fillRect(0, PITCH.top, PITCH.left, PITCH.height);
  ctx.fillRect(PITCH.right, PITCH.top, VIEW.width - PITCH.right, PITCH.height);
  const glow = ctx.createRadialGradient(PITCH.cx, PITCH.cy, 120, PITCH.cx, PITCH.cy, 760);
  glow.addColorStop(0, 'rgba(255,246,200,0.13)');
  glow.addColorStop(1, 'rgba(0,0,20,0.20)');
  ctx.fillStyle = glow; ctx.fillRect(0, 92, VIEW.width, 536);
}

function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

function drawMarkings(ctx) {
  ctx.strokeStyle = 'rgba(250,252,248,0.94)'; ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  line(ctx, PITCH.cx, PITCH.top, PITCH.cx, PITCH.bottom);
  ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, 74, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#fafcf8';
  ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, 4.5, 0, 6.29); ctx.fill();
  for (const side of [0, 1]) {
    const goalX = side === 0 ? PITCH.left : PITCH.right;
    const inward = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(goalX, goalX + inward * 150), PITCH.cy - 138, 150, 276);
    ctx.strokeRect(Math.min(goalX, goalX + inward * 58), PITCH.cy - 76, 58, 152);
    const spotX = goalX + inward * 104;
    ctx.beginPath(); ctx.arc(spotX, PITCH.cy, 4.5, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, PITCH.cy, 62, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  }
  for (const [cx, cy, start] of [
    [PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI], [PITCH.left, PITCH.bottom, Math.PI * 1.5],
  ]) {
    ctx.beginPath(); ctx.arc(cx, cy, 15, start, start + Math.PI / 2); ctx.stroke();
    // Corner flag.
    ctx.strokeStyle = '#f5d90a'; ctx.lineWidth = 2.5;
    line(ctx, cx, cy, cx, cy - 20);
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(cx, cy - 20); ctx.lineTo(cx + 13, cy - 15); ctx.lineTo(cx, cy - 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(250,252,248,0.94)'; ctx.lineWidth = 3;
  }
}

function drawGoal(ctx, side) {
  const goalX = side === 0 ? PITCH.left : PITCH.right;
  const outward = side === 0 ? -1 : 1;
  const backX = goalX + outward * GOAL.depth;
  const topY = PITCH.cy - GOAL.halfMouth; const bottomY = PITCH.cy + GOAL.halfMouth;
  ctx.fillStyle = 'rgba(235,245,255,0.16)';
  ctx.fillRect(Math.min(goalX, backX), topY, GOAL.depth, GOAL.halfMouth * 2);
  ctx.strokeStyle = 'rgba(240,248,255,0.55)'; ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const x = goalX + outward * (GOAL.depth * i / 5);
    line(ctx, x, topY, x, bottomY);
  }
  for (let i = 1; i < 9; i++) {
    const y = topY + (GOAL.halfMouth * 2 * i / 9);
    line(ctx, goalX, y, backX, y);
  }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
  line(ctx, backX, topY, backX, bottomY);
  line(ctx, goalX, topY, backX, topY);
  line(ctx, goalX, bottomY, backX, bottomY);
  ctx.fillStyle = '#ffffff';
  for (const postY of [topY, bottomY]) { ctx.beginPath(); ctx.arc(goalX, postY, 5.5, 0, 6.29); ctx.fill(); }
}

function drawFloodlights(ctx) {
  for (const [x, y] of [[38, 100], [VIEW.width - 38, 100], [38, 620], [VIEW.width - 38, 620]]) {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 190);
    glow.addColorStop(0, 'rgba(255,250,215,0.5)');
    glow.addColorStop(1, 'rgba(255,250,215,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 190, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#2a3648';
    ctx.beginPath(); ctx.roundRect(x - 13, y - 8, 26, 16, 3); ctx.fill();
    ctx.fillStyle = '#fff7cf';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - 8 + i * 5.5, y, 2.4, 0, 6.29); ctx.fill(); }
  }
}

export function drawPitchAndGoals(ctx) {
  drawGrass(ctx);
  drawMarkings(ctx);
  drawGoal(ctx, 0); drawGoal(ctx, 1);
  drawFloodlights(ctx);
}
