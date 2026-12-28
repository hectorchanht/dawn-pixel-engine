import { createSim, stepSim, applyUpgrade, aliveCount, TICK, MAX_ENTITIES } from './sim.hot.js';
import { buildAtlas } from './sprites.js';
import { createChip } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = (params.get('seed') || Math.random().toString(36).slice(2, 8).toUpperCase()).toUpperCase();
if (!params.get('seed')) { params.set('seed', seed); history.replaceState(null, '', '?' + params); }

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const atlas = buildAtlas(4);
const chip = createChip();
let sim = createSim(seed);
const input = { x: 0, y: 0 };
const keys = {};
let started = false, lastKills = 0, lastLevel = 1;

function resize() {
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
}
addEventListener('resize', resize); resize();

addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (sim.pendingLevel && ['1', '2', '3'].includes(e.key)) choose(Number(e.key) - 1);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

let touch = null;
canvas.addEventListener('pointerdown', e => { touch = { x: e.clientX, y: e.clientY }; start(); });
canvas.addEventListener('pointermove', e => {
  if (!touch) return;
  input.x = (e.clientX - touch.x) / 40; input.y = (e.clientY - touch.y) / 40;
});
addEventListener('pointerup', () => { touch = null; input.x = 0; input.y = 0; });

function start() {
  if (started) return;
  started = true; chip.start();
  document.getElementById('start').style.display = 'none';
}
document.getElementById('start').addEventListener('click', start);

const UPGRADES = ['⚔ 傷害 +30%', '🔥 射速 +25%', '👟 移速+磁石+回血'];
function choose(id) {
  applyUpgrade(sim, id);
  document.getElementById('levelup').style.display = 'none';
}
document.querySelectorAll('#levelup button').forEach((b, i) => b.addEventListener('click', () => choose(i)));

document.getElementById('share').addEventListener('click', async () => {
  const url = location.origin + location.pathname + '?seed=' + seed;
  const text = `夜獵挑戰 seed ${seed}：我捱咗 ${Math.floor(sim.time)}s、殺 ${sim.kills}、Lv${sim.level}。你得唔得？ ${url}`;
  try { await navigator.clipboard.writeText(text); } catch { prompt('複製挑戰連結', text); }
  document.getElementById('share').textContent = '✅ 已複製挑戰連結';
});

function drawSprite(name, x, y, size) {
  ctx.drawImage(atlas.canvas, atlas.index[name], 0, atlas.cell, atlas.cell, x - size / 2, y - size / 2, size, size);
}

let acc = 0, last = performance.now(), fpsCount = 0, fpsTime = 0, fps = 60;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.25) dt = 0.25;
  fpsCount++; fpsTime += dt;
  if (fpsTime >= 0.5) { fps = Math.round(fpsCount / fpsTime); fpsCount = 0; fpsTime = 0; }
  if (!touch) {
    input.x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
    input.y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  }
  if (started && !sim.pendingLevel && !sim.over) {
    acc += dt;
    while (acc >= TICK) { stepSim(sim, input); acc -= TICK; }
  }
  if (sim.kills > lastKills) { chip.sfx('hit'); lastKills = sim.kills; }
  if (sim.level > lastLevel) { chip.sfx('level'); lastLevel = sim.level; }
  if (sim.pendingLevel) document.getElementById('levelup').style.display = 'flex';
  if (sim.over) document.getElementById('over').style.display = 'flex';

  const W = canvas.width, H = canvas.height, dpr = devicePixelRatio;
  ctx.fillStyle = '#101826'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2 - sim.px * dpr, H / 2 - sim.py * dpr);
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = false;
  ctx.strokeStyle = 'rgba(255,255,255,.05)';
  for (let gx = Math.floor((sim.px - W / dpr / 2) / 64) * 64; gx < sim.px + W / dpr / 2; gx += 64) {
    ctx.beginPath(); ctx.moveTo(gx, sim.py - H / dpr / 2); ctx.lineTo(gx, sim.py + H / dpr / 2); ctx.stroke();
  }
  for (const t of sim.trees) { const wx = sim.px + ((t.x - sim.px + 900) % 1800 + 1800) % 1800 - 900; const wy = sim.py + ((t.y - sim.py + 900) % 1800 + 1800) % 1800 - 900; drawSprite('tree', wx, wy, 44 + t.s * 10); }
  for (let i = 0; i < MAX_ENTITIES; i++) if (sim.galive[i]) drawSprite('gem', sim.gx[i], sim.gy[i], 20);
  const names = ['slime', 'runner', 'tank'];
  for (let i = 0; i < MAX_ENTITIES; i++) if (sim.ealive[i]) drawSprite(names[sim.etype[i]], sim.ex[i], sim.ey[i], sim.etype[i] === 2 ? 52 : 34);
  if (sim.tick - (sim.shotTick || -99) < 4) {
    ctx.strokeStyle = '#e8b93e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sim.px, sim.py); ctx.lineTo(sim.lastShotX, sim.lastShotY); ctx.stroke();
  }
  drawSprite('hero', sim.px, sim.py, 40);
  ctx.restore();

  document.getElementById('hud').textContent =
    `⏱ ${Math.floor(sim.time)}s  💀 ${sim.kills}  ⭐ Lv${sim.level}  ❤️ ${Math.ceil(sim.php)}  🌱 seed ${seed}  ${fps}fps/${aliveCount(sim)}敵`;
  document.getElementById('xpfill').style.width = Math.min(100, sim.xp / sim.xpNext * 100) + '%';
  if (sim.over) document.getElementById('overtext').textContent =
    `捱咗 ${Math.floor(sim.time)}s · 殺 ${sim.kills} · Lv${sim.level} · seed ${seed}`;
}
requestAnimationFrame(frame);
window.__engine = { sim: () => sim, seed, start };
