export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function makeRng(seedInt) {
  let s = seedInt >>> 0 || 1;
  return {
    next() { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; },
    range(a, b) { return a + this.next() * (b - a); },
    int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); },
    get state() { return s; },
  };
}
export function makeStreams(seedStr) {
  const base = hashSeed(seedStr);
  return {
    map: makeRng(base ^ 0x9e3779b9),
    spawn: makeRng(base ^ 0x85ebca6b),
    loot: makeRng(base ^ 0xc2b2ae35),
    event: makeRng(base ^ 0x27d4eb2f),
  };
}
