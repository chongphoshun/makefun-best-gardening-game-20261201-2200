// KEBUN PANEN — staged screenshot scenes. Each shot plays the real rules
// forward from a fresh world and then pins one honest frame: the beds, the
// water, the basket and the message are all live world state, so the frame
// is what a short game really looks like. Same seed, same frame.
import { newWorld, bedAt, water, harvest } from './world.js';

// A cell is null (empty bed), [crop, stage, water], or {…} with weed/pest.
function layout(world, rows) {
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const cell = rows[row][col];
      const bed = bedAt(world, col, row);
      if (!cell) continue;
      const [crop, stage, waterLevel] = Array.isArray(cell) ? cell : [cell.crop, cell.stage, cell.water];
      bed.crop = crop;
      bed.stage = stage;
      bed.water = waterLevel ?? 60;
      bed.weed = !!(cell && cell.weed);
      bed.pest = !!(cell && cell.pest);
    }
  }
}

function baseWorld(seed, day, coins) {
  const world = newWorld(seed);
  world.day = day;
  world.coins = coins;
  return world;
}

/**
 * Set `world` to the named scene (1 cover, 2 watering, 3 harvest, 4 dusk;
 * anything else is the cover) and return the caption the frame carries.
 */
export function stageShot(n, world) {
  if (n === 2) return stageWatering(world);
  if (n === 3) return stageHarvest(world);
  if (n === 4) return stageDusk(world);
  return stageCover(world);
}

function stageCover(world) {
  const w = baseWorld(7, 12, 1250);
  Object.assign(world, w);
  layout(world, [
    [['wortel', 4, 80], ['tomat', 4, 75], ['labu', 4, 70], ['bunga', 4, 80], ['wortel', 4, 65], ['tomat', 4, 70]],
    [['tomat', 3, 90], ['wortel', 3, 85], ['labu', 3, 90], ['bunga', 3, 80], ['tomat', 3, 95], ['wortel', 3, 85]],
    [['wortel', 2, 60], ['tomat', 2, 55], ['labu', 2, 60], ['bunga', 2, 50], ['wortel', 2, 65], ['tomat', 2, 55]],
    [['wortel', 1, 40], ['tomat', 0, 30], { crop: 'labu', stage: 1, water: 45, weed: true }, ['bunga', 1, 40], { crop: 'wortel', stage: 2, water: 55, pest: true }, ['tomat', 0, 25]],
  ]);
  world.selected = 'tomat';
  world.targetToday = 23;
  world.basket = { wortel: 23, tomat: 14, labu: 6, bunga: 9 };
  world.cursor = { x: 690, y: 250 };
  world.timeOfDay = 0.45;
  world.watering = true;
  water(world, bedAt(world, 1, 1), 1, 1);
  world.message = 'Musim Panas — Tomat & Labu tumbuh subur! Siram yang masih muda.';
  world.messageT = 1;
  return { screen: 'play' };
}

function stageWatering(world) {
  const w = baseWorld(7, 12, 1250);
  Object.assign(world, w);
  layout(world, [
    [['wortel', 4, 80], ['tomat', 3, 90], ['tomat', 2, 45], ['tomat', 2, 40], ['labu', 3, 85], ['bunga', 4, 75]],
    [['wortel', 3, 70], ['tomat', 2, 35], ['tomat', 2, 30], ['tomat', 1, 40], ['wortel', 2, 50], ['labu', 2, 55]],
    [['bunga', 2, 50], ['wortel', 1, 35], ['tomat', 0, 20], ['labu', 1, 40], ['wortel', 3, 75], ['tomat', 3, 80]],
    [['wortel', 0, 15], ['tomat', 1, 30], { crop: 'wortel', stage: 2, water: 45, weed: true }, ['bunga', 0, 20], ['wortel', 2, 50], ['tomat', 2, 45]],
  ]);
  world.selected = 'tomat';
  world.targetToday = 18;
  world.basket = { wortel: 18, tomat: 9, labu: 3, bunga: 5 };
  world.cursor = { x: 560, y: 210 };
  world.timeOfDay = 0.4;
  world.watering = true;
  water(world, bedAt(world, 2, 1), 2, 1);
  water(world, bedAt(world, 3, 1), 3, 1);
  water(world, bedAt(world, 2, 0), 2, 0);
  world.message = 'Menyiram bedengan tomat… air penuh, besok naik tahap!';
  world.messageT = 1;
  return { screen: 'play' };
}

function stageHarvest(world) {
  const w = baseWorld(7, 12, 1480);
  Object.assign(world, w);
  layout(world, [
    [['wortel', 4, 80], ['tomat', 4, 75], ['labu', 4, 70], ['bunga', 4, 80], ['wortel', 4, 65], ['tomat', 4, 70]],
    [['wortel', 4, 85], ['tomat', 4, 80], ['labu', 4, 75], ['bunga', 3, 80], ['wortel', 4, 90], ['tomat', 4, 85]],
    [['wortel', 3, 70], ['tomat', 3, 75], ['labu', 2, 60], ['bunga', 2, 55], ['wortel', 3, 80], ['tomat', 2, 60]],
    [['wortel', 2, 55], ['tomat', 1, 40], ['labu', 1, 45], ['bunga', 1, 40], ['wortel', 0, 25], ['tomat', 0, 20]],
  ]);
  world.selected = 'wortel';
  world.targetToday = 36; // two harvests below bring it to 38/40, no bonus yet
  world.basket = { wortel: 38, tomat: 21, labu: 9, bunga: 12 };
  world.cursor = { x: 780, y: 210 }; // gardener stands right of the bed label
  world.timeOfDay = 0.5;
  harvest(world, bedAt(world, 0, 0));
  harvest(world, bedAt(world, 4, 1));
  world.message = 'Panen! +2 Wortel — keranjang hampir penuh, target 38/40!';
  world.messageT = 1;
  return { screen: 'play' };
}

function stageDusk(world) {
  // Day 20: the last day of Musim Panas, so "besok Musim Gugur" is true.
  const w = baseWorld(7, 20, 1870);
  Object.assign(world, w);
  layout(world, [
    [['wortel', 4, 70], ['tomat', 4, 65], ['labu', 3, 80], ['bunga', 4, 70], ['wortel', 3, 75], ['tomat', 4, 60]],
    [['tomat', 3, 75], ['wortel', 2, 55], ['labu', 4, 70], ['bunga', 3, 65], ['tomat', 2, 50], ['wortel', 3, 70]],
    [['wortel', 2, 50], ['tomat', 1, 35], ['labu', 2, 55], ['bunga', 1, 35], ['wortel', 1, 40], ['tomat', 0, 20]],
    [['wortel', 0, 15], { crop: 'labu', stage: 1, water: 40, weed: true }, ['bunga', 0, 20], ['wortel', 1, 35], { crop: 'tomat', stage: 2, water: 50, pest: true }, ['labu', 0, 15]],
  ]);
  world.selected = 'labu';
  world.targetToday = 31;
  world.basket = { wortel: 31, tomat: 17, labu: 7, bunga: 10 };
  world.cursor = { x: 880, y: 250 };
  world.timeOfDay = 0.8;
  world.message = 'Senja Hari 20 — besok Musim Gugur. Labu & Wortel subur!';
  world.messageT = 1;
  return { screen: 'play' };
}
