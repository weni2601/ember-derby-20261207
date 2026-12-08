// Scoreboard with the match clock, aim marker, banners and end screens.
import { TEAMS, VIEW, clamp } from './config.js';
import { activePlayer } from './match-state.js';

export function clockText(match) {
  const minute = Math.min(90, Math.floor(match.clockMinutes));
  const second = Math.floor((match.clockMinutes - minute) * 60);
  return `${minute}'${String(second).padStart(2, '0')}"`;
}

function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
}

export function drawScoreboard(ctx, match) {
  const w = 720; const x = (VIEW.width - w) / 2; const y = 8;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  pill(ctx, x, y, w, 48, 'rgba(8,15,28,0.92)');
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, 48, 24); ctx.stroke();
  // Kit chips.
  ctx.fillStyle = TEAMS[0].shirt; ctx.beginPath(); ctx.roundRect(x + 18, y + 13, 22, 22, 5); ctx.fill();
  ctx.fillStyle = TEAMS[1].shirt; ctx.beginPath(); ctx.roundRect(x + w - 40, y + 13, 22, 22, 5); ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff'; ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.fillText(TEAMS[0].name, x + 50, y + 25);
  ctx.textAlign = 'right'; ctx.fillText(TEAMS[1].name, x + w - 50, y + 25);
  ctx.textAlign = 'center';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText(`${match.score[0]} - ${match.score[1]}`, VIEW.width / 2 - 58, y + 25);
  pill(ctx, VIEW.width / 2 - 8, y + 9, 86, 30, '#f5d90a');
  ctx.fillStyle = '#17202e'; ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(clockText(match), VIEW.width / 2 + 35, y + 25);
}

export function drawAimMarker(ctx, match, mouse) {
  const ball = match.ball;
  if (!ball.owner || ball.owner.team !== 0 || match.phase !== 'play') return;
  ctx.save();
  ctx.strokeStyle = match.charging ? '#ffcf3f' : 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2; ctx.setLineDash([6, 7]);
  ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, match.charging ? 11 + match.charge * 9 : 10, 0, 6.29); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mouse.x - 15, mouse.y); ctx.lineTo(mouse.x - 5, mouse.y);
  ctx.moveTo(mouse.x + 5, mouse.y); ctx.lineTo(mouse.x + 15, mouse.y);
  ctx.moveTo(mouse.x, mouse.y - 15); ctx.lineTo(mouse.x, mouse.y - 5);
  ctx.moveTo(mouse.x, mouse.y + 5); ctx.lineTo(mouse.x, mouse.y + 15);
  ctx.stroke();
  ctx.restore();
}

export function drawBottomHud(ctx, match) {
  ctx.save();
  pill(ctx, 14, VIEW.height - 38, 690, 28, 'rgba(8,15,28,0.82)');
  ctx.fillStyle = '#e8eef7'; ctx.font = '600 14.5px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('WASD move · Click pass · Hold Space / right-click shoot · Shift sprint · F tackle · Q switch · P pause', 28, VIEW.height - 23);
  const player = activePlayer(match);
  const stamina = player ? player.stamina : 1;
  pill(ctx, VIEW.width - 252, VIEW.height - 38, 238, 28, 'rgba(8,15,28,0.82)');
  ctx.fillStyle = '#e8eef7'; ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(match.charging ? 'SHOT POWER' : 'STAMINA', VIEW.width - 238, VIEW.height - 23);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.roundRect(VIEW.width - 142, VIEW.height - 29, 116, 10, 5); ctx.fill();
  const value = match.charging ? match.charge : stamina;
  ctx.fillStyle = match.charging ? (value > 0.8 ? '#ff5d47' : '#ffcf3f') : (value > 0.35 ? '#7ee787' : '#ff9f43');
  ctx.beginPath(); ctx.roundRect(VIEW.width - 142, VIEW.height - 29, 116 * clamp(value, 0, 1), 10, 5); ctx.fill();
  ctx.restore();
}

export function drawBanner(ctx, match) {
  if (match.bannerTimer <= 0 || !match.banner) return;
  const pop = clamp(match.bannerTimer, 0, 1);
  ctx.save();
  ctx.translate(VIEW.width / 2, 210);
  ctx.scale(0.9 + pop * 0.1, 0.9 + pop * 0.1);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
  pill(ctx, -260, -48, 520, 96, 'rgba(8,15,28,0.90)');
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#f5d90a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-260, -48, 520, 96, 48); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(match.banner, 0, -14);
  ctx.fillStyle = '#ffd98a'; ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText(match.bannerSub, 0, 30);
  ctx.restore();
}

export function drawMessageToast(ctx, match) {
  if (match.messageTimer <= 0 || !match.message) return;
  ctx.save();
  ctx.font = '700 17px system-ui, sans-serif';
  const w = ctx.measureText(match.message).width + 44;
  pill(ctx, (VIEW.width - w) / 2, 616, w, 32, 'rgba(8,15,28,0.88)');
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(match.message, VIEW.width / 2, 633);
  ctx.restore();
}

export function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(5,10,20,0.62)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 320);
  ctx.font = '600 21px system-ui, sans-serif'; ctx.fillStyle = '#d7e3f2';
  ctx.fillText('Press P to play on · R restarts the match', VIEW.width / 2, 372);
}

export function drawFullTimeOverlay(ctx, match) {
  ctx.fillStyle = 'rgba(5,10,20,0.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  ctx.fillStyle = 'rgba(9,17,32,0.96)';
  ctx.beginPath(); ctx.roundRect(VIEW.width / 2 - 360, 150, 720, 400, 26); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#f5d90a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(VIEW.width / 2 - 360, 150, 720, 400, 26); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd98a'; ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('FULL TIME · EMBER DERBY', VIEW.width / 2, 196);
  ctx.fillStyle = TEAMS[0].shirt; ctx.beginPath(); ctx.roundRect(VIEW.width / 2 - 332, 238, 34, 34, 7); ctx.fill();
  ctx.fillStyle = TEAMS[1].shirt; ctx.beginPath(); ctx.roundRect(VIEW.width / 2 + 298, 238, 34, 34, 7); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText(TEAMS[0].name, VIEW.width / 2 - 178, 256);
  ctx.fillText(TEAMS[1].name, VIEW.width / 2 + 178, 256);
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillText(`${match.score[0]} - ${match.score[1]}`, VIEW.width / 2, 340);
  const verdict = match.score[0] > match.score[1] ? 'The Foxes take the harbour bragging rights!'
    : match.score[1] > match.score[0] ? 'The Kites swoop away with the derby.'
      : 'Honours even under the floodlights.';
  ctx.fillStyle = '#d7e3f2'; ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(verdict, VIEW.width / 2, 412);
  ctx.font = '600 18px system-ui, sans-serif'; ctx.fillStyle = '#9fb4cc';
  ctx.fillText(`Shots ${match.stats.shots[0]}–${match.stats.shots[1]} · Passes ${match.stats.passes[0]}–${match.stats.passes[1]} · Tackles ${match.stats.tackles[0]}–${match.stats.tackles[1]}`, VIEW.width / 2, 452);
  pill(ctx, VIEW.width / 2 - 215, 482, 430, 46, '#f5d90a');
  ctx.fillStyle = '#17202e'; ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillText('REMATCH — press Enter or click', VIEW.width / 2, 506);
}
