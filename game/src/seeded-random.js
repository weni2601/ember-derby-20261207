// A tiny repeatable random source so demo matches can be replayed exactly.
export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return {
    next() {
      state ^= state << 13; state >>>= 0;
      state ^= state >> 17;
      state ^= state << 5; state >>>= 0;
      return state / 4294967296;
    },
    range(low, high) { return low + this.next() * (high - low); },
    chance(probability) { return this.next() < probability; },
    pick(items) { return items[Math.floor(this.next() * items.length) % items.length]; },
  };
}
export function seedFromText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) { hash ^= text.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  return hash >>> 0;
}
