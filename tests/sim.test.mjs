import { test } from 'node:test';
import assert from 'node:assert';
import { createSim, stepSim, applyUpgrade, aliveCount, replayHash, TICK, MAX_ENTITIES } from '../src/sim.hot.js';

const IDLE = { x: 0, y: 0 };
const near = (actual, expected, eps = 1e-3) => assert.ok(Math.abs(actual - expected) < eps, `${actual} vs ${expected}`);

function quietSim() {
  const sim = createSim('TEST');
  sim.spawnTimer = 1e9;
  return sim;
}
function putEnemy(sim, i, { x, y = 0, hp = 1000, speed = 0, type = 0 }) {
  sim.ex[i] = x; sim.ey[i] = y; sim.ehp[i] = hp; sim.esp[i] = speed; sim.etype[i] = type; sim.ealive[i] = 1;
}
function putGem(sim, i, x, y = 0) { sim.gx[i] = x; sim.gy[i] = y; sim.galive[i] = 1; }

test('player speed is the same straight, diagonal and with oversized touch input', () => {
  for (const input of [{ x: 1, y: 0 }, { x: 1, y: 1 }, { x: 30, y: -40 }]) {
    const sim = quietSim();
    stepSim(sim, input);
    near(Math.hypot(sim.px, sim.py), sim.speed * TICK);
  }
});

test('idle input leaves the player in place', () => {
  const sim = quietSim();
  stepSim(sim, IDLE);
  assert.deepEqual([sim.px, sim.py, sim.tick], [0, 0, 1]);
});

test('enemies walk toward the player', () => {
  const sim = quietSim();
  putEnemy(sim, 0, { x: 300, speed: 60 });
  stepSim(sim, IDLE);
  near(sim.ex[0], 299);
});

test('contact damage: tank hurts more than slime, no damage out of reach', () => {
  const loss = enemy => { const sim = quietSim(); putEnemy(sim, 0, enemy); stepSim(sim, IDLE); return 100 - sim.php; };
  near(loss({ x: 10, type: 0 }), 9 * TICK);
  near(loss({ x: 10, type: 2 }), 22 * TICK);
  assert.equal(loss({ x: 23, type: 2 }), 0);
});

test('death clamps hp to zero and freezes the sim', () => {
  const sim = quietSim();
  sim.php = 0.01;
  putEnemy(sim, 0, { x: 5 });
  stepSim(sim, IDLE);
  assert.equal(sim.over, true);
  assert.equal(sim.php, 0);
  const { tick, hash } = sim;
  stepSim(sim, { x: 1, y: 0 });
  assert.deepEqual([sim.tick, sim.hash, sim.px], [tick, hash, 0]);
});

test('auto-attack hits only the nearest enemy and respects cooldown', () => {
  const sim = quietSim();
  putEnemy(sim, 0, { x: 200 });
  putEnemy(sim, 1, { x: 100 });
  stepSim(sim, IDLE);
  assert.deepEqual([sim.ehp[0], sim.ehp[1]], [1000, 1000 - sim.dmg]);
  assert.equal(sim.shotTick, 1);
  stepSim(sim, IDLE);
  assert.equal(sim.ehp[1], 1000 - sim.dmg);
  for (let t = 0; t < 21; t++) stepSim(sim, IDLE);
  assert.equal(sim.ehp[1], 1000 - 2 * sim.dmg);
});

test('auto-attack does not reach past 260 units', () => {
  const sim = quietSim();
  putEnemy(sim, 0, { x: 261 });
  stepSim(sim, IDLE);
  assert.equal(sim.ehp[0], 1000);
});

test('a kill frees the slot, counts once and drops gems at about 85%', () => {
  const sim = quietSim();
  sim.magnet = 0;
  for (let k = 0; k < 400; k++) {
    sim.fireCd = 0;
    putEnemy(sim, 0, { x: 150, hp: 1 });
    stepSim(sim, IDLE);
    assert.equal(aliveCount(sim), 0);
  }
  assert.equal(sim.kills, 400);
  const gems = sim.galive.reduce((a, b) => a + b, 0);
  assert.ok(gems > 310 && gems < 370, `gems ${gems}`);
  assert.equal(sim.gx[0], 150);
});

test('magnet pulls gems in range and leaves the rest', () => {
  const sim = quietSim();
  putGem(sim, 0, 60);
  putGem(sim, 1, 90);
  stepSim(sim, IDLE);
  near(sim.gx[0], 60 - 260 * TICK);
  assert.equal(sim.gx[1], 90);
});

test('gem pickup levels up, pauses the sim, and an upgrade resumes it', () => {
  const sim = quietSim();
  for (let i = 0; i < 4; i++) putGem(sim, i, 5);
  stepSim(sim, IDLE);
  assert.deepEqual([sim.level, sim.xp, sim.xpNext, sim.pendingLevel], [2, 0, 7, true]);
  stepSim(sim, { x: 1, y: 0 });
  assert.deepEqual([sim.tick, sim.px], [1, 0]);
  applyUpgrade(sim, 0);
  stepSim(sim, IDLE);
  assert.equal(sim.tick, 2);
});

test('each upgrade changes only its own stats', () => {
  const stats = s => [s.dmg, s.fireRate, s.speed, s.magnet, s.php];
  const after = id => { const sim = quietSim(); sim.php = 50; applyUpgrade(sim, id); return stats(sim); };
  assert.deepEqual(after(0), [26, 3, 170, 70, 50]);
  assert.deepEqual(after(1), [20, 3.8, 170, 70, 50]);
  assert.deepEqual(after(2), [20, 3, 188, 100, 75]);
});

test('healing never exceeds max hp', () => {
  const sim = quietSim();
  sim.php = 90;
  applyUpgrade(sim, 2);
  assert.equal(sim.php, sim.pmax);
});

test('enemies spawn in a ring off the player and get tougher over time', () => {
  for (const time of [0, 75]) {
    const seen = new Set();
    for (let n = 0; n < 100; n++) {
      const sim = createSim(`SPAWN${n}`);
      sim.time = time; sim.px = 500; sim.py = -200; sim.fireCd = 1e9;
      stepSim(sim, IDLE);
      assert.equal(aliveCount(sim), 1);
      const dist = Math.hypot(sim.ex[0] - 500, sim.ey[0] + 200);
      assert.ok(dist > 337 && dist < 421, `dist ${dist}`);
      near(sim.ehp[0], [18, 34, 90][sim.etype[0]] * (1 + time / 75), 0.05);
      seen.add(sim.etype[0]);
    }
    assert.equal(seen.size, 3);
  }
});

test('spawn interval shrinks with time and stops at its floor', () => {
  const intervalAt = time => { const sim = createSim('PACE'); sim.time = time; stepSim(sim, IDLE); return sim.spawnTimer; };
  near(intervalAt(0), 0.7);
  near(intervalAt(50), 0.5);
  near(intervalAt(10000), 0.18);
});

test('a full enemy pool skips the spawn without corrupting live enemies', () => {
  const sim = createSim('FULL');
  for (let i = 0; i < MAX_ENTITIES; i++) putEnemy(sim, i, { x: 5000 + i });
  stepSim(sim, IDLE);
  assert.equal(aliveCount(sim), MAX_ENTITIES);
  assert.equal(sim.ex[0], 5000);
  assert.equal(sim.ex[MAX_ENTITIES - 1], 5000 + MAX_ENTITIES - 1);
});

test('a full gem pool drops the new gem without corrupting others', () => {
  const sim = quietSim();
  for (let i = 0; i < MAX_ENTITIES; i++) putGem(sim, i, 9000);
  for (let k = 0; k < 20; k++) { sim.fireCd = 0; putEnemy(sim, 0, { x: 100, hp: 1 }); stepSim(sim, IDLE); }
  assert.equal(sim.kills, 20);
  assert.ok(sim.gx.every(x => x === 9000));
});

test('replay hash depends on the inputs, not only the seed', () => {
  const run = x => replayHash('DAWN28', 600, () => ({ x, y: 0 })).hash;
  assert.notEqual(run(1), run(-1));
});

test('replay stops at death', () => {
  const r = replayHash('DAWN28', 60 * 600, () => IDLE);
  assert.ok(r.tick < 60 * 600, `tick ${r.tick}`);
});

test('two level-ups in one tick grant two upgrade choices', { todo: 'BUG src/sim.hot.js: pendingLevel is a boolean, so the second choice is lost' }, () => {
  const sim = quietSim();
  for (let i = 0; i < 11; i++) putGem(sim, i, 5);
  stepSim(sim, IDLE);
  assert.equal(sim.level, 3);
  applyUpgrade(sim, 0);
  assert.ok(sim.pendingLevel);
});

test('replay hash notices lost health', { todo: 'BUG src/sim.hot.js: mixHash never sees php, xp or level' }, () => {
  const run = damage => replayHash('DAWN28', 600, (t, sim) => { if (t === 100) sim.php -= damage; return IDLE; }).hash;
  assert.notEqual(run(0), run(20));
});
