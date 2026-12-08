// Readable little footballers: kit, shorts, swinging legs, shadows, dives.
import { TEAMS } from './config.js';

export function drawPlayerShadow(ctx, player) {
  ctx.fillStyle = 'rgba(4,30,16,0.38)';
  ctx.beginPath(); ctx.ellipse(player.x + 5, player.y + 17, 15, 5.5, 0, 0, 6.29); ctx.fill();
}

export function drawFootballer(ctx, player, isActive, time) {
  const kit = TEAMS[player.team];
  const speed = Math.hypot(player.vx, player.vy);
  const stride = Math.sin(player.runPhase) * Math.min(1, speed / 190);
  const bob = Math.abs(Math.cos(player.runPhase)) * Math.min(1, speed / 190) * 2.2;
  const diving = player.dive > 0;
  ctx.save();
  ctx.translate(player.x, player.y - bob);
  ctx.scale(1.18, 1.18);
  if (diving) ctx.rotate(player.diveDirY * 0.85);
  if (player.stumble > 0) ctx.rotate(Math.sin(time * 26 + player.id) * 0.16);
  const faceX = Math.cos(player.facing);

  // Legs and boots, swinging against each other as he runs.
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const swing = stride * 9 * side;
    ctx.strokeStyle = player.skin; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(side * 5, 6); ctx.lineTo(side * 6 + swing * 0.5, 13); ctx.stroke();
    ctx.strokeStyle = player.role === 'GK' ? '#22262e' : kit.socks; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(side * 6 + swing * 0.5, 13); ctx.lineTo(side * 6 + swing, 19); ctx.stroke();
    ctx.fillStyle = '#14161c';
    ctx.beginPath(); ctx.ellipse(side * 6 + swing + faceX * 3, 20, 5, 2.8, 0, 0, 6.29); ctx.fill();
  }
  // Shorts.
  ctx.fillStyle = player.role === 'GK' ? '#22262e' : kit.shorts;
  ctx.beginPath(); ctx.roundRect(-9.5, 1, 19, 9, 3); ctx.fill();
  // Arms.
  ctx.strokeStyle = player.skin; ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    const swing = diving ? -14 : -stride * 7 * side;
    ctx.beginPath(); ctx.moveTo(side * 10, -9);
    ctx.lineTo(side * (diving ? 19 : 14), -1 + swing * 0.35); ctx.stroke();
    if (player.role === 'GK') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(side * (diving ? 20 : 14), -1 + swing * 0.35, 4.2, 0, 6.29); ctx.fill();
    }
  }
  // Shirt with a chest band so the two kits read at a glance.
  const shirt = player.role === 'GK' ? kit.keeper : kit.shirt;
  ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.roundRect(-11, -14, 22, 17, 6); ctx.fill();
  ctx.fillStyle = player.role === 'GK' ? 'rgba(20,22,28,0.85)' : kit.trim;
  ctx.fillRect(-11, -7, 22, 4.5);
  ctx.fillStyle = player.team === 0 ? '#fff3e6' : '#083b3e';
  ctx.font = '800 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(player.slot + 1), 0, -11.5);
  // Head and hair.
  ctx.fillStyle = player.skin;
  ctx.beginPath(); ctx.arc(faceX * 1.5, -20, 7, 0, 6.29); ctx.fill();
  ctx.fillStyle = player.hair;
  ctx.beginPath(); ctx.arc(faceX * 1.5, -22, 7, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(faceX * 1.5 - 7, -24.5, 14, 3.4);
  ctx.restore();

  if (isActive) {
    ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(player.x, player.y + 18, 19, 7, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffe45e';
    const markerBob = Math.sin(time * 5) * 2;
    ctx.beginPath();
    ctx.moveTo(player.x - 7, player.y - 40 + markerBob);
    ctx.lineTo(player.x + 7, player.y - 40 + markerBob);
    ctx.lineTo(player.x, player.y - 31 + markerBob);
    ctx.closePath(); ctx.fill();
    // Stamina pip above the controlled player.
    ctx.fillStyle = 'rgba(8,14,10,0.65)';
    ctx.beginPath(); ctx.roundRect(player.x - 15, player.y - 52 + markerBob, 30, 5, 2.5); ctx.fill();
    ctx.fillStyle = player.stamina > 0.35 ? '#7ee787' : '#ff9f43';
    ctx.beginPath(); ctx.roundRect(player.x - 14, player.y - 51 + markerBob, 28 * player.stamina, 3, 1.5); ctx.fill();
  }
}

export function drawBallWithTrail(ctx, ball) {
  for (let i = ball.trail.length - 1; i >= 2; i -= 2) {
    const ghost = ball.trail[i];
    ctx.globalAlpha = 0.16 * (1 - i / ball.trail.length);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ghost.x, ghost.y - ghost.z * 0.55, 8, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Ground shadow stays behind while a struck ball climbs away from it.
  ctx.fillStyle = 'rgba(4,30,16,0.42)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 4 + ball.z * 0.16, ball.y + 7, Math.max(5, 11 - ball.z * 0.045), 4, 0, 0, 6.29);
  ctx.fill();
  const radius = 10.5 + ball.z * 0.055;
  const drawY = ball.y - ball.z * 0.62;
  const grad = ctx.createRadialGradient(ball.x - radius * 0.35, drawY - radius * 0.4, 2, ball.x, drawY, radius);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.75, '#eef2f5'); grad.addColorStop(1, '#b9c4ce');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(ball.x, drawY, radius, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(25,32,40,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#1d2733';
  const spin = (ball.x + ball.y) * 0.02;
  for (let i = 0; i < 5; i++) {
    const angle = spin + i * (Math.PI * 2 / 5);
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(angle) * radius * 0.58, drawY + Math.sin(angle) * radius * 0.58, radius * 0.20, 0, 6.29);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(ball.x, drawY, radius * 0.24, 0, 6.29); ctx.fill();
}
