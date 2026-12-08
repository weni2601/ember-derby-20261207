// Night stands: harbour skyline, two packed terraces and jumping supporters.
import { TEAMS, VIEW } from './config.js';
import { makeSeededRandom } from './seeded-random.js';

const COAT_COLOURS = ['#e8e3d8', '#31435c', '#7a2e2e', '#2e5e4e', '#c9a227', '#5b4a8a', '#d97b4f', '#8fb8c9', '#3a3a42', '#a33d63'];
export function createCrowd() {
  const rng = makeSeededRandom(20261207);
  const fans = [];
  for (const stand of ['top', 'bottom']) {
    for (let row = 0; row < 5; row++) {
      for (let x = 14; x < VIEW.width - 8; x += 17) {
        if ((x > 300 && x < 330) || (x > 950 && x < 980)) continue; // stair aisles
        fans.push({
          stand, row, x: x + rng.range(-3, 3),
          y: stand === 'top' ? 34 + row * 13 : 650 + row * 13,
          coat: COAT_COLOURS[Math.floor(rng.next() * COAT_COLOURS.length)],
          skin: ['#f2c49b', '#d99a68', '#a96a42', '#7c4a2d'][Math.floor(rng.next() * 4)],
          phase: rng.range(0, 6.28), scarf: rng.chance(0.30) ? (x < VIEW.width / 2 ? TEAMS[0].banner : TEAMS[1].banner) : null,
        });
      }
    }
  }
  return fans;
}

function drawStandBase(ctx, top) {
  const y = top ? 0 : 628;
  const grad = ctx.createLinearGradient(0, y, 0, y + 92);
  grad.addColorStop(0, top ? '#101c33' : '#16233d');
  grad.addColorStop(1, top ? '#1d2c49' : '#0d1628');
  ctx.fillStyle = grad; ctx.fillRect(0, y, VIEW.width, 92);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (let row = 0; row < 5; row++) ctx.fillRect(0, y + 28 + row * 13, VIEW.width, 2);
}

function drawHarbourSkyline(ctx) {
  ctx.fillStyle = '#081120'; ctx.fillRect(0, 0, VIEW.width, 24);
  ctx.fillStyle = '#dfe9f5';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % VIEW.width; const y = 3 + ((i * 37) % 15);
    ctx.globalAlpha = 0.35 + ((i * 13) % 10) / 18; ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#24344f'; ctx.lineWidth = 4;
  for (const craneX of [120, 1080]) {
    ctx.beginPath();
    ctx.moveTo(craneX, 24); ctx.lineTo(craneX, 4); ctx.lineTo(craneX + 86, 4);
    ctx.moveTo(craneX + 70, 4); ctx.lineTo(craneX + 70, 15);
    ctx.stroke();
  }
  ctx.fillStyle = '#f7e8b0';
  ctx.beginPath(); ctx.arc(1218, 13, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#081120';
  ctx.beginPath(); ctx.arc(1223, 10, 7, 0, 6.29); ctx.fill();
}

function drawBannerStrip(ctx, y, text, colour, alignLeft) {
  ctx.save();
  ctx.fillStyle = colour;
  const w = 300; const x = alignLeft ? 26 : VIEW.width - w - 26;
  ctx.beginPath(); ctx.roundRect(x, y, w, 24, 5); ctx.fill();
  ctx.fillStyle = 'rgba(10,14,22,0.88)';
  ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 13);
  ctx.restore();
}

export function drawStandsAndCrowd(ctx, crowd, time, excitement) {
  drawStandBase(ctx, true); drawStandBase(ctx, false);
  drawHarbourSkyline(ctx);
  for (const fan of crowd) {
    const bounce = Math.abs(Math.sin(time * (2.2 + excitement * 5) + fan.phase)) * (1.2 + excitement * 7);
    const y = fan.y - bounce;
    ctx.fillStyle = fan.coat;
    ctx.beginPath(); ctx.roundRect(fan.x - 5, y + 2, 10, 9, 3); ctx.fill();
    ctx.fillStyle = fan.skin;
    ctx.beginPath(); ctx.arc(fan.x, y - 1, 3.6, 0, 6.29); ctx.fill();
    if (fan.scarf) { ctx.fillStyle = fan.scarf; ctx.fillRect(fan.x - 5, y + 2, 10, 3); }
    if (excitement > 0.35) {
      ctx.strokeStyle = fan.coat; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(fan.x - 4, y + 4); ctx.lineTo(fan.x - 8, y - 5 - bounce * 0.4);
      ctx.moveTo(fan.x + 4, y + 4); ctx.lineTo(fan.x + 8, y - 5 - bounce * 0.4);
      ctx.stroke();
    }
  }
  drawBannerStrip(ctx, 62, 'EMBER FOXES', TEAMS[0].banner, true);
  drawBannerStrip(ctx, 62, 'HARBOUR KITES', TEAMS[1].banner, false);
  ctx.fillStyle = 'rgba(6,12,22,0.55)'; ctx.fillRect(0, 92, VIEW.width, 5); ctx.fillRect(0, 623, VIEW.width, 5);
}

export function drawConfetti(ctx, pieces) {
  for (const piece of pieces) {
    ctx.save(); ctx.translate(piece.x, piece.y); ctx.rotate(piece.spin);
    ctx.globalAlpha = Math.min(1, piece.life);
    ctx.fillStyle = piece.colour;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
