// KEBUN PANEN — boot. Live game: requestAnimationFrame loop, real input.
// Staged shot (?shot=N&seed=S): one deterministic frame, then freeze and
// announce readiness, so the screenshot driver captures the exact frame.
import { VIEW } from './config.js';
import { newWorld, step } from './world.js';
import { drawWorld } from './render.js';
import { attachInput } from './input.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1');
const shot = Number(params.get('shot') || '0');

const world = newWorld(seed);
window.__world = world;
window.__shot = shot;

if (shot >= 1 && shot <= 4) {
  stageShot(shot, world);
  drawWorld(ctx, world);
  window.__ready = true;
} else {
  attachInput(canvas, world, sfx);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    step(world, dt);
    drawWorld(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
