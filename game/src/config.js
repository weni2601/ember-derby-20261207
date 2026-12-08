// Shared measurements and club colours for the harbour derby.
export const VIEW = { width: 1280, height: 720 };
export const PITCH = { left: 76, right: 1204, top: 104, bottom: 616 };
PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;
PITCH.cx = (PITCH.left + PITCH.right) / 2;
PITCH.cy = (PITCH.top + PITCH.bottom) / 2;
export const GOAL = { halfMouth: 62, depth: 30, barHeight: 44 };
export const MATCH = { minutes: 90, realSeconds: 180 };
export const TEAMS = [
  {
    name: 'EMBER FOXES', short: 'FOX', shirt: '#f26a1b', shirtDark: '#b83d08',
    trim: '#1c1410', shorts: '#211915', socks: '#f26a1b', keeper: '#ffd23f',
    banner: '#ff7a29',
  },
  {
    name: 'HARBOUR KITES', short: 'KIT', shirt: '#0e8f8c', shirtDark: '#075f63',
    trim: '#f4fbf7', shorts: '#f4fbf7', socks: '#0e8f8c', keeper: '#c86bfa',
    banner: '#19c2b8',
  },
];
// Six-a-side shape, written for a side attacking left to right.
export const FORMATION = [
  { role: 'GK', x: 0.035, y: 0.50, pace: 205 },
  { role: 'DF', x: 0.20, y: 0.27, pace: 218 },
  { role: 'DF', x: 0.20, y: 0.73, pace: 218 },
  { role: 'MF', x: 0.40, y: 0.50, pace: 232 },
  { role: 'FW', x: 0.60, y: 0.31, pace: 246 },
  { role: 'FW', x: 0.60, y: 0.69, pace: 246 },
];
export const SKIN_TONES = ['#f2c49b', '#d99a68', '#a96a42', '#7c4a2d', '#f7d7b5', '#8a5636'];
export const HAIR_TONES = ['#241a14', '#4a2c17', '#111111', '#7a4a21', '#d8d2c4', '#2e2118'];
export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
export function pitchPoint(nx, ny, team) {
  const x = team === 0 ? nx : 1 - nx;
  return { x: PITCH.left + x * PITCH.width, y: PITCH.top + ny * PITCH.height };
}
export function goalCentre(teamDefending) {
  return { x: teamDefending === 0 ? PITCH.left : PITCH.right, y: PITCH.cy };
}
export function attackDirection(team) { return team === 0 ? 1 : -1; }
