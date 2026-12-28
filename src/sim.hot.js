import { makeStreams } from './rng.js';

export const TICK = 1 / 60;
export const MAX_ENTITIES = 1024;

export function createSim(seedStr) {
  const streams = makeStreams(seedStr);
  const sim = {
    seed: seedStr, streams, tick: 0, time: 0, kills: 0, level: 1, xp: 0, xpNext: 4,
    px: 0, py: 0, php: 100, pmax: 100, speed: 170, dmg: 20, fireRate: 3, fireCd: 0,
    magnet: 70, over: false, pendingLevel: false,
    ex: new Float32Array(MAX_ENTITIES), ey: new Float32Array(MAX_ENTITIES),
    ehp: new Float32Array(MAX_ENTITIES), esp: new Float32Array(MAX_ENTITIES),
    etype: new Uint8Array(MAX_ENTITIES), ealive: new Uint8Array(MAX_ENTITIES),
    gx: new Float32Array(MAX_ENTITIES), gy: new Float32Array(MAX_ENTITIES),
    galive: new Uint8Array(MAX_ENTITIES),
    spawnTimer: 0, hash: 2166136261 >>> 0,
    trees: [],
  };
  for (let i = 0; i < 90; i++) {
    sim.trees.push({ x: streams.map.range(-900, 900), y: streams.map.range(-900, 900), s: streams.map.int(0, 2) });
  }
  return sim;
}

function mixHash(sim, v) {
  sim.hash ^= (v * 1000) | 0;
  sim.hash = Math.imul(sim.hash, 16777619) >>> 0;
}

function spawnEnemy(sim) {
  const r = sim.streams.spawn;
  for (let i = 0; i < MAX_ENTITIES; i++) {
    if (sim.ealive[i]) continue;
    const ang = r.range(0, Math.PI * 2);
    const dist = r.range(340, 420);
    sim.ex[i] = sim.px + Math.cos(ang) * dist;
    sim.ey[i] = sim.py + Math.sin(ang) * dist;
    const roll = r.next();
    sim.etype[i] = roll < 0.12 ? 2 : roll < 0.35 ? 1 : 0;
    const scale = 1 + sim.time / 75;
    sim.ehp[i] = (sim.etype[i] === 2 ? 90 : sim.etype[i] === 1 ? 34 : 18) * scale;
    sim.esp[i] = sim.etype[i] === 1 ? 118 : sim.etype[i] === 2 ? 42 : 74;
    sim.ealive[i] = 1;
    mixHash(sim, sim.ex[i] + sim.ey[i]);
    return;
  }
}

function dropGem(sim, x, y) {
  for (let i = 0; i < MAX_ENTITIES; i++) {
    if (sim.galive[i]) continue;
    sim.gx[i] = x; sim.gy[i] = y; sim.galive[i] = 1;
    return;
  }
}

export function aliveCount(sim) {
  let n = 0;
  for (let i = 0; i < MAX_ENTITIES; i++) n += sim.ealive[i];
  return n;
}

export function stepSim(sim, input) {
  if (sim.over || sim.pendingLevel) return;
  sim.tick++;
  sim.time += TICK;
  const len = Math.hypot(input.x, input.y) || 1;
  if (input.x !== 0 || input.y !== 0) {
    sim.px += (input.x / len) * sim.speed * TICK;
    sim.py += (input.y / len) * sim.speed * TICK;
  }
  sim.spawnTimer -= TICK;
  const interval = Math.max(0.18, 0.7 - sim.time * 0.004);
  if (sim.spawnTimer <= 0) { sim.spawnTimer = interval; spawnEnemy(sim); }

  sim.fireCd -= TICK;
  let best = -1, bestD = 260 * 260;
  for (let i = 0; i < MAX_ENTITIES; i++) {
    if (!sim.ealive[i]) continue;
    const dx = sim.px - sim.ex[i], dy = sim.py - sim.ey[i];
    const d = Math.hypot(dx, dy) || 1;
    sim.ex[i] += (dx / d) * sim.esp[i] * TICK;
    sim.ey[i] += (dy / d) * sim.esp[i] * TICK;
    if (d < 22) sim.php -= (sim.etype[i] === 2 ? 22 : 9) * TICK;
    const dd = dx * dx + dy * dy;
    if (dd < bestD) { bestD = dd; best = i; }
  }
  if (best >= 0 && sim.fireCd <= 0) {
    sim.fireCd = 1 / sim.fireRate;
    sim.ehp[best] -= sim.dmg;
    sim.lastShotX = sim.ex[best]; sim.lastShotY = sim.ey[best]; sim.shotTick = sim.tick;
    if (sim.ehp[best] <= 0) {
      sim.ealive[best] = 0; sim.kills++;
      if (sim.streams.loot.next() < 0.85) dropGem(sim, sim.ex[best], sim.ey[best]);
      mixHash(sim, sim.kills * 31 + sim.ex[best]);
    }
  }
  for (let i = 0; i < MAX_ENTITIES; i++) {
    if (!sim.galive[i]) continue;
    const dx = sim.px - sim.gx[i], dy = sim.py - sim.gy[i];
    const d = Math.hypot(dx, dy);
    if (d < sim.magnet) { sim.gx[i] += (dx / (d || 1)) * 260 * TICK; sim.gy[i] += (dy / (d || 1)) * 260 * TICK; }
    if (d < 18) {
      sim.galive[i] = 0; sim.xp++;
      if (sim.xp >= sim.xpNext) { sim.xp -= sim.xpNext; sim.level++; sim.xpNext = Math.floor(sim.xpNext * 1.45) + 2; sim.pendingLevel = true; }
    }
  }
  if (sim.php <= 0) { sim.php = 0; sim.over = true; }
  if (sim.tick % 30 === 0) mixHash(sim, sim.px + sim.py * 3 + sim.kills * 7);
}

export function applyUpgrade(sim, id) {
  if (id === 0) sim.dmg = Math.round(sim.dmg * 1.3);
  else if (id === 1) sim.fireRate = Math.round(sim.fireRate * 1.25 * 10) / 10;
  else { sim.speed += 18; sim.magnet += 30; sim.php = Math.min(sim.pmax, sim.php + 25); }
  sim.pendingLevel = false;
}

export function replayHash(seedStr, ticks, inputFn) {
  const sim = createSim(seedStr);
  for (let t = 0; t < ticks; t++) {
    if (sim.pendingLevel) applyUpgrade(sim, t % 3);
    stepSim(sim, inputFn(t, sim));
    if (sim.over) break;
  }
  return { hash: sim.hash.toString(16), kills: sim.kills, level: sim.level, tick: sim.tick, alive: aliveCount(sim) };
}
