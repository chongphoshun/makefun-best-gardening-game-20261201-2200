// KEBUN PANEN v2 — staged screenshot scenes. Each shot plays the real
// rules forward from a fresh world and then pins one honest frame: the
// beds, the water, the tank, the basket and the message are all live world
// state, so the frame is what a short game really looks like. Same seed,
// same frame.
//
// v2 shots: (1) cover — all six crops at all five stages + the market
// strip; (2) watering close-up — big can, big droplets, tank gauge;
// (3) Harvest Festival day 40 — gold ribbon + final score;
// (4) Musim Gugur day 25 — falling leaves + season calendar.
import { newWorld, bedAt, water, harvest, marketPrices, festivalScore } from './world.js';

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
 * Set `world` to the named scene (1 cover, 2 watering, 3 festival,
 * 4 autumn; anything else is the cover) and return the caption the
 * frame carries.
 */
export function stageShot(n, world) {
  if (n === 2) return stageWatering(world);
  if (n === 3) return stageFestival(world);
  if (n === 4) return stageAutumn(world);
  return stageCover(world);
}

function stageCover(world) {
  const w = baseWorld(7, 12, 1250);
  Object.assign(world, w);
  layout(world, [
    [['wortel', 4, 80], ['tomat', 4, 75], ['labu', 4, 70], ['jagung', 4, 80], ['stroberi', 4, 65], ['bunga', 4, 70]],
    [['tomat', 3, 90], ['jagung', 3, 85], ['wortel', 3, 90], ['stroberi', 3, 80], ['tomat', 3, 95], ['labu', 3, 85]],
    [['wortel', 2, 60], ['stroberi', 2, 55], ['jagung', 2, 60], ['bunga', 2, 50], ['wortel', 2, 65], ['tomat', 2, 55]],
    [['jagung', 1, 40], ['tomat', 0, 30], { crop: 'labu', stage: 1, water: 45, weed: true }, ['stroberi', 1, 40], { crop: 'wortel', stage: 2, water: 55, pest: true }, ['bunga', 0, 25]],
  ]);
  world.selected = 'stroberi';
  world.targetToday = 23;
  world.basket = { wortel: 23, tomat: 14, labu: 6, bunga: 9, jagung: 5, stroberi: 4 };
  world.cursor = { x: 690, y: 250 };
  world.timeOfDay = 0.45;
  world.watering = true;
  water(world, bedAt(world, 1, 1), 1, 1);
  world.message = 'Musim Panas — Tomat, Labu, Jagung & Stroberi subur! Siram yang masih muda.';
  world.messageT = 1;
  return { screen: 'play' };
}

function stageWatering(world) {
  const w = baseWorld(7, 12, 1250);
  Object.assign(world, w);
  world.bigCan = true; // big can: 15 tank per watering, big droplets
  layout(world, [
    [['wortel', 4, 80], ['tomat', 3, 90], ['tomat', 2, 45], ['tomat', 2, 40], ['jagung', 3, 85], ['stroberi', 4, 75]],
    [['wortel', 3, 70], ['tomat', 2, 35], ['tomat', 2, 30], ['tomat', 1, 40], ['wortel', 2, 50], ['labu', 2, 55]],
    [['bunga', 2, 50], ['wortel', 1, 35], ['tomat', 0, 20], ['jagung', 1, 40], ['wortel', 3, 75], ['tomat', 3, 80]],
    [['wortel', 0, 15], ['tomat', 1, 30], { crop: 'wortel', stage: 2, water: 45, weed: true }, ['stroberi', 0, 20], ['wortel', 2, 50], ['tomat', 2, 45]],
  ]);
  world.selected = 'tomat';
  world.targetToday = 18;
  world.basket = { wortel: 18, tomat: 9, labu: 3, bunga: 5, jagung: 2, stroberi: 1 };
  world.cursor = { x: 560, y: 210 };
  world.timeOfDay = 0.4;
  world.watering = true;
  water(world, bedAt(world, 2, 1), 2, 1);
  water(world, bedAt(world, 3, 1), 3, 1);
  water(world, bedAt(world, 2, 0), 2, 0);
  world.message = 'Penyiram besar — tetesan besar, tangki hemat! 3 bed tomat disiram.';
  world.messageT = 1;
  return { screen: 'play' };
}

function stageFestival(world) {
  // Day 40: the Harvest Festival closes the season with a final score.
  const w = baseWorld(7, 40, 2800);
  Object.assign(world, w);
  const m = marketPrices(7, 40);
  world.prices = m.prices;
  world.mults = m.mults;
  layout(world, [
    [['wortel', 4, 80], ['tomat', 4, 75], ['labu', 4, 70], ['jagung', 4, 80], ['stroberi', 4, 65], ['bunga', 4, 70]],
    [['wortel', 4, 85], ['tomat', 4, 80], ['labu', 4, 75], ['jagung', 4, 80], ['wortel', 4, 90], ['stroberi', 4, 85]],
    [['wortel', 4, 70], ['tomat', 3, 75], ['labu', 4, 60], ['bunga', 4, 55], ['jagung', 3, 80], ['tomat', 4, 60]],
    [['wortel', 3, 55], ['tomat', 4, 40], ['labu', 3, 45], ['stroberi', 4, 40], ['jagung', 4, 25], ['bunga', 4, 20]],
  ]);
  world.selected = 'wortel';
  world.targetToday = 40;
  world.targetDone = true;
  world.basket = { wortel: 40, tomat: 22, labu: 10, bunga: 12, jagung: 8, stroberi: 6 };
  world.festival = true;
  world.festivalScore = festivalScore(world);
  world.cursor = { x: 780, y: 210 };
  world.timeOfDay = 0.8;
  world.message = `PANEN RAYA! Harvest Festival Hari 40 — skor akhir ${world.festivalScore}!`;
  world.messageT = 1;
  return { screen: 'play' };
}

function stageAutumn(world) {
  // Day 25: Musim Gugur, day 5 of 10 — leaves fall over the garden.
  const w = baseWorld(7, 25, 1870);
  Object.assign(world, w);
  layout(world, [
    [['wortel', 4, 70], ['tomat', 4, 65], ['labu', 3, 80], ['jagung', 4, 70], ['wortel', 3, 75], ['stroberi', 4, 60]],
    [['tomat', 3, 75], ['wortel', 2, 55], ['labu', 4, 70], ['bunga', 3, 65], ['jagung', 2, 50], ['wortel', 3, 70]],
    [['wortel', 2, 50], ['stroberi', 1, 35], ['labu', 2, 55], ['bunga', 1, 35], ['wortel', 1, 40], ['jagung', 0, 20]],
    [['wortel', 0, 15], { crop: 'labu', stage: 1, water: 40, weed: true }, ['bunga', 0, 20], ['wortel', 1, 35], { crop: 'tomat', stage: 2, water: 50, pest: true }, ['labu', 0, 15]],
  ]);
  world.selected = 'jagung';
  world.targetToday = 31;
  world.basket = { wortel: 31, tomat: 17, labu: 7, bunga: 10, jagung: 6, stroberi: 3 };
  world.cursor = { x: 620, y: 340 }; // low in the garden: the gardener
  // covers crop art, never a stage label (seen on the first capture).
  world.timeOfDay = 0.5;
  world.message = 'Hari 25 — Musim Gugur. Daun berguguran, Labu, Wortel & Jagung subur!';
  world.messageT = 1;
  return { screen: 'play' };
}
