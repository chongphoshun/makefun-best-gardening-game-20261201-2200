// KEBUN PANEN v2 — mouse + keyboard. The canvas listens; the world decides.
// Clicking a bed plants, waters or harvests (world.clickBed); clicking a
// seed slot selects it; clicking the well (or the tank gauge) refills the
// tank; J sells, N ends the day, B buys 5 of the selected seed, W refills
// the tank, G buys the big watering can, F buys fertilizer, R restarts
// after the PANEN RAYA win.
import { CROPS, CROP_ORDER, GARDEN, HUD_H, BAR_H, VIEW } from './config.js';
import { bedFromPoint, clickBed, buySeeds, sellBasket, nextDay, newWorld, refillTank, buyBigCan, buyFertilizer } from './world.js';
import { WELL_RECT, TANK_RECT } from './render.js';

function canvasPos(evt, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((evt.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

function seedSlotAt(x, y) {
  if (y < VIEW.height - BAR_H + 8 || y > VIEW.height - BAR_H + 42) return null;
  let sx = 68;
  for (const crop of CROP_ORDER) {
    if (x >= sx && x < sx + 100) return crop;
    sx += 106;
  }
  return null;
}

function buttonAt(x, y) {
  const y0 = VIEW.height - BAR_H;
  if (y < y0 + 10 || y > y0 + 40) return null;
  if (x >= 1010 && x < 1128) return 'sell';
  if (x >= 1140 && x < 1258) return 'next';
  return null;
}

function wellAt(x, y) {
  const inRect = (r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  return inRect(WELL_RECT) || inRect(TANK_RECT);
}

export function attachInput(canvas, world, sfx) {
  canvas.addEventListener('mousemove', (evt) => {
    const p = canvasPos(evt, canvas);
    world.cursor.x = p.x;
    world.cursor.y = p.y;
  });
  canvas.addEventListener('click', (evt) => {
    const p = canvasPos(evt, canvas);
    const slot = seedSlotAt(p.x, p.y);
    if (slot) {
      world.selected = slot;
      sfx('select');
      return;
    }
    const btn = buttonAt(p.x, p.y);
    if (btn === 'sell') {
      const earned = sellBasket(world);
      if (earned > 0) sfx('sell');
      return;
    }
    if (btn === 'next') {
      nextDay(world);
      sfx('day');
      return;
    }
    if (wellAt(p.x, p.y)) {
      if (refillTank(world)) sfx('buy');
      return;
    }
    const hit = bedFromPoint(p.x, p.y);
    if (hit) {
      const bed = world.beds[hit.row * GARDEN.cols + hit.col];
      const wasWeed = bed.weed;
      const wasPest = bed.pest;
      const before = bed.crop === null ? 'empty' : bed.stage >= 4 ? 'ready' : 'growing';
      if (clickBed(world, hit.col, hit.row)) {
        if (wasWeed) sfx('weed');
        else if (wasPest) sfx('pest');
        else if (before === 'ready') sfx('harvest');
        else if (before === 'growing') sfx('water');
        else sfx('plant');
      }
    }
  });
  window.addEventListener('keydown', (evt) => {
    // Holding a key must not repeat-buy: one press, one purchase.
    if (evt.repeat) return;
    const k = evt.key.toLowerCase();
    if (k >= '1' && k <= '6') {
      world.selected = CROP_ORDER[Number(k) - 1];
      sfx('select');
    } else if (k === 'j') {
      if (sellBasket(world) > 0) sfx('sell');
    } else if (k === 'n') {
      nextDay(world);
      sfx('day');
    } else if (k === 'b') {
      if (buySeeds(world, world.selected)) sfx('buy');
    } else if (k === 'w') {
      if (refillTank(world)) sfx('buy');
    } else if (k === 'g') {
      if (buyBigCan(world)) sfx('buy');
    } else if (k === 'f') {
      if (buyFertilizer(world)) sfx('buy');
    } else if (k === 'r' && world.won) {
      const fresh = newWorld(world.seed + 1);
      Object.keys(world).forEach((key) => delete world[key]);
      Object.assign(world, fresh);
    }
  });
}
