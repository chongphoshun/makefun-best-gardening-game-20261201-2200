// KEBUN PANEN v2 — headless playtest. Drives the pure-logic world module in
// Node (no browser) and asserts the rules the screenshots depend on:
// planting, watering, growth, harvest, target, selling, weeds, pests,
// seasons, and deterministic staging (same shot twice = same snapshot) —
// plus the v2 systems: the daily market, the water tank + well, the big
// can + fertilizer upgrades, and the Harvest Festival finale.
// Usage: node playtest.mjs
import {
  newWorld, bedAt, plant, water, harvest, pullWeed, removePest,
  buySeeds, sellBasket, clickBed, nextDay, seasonOf, seasonName,
  readyCount, plantedCount, basketTotal, step,
  marketPrices, refillTank, buyBigCan, buyFertilizer, festivalScore,
} from './game/src/world.js';
import { stageShot } from './game/src/shots.js';
import { CROPS, CROP_ORDER, DAILY_TARGET } from './game/src/config.js';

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
    tank: world.tank, bigCan: world.bigCan, fertArmed: world.fertArmed,
    festival: world.festival, festivalScore: world.festivalScore,
    prices: world.prices,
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
  check('water drains tank 25', w.tank === 75, 'tank=' + w.tank);
  check('water spawns droplets', w.droplets.length === 14);
  const empty = bedAt(w, 5, 3);
  check('water on empty bed fails', !water(w, empty, 5, 3));
  check('re-water a soaked bed fails', !water(w, bed, 0, 0));
  const jbed = bedAt(w, 3, 3);
  w.selected = 'jagung';
  check('plant jagung on empty bed', plant(w, jbed) && jbed.crop === 'jagung');
  const sbed = bedAt(w, 4, 3);
  w.selected = 'stroberi';
  check('plant stroberi on empty bed', plant(w, sbed) && sbed.crop === 'stroberi');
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

// --- economy: buy & sell at market prices ---
{
  const w = newWorld(5);
  const coins = w.coins;
  check('buy 5 tomat seeds', buySeeds(w, 'tomat') && w.seeds.tomat === 13 && w.coins === coins - 75);
  w.basket = { wortel: 4, tomat: 2, labu: 1, bunga: 3, jagung: 2, stroberi: 1 };
  const earned = sellBasket(w);
  const expected = 4 * w.prices.wortel + 2 * w.prices.tomat + 1 * w.prices.labu
    + 3 * w.prices.bunga + 2 * w.prices.jagung + 1 * w.prices.stroberi;
  check('sell basket pays market price x count', earned === expected && w.coins === coins - 75 + expected, 'earned=' + earned + ' expected=' + expected);
  check('basket empties after sell', basketTotal(w) === 0);
  check('sell empty basket earns 0', sellBasket(w) === 0);
  const poor = newWorld(6);
  poor.coins = 5;
  check('buy with too few coins fails', !buySeeds(poor, 'labu'));
}

// --- daily market ---
{
  const a = marketPrices(21, 12);
  const b = marketPrices(21, 12);
  check('market is deterministic per day', JSON.stringify(a) === JSON.stringify(b));
  const c = marketPrices(21, 13);
  check('market turns over next day', JSON.stringify(c.prices) !== JSON.stringify(a.prices));
  check('every price is a listed multiplier of base sell', CROP_ORDER.every((cr) => [0.8, 1, 1.25, 1.5].some((m) => Math.round(CROPS[cr].sell * m) === a.prices[cr])));
  check('market prices are integers above zero', CROP_ORDER.every((cr) => Number.isInteger(a.prices[cr]) && a.prices[cr] >= 1));
}

// --- water tank, well, big can, fertilizer ---
{
  const w = newWorld(11);
  check('tank starts full 100', w.tank === 100);
  for (let i = 0; i < 4; i += 1) {
    const bed = bedAt(w, i, 0);
    plant(w, bed);
    water(w, bed, i, 0);
  }
  check('four waterings drain the tank', w.tank === 0, 'tank=' + w.tank);
  const bed5 = bedAt(w, 4, 0);
  plant(w, bed5);
  check('watering with empty tank fails', !water(w, bed5, 4, 0));
  const coinsBefore = w.coins;
  check('refill costs 15 and fills tank', refillTank(w) && w.tank === 100 && w.coins === coinsBefore - 15);
  check('refill when full fails', !refillTank(w));
  const poor = newWorld(12);
  poor.coins = 5;
  poor.tank = 10;
  check('refill when broke fails', !refillTank(poor));
  const rich = newWorld(13);
  check('buy big can costs 300', buyBigCan(rich) && rich.bigCan && rich.coins === 1250 - 300);
  const bbed = bedAt(rich, 0, 0);
  plant(rich, bbed);
  water(rich, bbed, 0, 0);
  check('big can watering costs 15', rich.tank === 85, 'tank=' + rich.tank);
  check('big can droplets are big', rich.droplets.every((d) => d.r === 5));
  check('buy big can twice fails', !buyBigCan(rich));
  const f = newWorld(14);
  check('buy fertilizer costs 150 and arms', buyFertilizer(f) && f.fertArmed && f.coins === 1250 - 150);
  const fbed = bedAt(f, 0, 0);
  plant(f, fbed);
  water(f, fbed, 0, 0);
  nextDay(f);
  check('fertilized crop grows 2 stages overnight', fbed.stage === 2, 'stage=' + fbed.stage);
  check('fertilizer is spent after one night', f.fertArmed === false);
}

// --- Harvest Festival finale ---
{
  const w = newWorld(15);
  w.day = 39;
  w.coins = 2000;
  w.basket = { wortel: 10, tomat: 5, labu: 2, bunga: 3, jagung: 1, stroberi: 1 };
  const bed = bedAt(w, 0, 0);
  bed.crop = 'wortel'; bed.stage = 4;
  const bed2 = bedAt(w, 1, 0);
  bed2.crop = 'tomat'; bed2.stage = 2;
  nextDay(w);
  check('day 40 starts the festival', w.day === 40 && w.festival === true);
  const expected = w.coins
    + 10 * w.prices.wortel + 5 * w.prices.tomat + 2 * w.prices.labu
    + 3 * w.prices.bunga + 1 * w.prices.jagung + 1 * w.prices.stroberi
    + 1 * 20 + 2 * 5;
  check('festival score counts coins + basket + beds', w.festivalScore === expected, 'score=' + w.festivalScore + ' expected=' + expected);
  check('festival score beats coins alone', w.festivalScore > w.coins);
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
  check('shot 1 has all five stages visible', [0, 1, 2, 3, 4].every((s) => a.beds.some((x) => x.stage === s && x.crop)));
  check('shot 1 has a ready bed', readyCount(a) > 0, 'ready=' + readyCount(a));
  check('shot 1 has all six crops', ['wortel', 'tomat', 'labu', 'bunga', 'jagung', 'stroberi'].every((c) => a.beds.some((x) => x.crop === c)));
  check('shot 1 is day 12 Panas', a.day === 12 && seasonName(a.day) === 'Panas');
  check('shot 1 has weed + pest visible', a.beds.some((x) => x.weed) && a.beds.some((x) => x.pest));
  check('shot 1 tank is 75 after one watering', a.tank === 75, 'tank=' + a.tank);
  const c = newWorld(7);
  stageShot(3, c);
  check('shot 3 is festival day 40', c.day === 40 && c.festival === true);
  check('shot 3 festival score is positive', c.festivalScore > 0, 'score=' + c.festivalScore);
  check('shot 3 basket is full', basketTotal(c) >= 90, 'total=' + basketTotal(c));
  const d = newWorld(7);
  stageShot(4, d);
  check('shot 4 is day 25 Gugur', d.day === 25 && seasonName(d.day) === 'Gugur');
  const e = newWorld(7);
  stageShot(2, e);
  check('shot 2 has droplets falling', e.droplets.length > 0, 'droplets=' + e.droplets.length);
  check('shot 2 droplets are big', e.droplets.every((x) => x.r === 5));
  check('shot 2 tank is 55 after 3 big waterings', e.tank === 55, 'tank=' + e.tank);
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
