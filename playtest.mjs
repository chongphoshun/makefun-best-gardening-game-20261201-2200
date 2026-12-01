// KEBUN PANEN — headless playtest. Drives the pure-logic world module in
// Node (no browser) and asserts the rules the screenshots depend on:
// planting, watering, growth, harvest, target, selling, weeds, pests,
// seasons, and deterministic staging (same shot twice = same snapshot).
// Usage: node playtest.mjs
import {
  newWorld, bedAt, plant, water, harvest, pullWeed, removePest,
  buySeeds, sellBasket, clickBed, nextDay, seasonOf, seasonName,
  readyCount, plantedCount, basketTotal, step,
} from './game/src/world.js';
import { stageShot } from './game/src/shots.js';
import { CROPS, DAILY_TARGET } from './game/src/config.js';

let passed = 0;
let failed = 0;
function check(name, cond, extra = '') {
  if (cond) {
    passed += 1;
    console.log('PASS ' + name);
  } else {
    failed += 1;
    console.log('FAIL ' + name + (extra ? ' — ' + extra : ''));
  }
}

function snapshot(world) {
  return JSON.stringify({
    day: world.day, coins: world.coins, seeds: world.seeds, basket: world.basket,
    beds: world.beds.map((b) => [b.crop, b.stage, b.water, b.weed, b.pest]),
    targetToday: world.targetToday, targetDone: world.targetDone,
    message: world.message, droplets: world.droplets.length,
  });
}

// --- planting & watering ---
{
  const w = newWorld(1);
  const bed = bedAt(w, 0, 0);
  check('plant wortel on empty bed', plant(w, bed) && bed.crop === 'wortel' && bed.stage === 0);
  check('seed count drops by 1', w.seeds.wortel === 11);
  check('plant again on same bed fails', !plant(w, bed));
  check('water sets 100', water(w, bed, 0, 0) && bed.water === 100);
  check('water spawns droplets', w.droplets.length === 14);
  const empty = bedAt(w, 5, 3);
  check('water on empty bed fails', !water(w, empty, 5, 3));
  check('re-water a soaked bed fails', !water(w, bed, 0, 0));
}

// --- growth across days ---
{
  const w = newWorld(2);
  const bed = bedAt(w, 0, 0);
  plant(w, bed);
  water(w, bed, 0, 0);
  nextDay(w);
  check('watered crop grows a stage overnight', bed.stage === 1, 'stage=' + bed.stage);
  check('water decays overnight', bed.water === 55, 'water=' + bed.water);
  const dry = bedAt(w, 1, 0);
  plant(w, dry);
  nextDay(w);
  check('unwatered crop does not grow', dry.stage === 0, 'stage=' + dry.stage);
}

// --- harvest & target ---
{
  const w = newWorld(3);
  const bed = bedAt(w, 0, 0);
  bed.crop = 'wortel'; bed.stage = 4; bed.water = 80;
  const got = harvest(w, bed);
  check('harvest ready wortel', got === 'wortel' && w.basket.wortel === 1);
  check('bed empties after harvest', bed.crop === null && bed.stage === 0);
  check('target counts wortel', w.targetToday === 1);
  const young = bedAt(w, 1, 0);
  young.crop = 'tomat'; young.stage = 2;
  check('harvest unready crop fails', harvest(w, young) === null);
}

// --- target bonus ---
{
  const w = newWorld(4);
  w.targetToday = DAILY_TARGET.count - 1;
  const bed = bedAt(w, 0, 0);
  bed.crop = 'wortel'; bed.stage = 4;
  const coinsBefore = w.coins;
  harvest(w, bed);
  check('target completes at 40 wortel', w.targetDone === true);
  check('target bonus pays +200', w.coins === coinsBefore + DAILY_TARGET.bonus, 'coins=' + w.coins);
}

// --- economy: buy & sell ---
{
  const w = newWorld(5);
  const coins = w.coins;
  check('buy 5 tomat seeds', buySeeds(w, 'tomat') && w.seeds.tomat === 13 && w.coins === coins - 75);
  w.basket = { wortel: 4, tomat: 2, labu: 1, bunga: 3 };
  const earned = sellBasket(w);
  const expected = 4 * 25 + 2 * 40 + 1 * 60 + 3 * 35;
  check('sell basket pays price x count', earned === expected && w.coins === coins - 75 + expected, 'earned=' + earned);
  check('basket empties after sell', basketTotal(w) === 0);
  check('sell empty basket earns 0', sellBasket(w) === 0);
  const poor = newWorld(6);
  poor.coins = 5;
  check('buy with too few coins fails', !buySeeds(poor, 'labu'));
}

// --- weeds & pests ---
{
  const w = newWorld(7);
  const bed = bedAt(w, 2, 2);
  bed.weed = true;
  check('pull weed', pullWeed(w, bed) && bed.weed === false);
  check('pull weed twice fails', !pullWeed(w, bed));
  const crop = bedAt(w, 3, 3);
  crop.crop = 'tomat'; crop.stage = 2; crop.pest = true;
  check('remove pest', removePest(w, crop) && crop.pest === false);
  // A pested crop does not grow overnight.
  crop.pest = true;
  crop.water = 100;
  nextDay(w);
  check('pested crop does not grow', crop.stage === 2, 'stage=' + crop.stage);
}

// --- seasons ---
{
  check('day 12 is Musim Panas', seasonOf(12) === 1 && seasonName(12) === 'Panas');
  check('day 1 is Musim Semi', seasonOf(1) === 0);
  check('day 20 is still Panas', seasonOf(20) === 1);
  check('day 21 is Musim Gugur', seasonOf(21) === 2 && seasonName(21) === 'Gugur');
  check('day 31 is Musim Dingin', seasonOf(31) === 3);
  check('day 41 wraps to Semi', seasonOf(41) === 0);
}

// --- clickBed priorities ---
{
  const w = newWorld(8);
  const bed = bedAt(w, 0, 0);
  bed.weed = true;
  check('click pulls weed first', clickBed(w, 0, 0) && bed.weed === false);
  bed.crop = 'wortel'; bed.stage = 4;
  check('click harvests ready crop', clickBed(w, 0, 0) && w.basket.wortel === 1);
  const planted = bedAt(w, 1, 0);
  planted.crop = 'tomat'; planted.stage = 1; planted.water = 10;
  check('click waters growing crop', clickBed(w, 1, 0) && planted.water === 100);
  const empty = bedAt(w, 2, 0);
  check('click plants on empty bed', clickBed(w, 2, 0) && empty.crop === 'wortel');
}

// --- deterministic staging ---
{
  const a = newWorld(7);
  stageShot(1, a);
  const snapA = snapshot(a);
  const b = newWorld(7);
  stageShot(1, b);
  check('shot 1 stages identically twice', snapshot(b) === snapA);
  check('shot 1 has all four stages visible', [0, 1, 2, 3, 4].every((s) => a.beds.some((x) => x.stage === s && x.crop)));
  check('shot 1 has a ready bed', readyCount(a) > 0, 'ready=' + readyCount(a));
  check('shot 1 has all four crops', ['wortel', 'tomat', 'labu', 'bunga'].every((c) => a.beds.some((x) => x.crop === c)));
  check('shot 1 is day 12 Panas', a.day === 12 && seasonName(a.day) === 'Panas');
  check('shot 1 has weed + pest visible', a.beds.some((x) => x.weed) && a.beds.some((x) => x.pest));
  const c = newWorld(7);
  stageShot(3, c);
  check('shot 3 basket is full', basketTotal(c) >= 70, 'total=' + basketTotal(c));
  check('shot 3 target is 38/40', c.targetToday === 38 && !c.targetDone);
  const d = newWorld(7);
  stageShot(4, d);
  check('shot 4 is day 20 dusk', d.day === 20 && d.timeOfDay === 0.8 && seasonName(d.day + 1) === 'Gugur');
  const e = newWorld(7);
  stageShot(2, e);
  check('shot 2 has droplets falling', e.droplets.length > 0, 'droplets=' + e.droplets.length);
}

// --- step() housekeeping ---
{
  const w = newWorld(9);
  const bed = bedAt(w, 0, 0);
  plant(w, bed);
  water(w, bed, 0, 0);
  const drops = w.droplets.length;
  step(w, 2);
  check('droplets fade over time', w.droplets.length < drops, `${w.droplets.length}/${drops}`);
  check('message fades', w.messageT < 1);
}

// --- nextDay spawns stay bounded ---
{
  const w = newWorld(10);
  for (let i = 0; i < 10; i += 1) nextDay(w);
  check('ten days pass', w.day === 22);
  check('planted count sane after 10 nights', plantedCount(w) >= 0 && plantedCount(w) <= 24);
}

console.log(`\n${passed} PASSED, ${failed} failed`);
process.exit(failed ? 1 : 0);
