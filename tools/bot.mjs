import { createSim, stepSim, applyUpgrade, aliveCount } from '../src/sim.hot.js';

function botInput(t, sim) {
  let gx = 0, gy = 0, best = 1e18;
  for (let i = 0; i < sim.galive.length; i++) {
    if (!sim.galive[i]) continue;
    const d = (sim.gx[i] - sim.px) ** 2 + (sim.gy[i] - sim.py) ** 2;
    if (d < best) { best = d; gx = sim.gx[i] - sim.px; gy = sim.gy[i] - sim.py; }
  }
  let fx = 0, fy = 0;
  for (let i = 0; i < sim.ealive.length; i++) {
    if (!sim.ealive[i]) continue;
    const dx = sim.px - sim.ex[i], dy = sim.py - sim.ey[i];
    const d = Math.hypot(dx, dy);
    if (d < 130) { fx += dx / (d || 1) * (130 - d); fy += dy / (d || 1) * (130 - d); }
  }
  const x = gx * 0.02 + fx, y = gy * 0.02 + fy;
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
}

export function runBot(seed, seconds = 120) {
  const sim = createSim(seed);
  const ticks = seconds * 60;
  let peak = 0;
  const t0 = performance.now();
  for (let t = 0; t < ticks; t++) {
    if (sim.pendingLevel) applyUpgrade(sim, t % 3);
    stepSim(sim, botInput(t, sim));
    if (t % 60 === 0) peak = Math.max(peak, aliveCount(sim));
    if (sim.over) break;
  }
  const ms = performance.now() - t0;
  return {
    seed, survivedSec: Math.round(sim.time), kills: sim.kills, level: sim.level,
    peakEnemies: peak, hash: sim.hash.toString(16),
    simTicksPerSec: Math.round(sim.tick / (ms / 1000)),
    msPerTick: +(ms / sim.tick).toFixed(3),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const s of ['DAWN28', 'OTHER9', 'NIGHT1']) console.log(JSON.stringify(runBot(s)));
  const stress = createSim('STRESS');
  for (let i = 0; i < 500; i++) { stress.ealive[i] = 1; stress.ex[i] = i % 700 - 350; stress.ey[i] = (i * 7) % 700 - 350; stress.ehp[i] = 1e9; stress.esp[i] = 60; }
  stress.php = 1e9;
  const t0 = performance.now();
  for (let t = 0; t < 600; t++) stepSim(stress, { x: 1, y: 0 });
  const ms = performance.now() - t0;
  console.log(JSON.stringify({ stressEntities: 500, ticks: 600, msPerTick: +(ms / 600).toFixed(3), headroomVs16_7ms: +(16.7 / (ms / 600)).toFixed(1) + 'x' }));
}
