// All sound is synthesised in the browser; nothing is fetched.
export function createMatchAudio() {
  let ctx = null;
  let crowdGain = null;
  function ensureAudio() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < length; i++) { brown = brown * 0.98 + (Math.random() * 2 - 1) * 0.08; data[i] = brown * 2.4; }
    const source = ctx.createBufferSource(); source.buffer = buffer; source.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 700; filter.Q.value = 0.5;
    crowdGain = ctx.createGain(); crowdGain.gain.value = 0.025;
    source.connect(filter).connect(crowdGain).connect(ctx.destination);
    source.start();
    return true;
  }
  function tone(freq, seconds, type, volume, slideTo) {
    if (!ctx) return;
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type; osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ctx.destination); osc.start(now); osc.stop(now + seconds + 0.02);
  }
  return {
    unlock: ensureAudio,
    kick(power = 0.5) { tone(95 + power * 40, 0.12, 'sine', 0.16 + power * 0.12, 45); },
    whistle(long = false) {
      if (!ctx) return;
      const count = long ? 3 : 1;
      for (let i = 0; i < count; i++) setTimeout(() => tone(2350, long ? 0.34 : 0.18, 'square', 0.045, 2250), i * 260);
    },
    post() { tone(620, 0.35, 'triangle', 0.12, 590); },
    crowdSwell() {
      if (!ctx || !crowdGain) return;
      const now = ctx.currentTime;
      crowdGain.gain.cancelScheduledValues(now);
      crowdGain.gain.setValueAtTime(0.03, now);
      crowdGain.gain.linearRampToValueAtTime(0.22, now + 0.35);
      crowdGain.gain.exponentialRampToValueAtTime(0.035, now + 3.2);
    },
  };
}
