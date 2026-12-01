// KEBUN PANEN — static tuning for the garden. One place holds every number
// the world, the renderer and the playtests agree on, so a staged screenshot
// and a live game can never drift apart.
export const VIEW = { width: 1280, height: 480 };
export const HUD_H = 46;
export const BAR_H = 80; // bottom inventory bar height
export const GARDEN = { x: 16, y: 54, cols: 6, rows: 4, bedW: 196, bedH: 76, gapX: 12, gapY: 10 };

// Four crops, five visible stages each (0 seed .. 4 ready to harvest).
// price = seed cost, sell = coins per harvested crop, growDays = days
// seed->ready when watered in-season (off-season grows only half the
// nights). Wortel is the hardy staple: it grows in every season, which is
// why the daily target is always wortel.
export const CROPS = {
  wortel: { name: 'Wortel', key: '1', price: 10, sell: 25, growDays: 3, color: '#e8702a', leaf: '#3f9e4d', seasons: [0, 1, 2, 3] },
  tomat: { name: 'Tomat', key: '2', price: 15, sell: 40, growDays: 4, color: '#d9382b', leaf: '#2f7d3a', seasons: [1] },
  labu: { name: 'Labu', key: '3', price: 20, sell: 60, growDays: 5, color: '#e8912d', leaf: '#4a7d2e', seasons: [1, 2] },
  bunga: { name: 'Bunga', key: '4', price: 12, sell: 35, growDays: 3, color: '#f2c230', leaf: '#3f8f4f', seasons: [0] },
};
export const CROP_ORDER = ['wortel', 'tomat', 'labu', 'bunga'];

export const SEASONS = [
  { name: 'Semi', short: 'SEMI', tint: '#bfe3a0', boost: ['bunga'], note: 'Bunga subur' },
  { name: 'Panas', short: 'PANAS', tint: '#ffd98a', boost: ['tomat', 'labu'], note: 'Tomat & Labu subur' },
  { name: 'Gugur', short: 'GUGUR', tint: '#e8b06a', boost: ['labu', 'wortel'], note: 'Labu & Wortel subur' },
  { name: 'Dingin', short: 'DINGIN', tint: '#a8c8e8', boost: ['wortel'], note: 'Wortel subur' },
];
export const DAYS_PER_SEASON = 10;
export const DAILY_TARGET = { crop: 'wortel', count: 40, bonus: 200 };
export const WIN_COINS = 3000;
export const START = { coins: 1250, day: 12, seeds: { wortel: 12, tomat: 8, labu: 5, bunga: 6 } };

// A bed's growth clock: water above this line lets a crop grow one stage a day.
export const WATER_GROW = 50;
export const WATER_MAX = 100;
export const WATER_DECAY = 45; // lost each night
export const WEED_CHANCE = 0.16; // per empty-ish bed each night
export const PEST_CHANCE = 0.10; // per planted bed each night
