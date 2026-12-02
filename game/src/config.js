// KEBUN PANEN v2 — static tuning for the garden. One place holds every
// number the world, the renderer and the playtests agree on, so a staged
// screenshot and a live game can never drift apart.
//
// v2 adds: 2 crops (Jagung, Stroberi — 6 total), a daily market (prices
// move every morning), a water tank you refill at the well, buyable
// upgrades (big watering can, fertilizer), and the Harvest Festival on
// day 40 with a final score.
export const VIEW = { width: 1280, height: 480 };
export const HUD_H = 46;
export const BAR_H = 80; // bottom inventory bar height
export const GARDEN = { x: 16, y: 54, cols: 6, rows: 4, bedW: 196, bedH: 76, gapX: 12, gapY: 10 };

// Six crops, five visible stages each (0 seed .. 4 ready to harvest).
// price = seed cost, sell = base coins per harvested crop (the daily
// market multiplies this), growDays = days seed->ready when watered
// in-season (off-season grows only half the nights). Wortel is the hardy
// staple: it grows in every season, which is why the daily target is
// always wortel. Jagung is the tall summer earner; Stroberi is the dear
// spring fruit that pays best on a good market day.
export const CROPS = {
  wortel: { name: 'Wortel', key: '1', price: 10, sell: 25, growDays: 3, color: '#e8702a', leaf: '#3f9e4d', seasons: [0, 1, 2, 3] },
  tomat: { name: 'Tomat', key: '2', price: 15, sell: 40, growDays: 4, color: '#d9382b', leaf: '#2f7d3a', seasons: [1] },
  labu: { name: 'Labu', key: '3', price: 20, sell: 60, growDays: 5, color: '#e8912d', leaf: '#4a7d2e', seasons: [1, 2] },
  bunga: { name: 'Bunga', key: '4', price: 12, sell: 35, growDays: 3, color: '#f2c230', leaf: '#3f8f4f', seasons: [0] },
  jagung: { name: 'Jagung', key: '5', price: 18, sell: 55, growDays: 4, color: '#f2d13c', leaf: '#4a7d2e', seasons: [1, 2] },
  stroberi: { name: 'Stroberi', key: '6', price: 25, sell: 70, growDays: 4, color: '#e83a5a', leaf: '#2f7d3a', seasons: [0, 1] },
};
export const CROP_ORDER = ['wortel', 'tomat', 'labu', 'bunga', 'jagung', 'stroberi'];

export const SEASONS = [
  { name: 'Semi', short: 'SEMI', tint: '#bfe3a0', boost: ['bunga', 'stroberi'], note: 'Bunga & Stroberi subur' },
  { name: 'Panas', short: 'PANAS', tint: '#ffd98a', boost: ['tomat', 'labu', 'jagung', 'stroberi'], note: 'Tomat, Labu, Jagung & Stroberi subur' },
  { name: 'Gugur', short: 'GUGUR', tint: '#e8b06a', boost: ['labu', 'wortel', 'jagung'], note: 'Labu, Wortel & Jagung subur' },
  { name: 'Dingin', short: 'DINGIN', tint: '#a8c8e8', boost: ['wortel'], note: 'Wortel subur' },
];
export const DAYS_PER_SEASON = 10;
export const DAILY_TARGET = { crop: 'wortel', count: 40, bonus: 200 };
export const WIN_COINS = 3000;
export const START = { coins: 1250, day: 12, seeds: { wortel: 12, tomat: 8, labu: 5, bunga: 6, jagung: 5, stroberi: 4 } };

// The daily market: each morning every crop's sell price is its base
// sell x one of these multipliers, rolled from (seed, day) — the same
// day always has the same market, so screenshots stay deterministic.
export const MARKET_MULTS = [0.8, 1.0, 1.25, 1.5];
export const MARKET_BEST_MARK = 1.5; // the top multiplier, starred in the HUD

// Water management: the tank holds this much; one watering drains
// WATER_COST (or WATER_COST_BIG with the big can); the well refills it
// for REFILL_COST coins. Four waterings per tank, then a trip to the well.
export const TANK_MAX = 100;
export const WATER_COST = 25;
export const WATER_COST_BIG = 15;
export const REFILL_COST = 15;
export const TANK_LOW_WARN = 25; // below this the well flashes ISI!

// Upgrades, bought with coins: the big can sips the tank, fertilizer
// doubles tonight's growth on every watered bed (one night per purchase).
export const BIG_CAN_COST = 300;
export const FERTILIZER_COST = 150;

// The Harvest Festival: day 40 closes the season with a final score.
export const FESTIVAL_DAY = 40;

// A bed's growth clock: water above this line lets a crop grow one stage a day.
export const WATER_GROW = 50;
export const WATER_MAX = 100;
export const WATER_DECAY = 45; // lost each night
export const WEED_CHANCE = 0.16; // per empty-ish bed each night
export const PEST_CHANCE = 0.10; // per planted bed each night
