export function makeRecordingCtx() {
  const calls = [];
  const ctx = new Proxy({ calls }, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => { calls.push({ op: key, args, fillStyle: target.fillStyle }); };
    },
    set(target, key, value) { target[key] = value; return true; },
  });
  return ctx;
}

export class FakeElement {
  constructor() {
    this.style = {};
    this.textContent = '';
    this.listeners = {};
    this.ctx = makeRecordingCtx();
  }
  getContext() { return this.ctx; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  async fire(type, event = {}) { for (const fn of this.listeners[type] || []) await fn(event); }
}

export class FakeAudioContext {
  static instances = [];
  constructor() {
    this.currentTime = 0; this.sampleRate = 8000; this.destination = {};
    this.tones = []; this.noises = 0; this.resumed = 0; this.closed = false;
    FakeAudioContext.instances.push(this);
  }
  createGain() {
    return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: node => node };
  }
  createOscillator() {
    const tone = { frequency: {}, connect: node => node, start: at => { tone.at = at; this.tones.push(tone); }, stop() {} };
    return tone;
  }
  createBuffer(channels, length) { const data = new Float32Array(length); return { getChannelData: () => data }; }
  createBufferSource() { return { connect: node => node, start: () => { this.noises++; } }; }
  resume() { this.resumed++; }
  close() { this.closed = true; }
}

let boots = 0;

export async function bootMain({ search = '?seed=DAWN28', clipboardFails = false } = {}) {
  const elements = {};
  const upgradeButtons = [new FakeElement(), new FakeElement(), new FakeElement()];
  const win = new FakeElement();
  const env = { elements, upgradeButtons, replacedUrls: [], copied: [], prompted: [], raf: null, now: 0 };
  const globals = {
    window: { AudioContext: FakeAudioContext },
    document: {
      getElementById: id => (elements[id] ||= new FakeElement()),
      querySelectorAll: () => upgradeButtons,
      createElement: () => new FakeElement(),
    },
    location: { search, origin: 'https://game.test', pathname: '/play/' },
    history: { replaceState: (state, title, url) => env.replacedUrls.push(url) },
    navigator: { clipboard: { writeText: async text => { if (clipboardFails) throw new Error('denied'); env.copied.push(text); } } },
    prompt: (label, text) => env.prompted.push(text),
    addEventListener: win.addEventListener.bind(win),
    requestAnimationFrame: fn => { env.raf = fn; },
    performance: { now: () => 0 },
    setInterval: () => 1,
    innerWidth: 320, innerHeight: 568, devicePixelRatio: 2,
  };
  const saved = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  env.restore = () => {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  };
  env.win = win;
  env.frame = ms => {
    const draw = env.raf;
    env.raf = null;
    env.now += ms;
    draw(env.now);
  };
  try {
    await import(`../src/main.js?boot=${boots++}`);
  } catch (error) {
    env.restore();
    throw error;
  }
  env.engine = globals.window.__engine;
  return env;
}
