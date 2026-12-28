const SONG = {
  bpm: 132,
  lead: 'E5 . G5 . A5 . G5 E5 D5 . E5 . . . . . C5 . E5 . G5 . A5 G5 E5 D5 . . . . . . .',
  bass: 'A2 . . A2 . . C3 . F2 . . F2 . . E2 . A2 . . A2 . . C3 . G2 . . G2 . . E2 .',
};
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function freq(name) {
  const semi = NOTE[name[0]] + (Number(name[1]) - 4) * 12;
  return 440 * Math.pow(2, semi / 12);
}

export function createChip() {
  let ctx = null, step = 0, timer = null;
  const lead = SONG.lead.split(' '), bass = SONG.bass.split(' ');
  function tone(f, type, dur, vol, when = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(vol, ctx.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
    o.connect(g).connect(ctx.destination);
    o.start(ctx.currentTime + when); o.stop(ctx.currentTime + when + dur);
  }
  function noise(dur, vol) {
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(g).connect(ctx.destination); src.start();
  }
  return {
    start() {
      if (ctx) { ctx.resume(); return; }
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const spb = 60 / SONG.bpm / 2;
      timer = setInterval(() => {
        const l = lead[step % lead.length], b = bass[step % bass.length];
        if (l !== '.') tone(freq(l), 'square', spb * 0.9, 0.045);
        if (b !== '.') tone(freq(b), 'triangle', spb * 0.95, 0.09);
        if (step % 4 === 2) noise(0.03, 0.02);
        step++;
      }, spb * 1000);
    },
    sfx(name) {
      if (!ctx) return;
      if (name === 'hit') tone(220, 'square', 0.06, 0.05);
      if (name === 'gem') tone(880, 'sine', 0.09, 0.06);
      if (name === 'level') { tone(523, 'square', 0.1, 0.06); tone(784, 'square', 0.14, 0.06, 0.09); }
    },
    stop() { if (timer) clearInterval(timer); if (ctx) ctx.close(); ctx = null; },
  };
}
