// KEBUN PANEN v2 — the garden itself: beds, crops, water, weeds, pests,
// coins, the daily target, the daily market, the water tank, upgrades,
// and the Harvest Festival. Pure logic, no DOM and no canvas, so the
// playtest can drive it headless and the renderer only draws what it says.
import {
  CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, DAILY_TARGET, WIN_COINS,
  START, WATER_GROW, WATER_MAX, WATER_DECAY, WEED_CHANCE, PEST_CHANCE, GARDEN,
  MARKET_MULTS, MARKET_BEST_MARK, TANK_MAX, WATER_COST, WATER_COST_BIG,
  REFILL_COST, BIG_CAN_COST, FERTILIZER_COST, FESTIVAL_DAY,
} from './config.js';
import { mulberry32 } from './rng.js';

export const BED_COUNT = GARDEN.rows * GARDEN.cols;

export function seasonOf(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
}
export function seasonDayOf(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
export function seasonName(day) {
  return SEASONS[seasonOf(day)].name;
}
export function inSeason(crop, day) {
  return CROPS[crop].seasons.includes(seasonOf(day));
}

/** Today's market prices, rolled deterministically from (seed, day). */
export function marketPrices(seed, day) {
  const next = mulberry32(seed * 100003 + day * 917);
  const prices = {};
  const mults = {};
  for (const crop of CROP_ORDER) {
    const mult = MARKET_MULTS[Math.floor(next() * MARKET_MULTS.length)];
    mults[crop] = mult;
    prices[crop] = Math.max(1, Math.round(CROPS[crop].sell * mult));
  }
  return { prices, mults };
}

export function newBed() {
  return { crop: null, stage: 0, water: 0, weed: false, pest: false };
}

export function newWorld(seed = 1) {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i += 1) beds.push(newBed());
  const market = marketPrices(seed, START.day);
  return {
    seed,
    day: START.day,
    coins: START.coins,
    seeds: { ...START.seeds },
    basket: { wortel: 0, tomat: 0, labu: 0, bunga: 0, jagung: 0, stroberi: 0 },
    beds,
    selected: 'wortel',
    targetToday: 0,
    targetDone: false,
    won: false,
    // v2 systems
    tank: TANK_MAX,
    bigCan: false,
    fertArmed: false,
    festival: false,
    festivalScore: 0,
    prices: market.prices,
    mults: market.mults,
    message: 'Selamat datang di KEBUN PANEN — klik bedengan kosong untuk menanam!',
    messageT: 0,
    droplets: [],
    dropSeed: 0,
    cursor: { x: 640, y: 230 },
    watering: false,
    timeOfDay: 0.45,
    log: [],
  };
}

export function bedRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.bedW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.bedH + GARDEN.gapY),
    w: GARDEN.bedW,
    h: GARDEN.bedH,
  };
}

/** Which bed (if any) a point in the garden falls on. */
export function bedFromPoint(x, y) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      const r = bedRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { col, row, bed: null };
    }
  }
  return null;
}

export function bedAt(world, col, row) {
  return world.beds[row * GARDEN.cols + col];
}

function say(world, text) {
  world.message = text;
  world.messageT = 1;
  world.log.push(`Hari ${world.day}: ${text}`);
}

function spawnDroplets(world, rect) {
  const next = mulberry32(world.seed * 1000 + world.dropSeed);
  world.dropSeed += 1;
  const big = world.bigCan;
  for (let i = 0; i < 14; i += 1) {
    world.droplets.push({
      x: rect.x + 20 + next() * (rect.w - 40),
      y: rect.y - 14 - next() * 26,
      vy: 90 + next() * 60,
      life: 1,
      r: big ? 5 : 3,
    });
  }
  if (world.droplets.length > 90) world.droplets.splice(0, world.droplets.length - 90);
}

/** Plant the selected seed on an empty bed. False when it cannot happen. */
export function plant(world, bed) {
  if (bed.crop !== null) return false;
  const crop = world.selected;
  if (world.seeds[crop] <= 0) {
    say(world, `Benih ${CROPS[crop].name} habis — tekan B untuk beli 5 (Rp${CROPS[crop].price * 5})!`);
    return false;
  }
  world.seeds[crop] -= 1;
  bed.crop = crop;
  bed.stage = 0;
  bed.water = 0;
  say(world, `Menanam ${CROPS[crop].name} — siram supaya tumbuh!`);
  return true;
}

/** Water a planted bed. Drains the tank; false on an empty bed, a soaked
 *  bed, or an empty tank. */
export function water(world, bed, col, row) {
  if (bed.crop === null) return false;
  if (bed.water >= WATER_MAX) {
    say(world, `${CROPS[bed.crop].name} sudah basah — tunggu besok, jangan buang air.`);
    return false;
  }
  const cost = world.bigCan ? WATER_COST_BIG : WATER_COST;
  if (world.tank < cost) {
    say(world, `Tangki kosong (${world.tank}/${TANK_MAX}) — tekan W / klik sumur untuk isi ulang (Rp${REFILL_COST})!`);
    return false;
  }
  world.tank -= cost;
  bed.water = WATER_MAX;
  world.watering = true;
  const rect = bedRect(col, row);
  spawnDroplets(world, rect);
  say(world, `Menyiram ${CROPS[bed.crop].name} — air penuh, siap tumbuh besok. Tangki ${world.tank}/${TANK_MAX}.`);
  return true;
}

/** Refill the tank at the well. Costs coins; false when broke or full. */
export function refillTank(world) {
  if (world.tank >= TANK_MAX) {
    say(world, `Tangki sudah penuh (${TANK_MAX}/${TANK_MAX}) — siram dulu!`);
    return false;
  }
  if (world.coins < REFILL_COST) {
    say(world, `Koin kurang — isi tangki butuh Rp${REFILL_COST}.`);
    return false;
  }
  world.coins -= REFILL_COST;
  world.tank = TANK_MAX;
  say(world, `Tangki penuh lagi (${TANK_MAX}/${TANK_MAX}) — Rp${REFILL_COST}. Siram!`);
  return true;
}

/** Buy the big watering can (once): each watering sips the tank. */
export function buyBigCan(world) {
  if (world.bigCan) {
    say(world, 'Penyiram besar sudah dibeli — tetesannya besar, tangki hemat!');
    return false;
  }
  if (world.coins < BIG_CAN_COST) {
    say(world, `Koin kurang — penyiram besar butuh Rp${BIG_CAN_COST}.`);
    return false;
  }
  world.coins -= BIG_CAN_COST;
  world.bigCan = true;
  say(world, `Penyiram besar dibeli (Rp${BIG_CAN_COST}) — siram cuma ${WATER_COST_BIG} air, tetesan besar!`);
  return true;
}

/** Buy fertilizer: tonight every watered bed grows two stages instead
 *  of one. One night per purchase. */
export function buyFertilizer(world) {
  if (world.coins < FERTILIZER_COST) {
    say(world, `Koin kurang — pupuk butuh Rp${FERTILIZER_COST}.`);
    return false;
  }
  world.coins -= FERTILIZER_COST;
  world.fertArmed = true;
  say(world, `Pupuk dibeli (Rp${FERTILIZER_COST}) — malam ini semua yang disiram tumbuh 2 tahap!`);
  return true;
}

/** Harvest a ready crop into the basket. Returns the crop or null. */
export function harvest(world, bed) {
  if (bed.crop === null || bed.stage < 4) return null;
  const crop = bed.crop;
  world.basket[crop] += 1;
  if (crop === DAILY_TARGET.crop) {
    world.targetToday += 1;
    if (world.targetToday >= DAILY_TARGET.count && !world.targetDone) {
      world.targetDone = true;
      world.coins += DAILY_TARGET.bonus;
      say(world, `TARGET TERCAPAI! Panen ${DAILY_TARGET.count} wortel — bonus +${DAILY_TARGET.bonus} koin!`);
      bed.crop = null; bed.stage = 0; bed.water = 0;
      return crop;
    }
  }
  say(world, `Panen +1 ${CROPS[crop].name} — keranjang: ${world.basket[crop]}. Jual dengan J!`);
  bed.crop = null;
  bed.stage = 0;
  bed.water = 0;
  return crop;
}

export function pullWeed(world, bed) {
  if (!bed.weed) return false;
  bed.weed = false;
  say(world, 'Gulma dicabut — bedengan bersih lagi.');
  return true;
}

export function removePest(world, bed) {
  if (!bed.pest) return false;
  bed.pest = false;
  say(world, `Siput diusir dari ${bed.crop ? CROPS[bed.crop].name : 'bedengan'} — tanaman aman.`);
  return true;
}

/** Buy 5 seeds of a crop. False when coins run short. */
export function buySeeds(world, crop, n = 5) {
  const cost = CROPS[crop].price * n;
  if (world.coins < cost) {
    say(world, `Koin kurang — 5 benih ${CROPS[crop].name} butuh Rp${cost}.`);
    return false;
  }
  world.coins -= cost;
  world.seeds[crop] += n;
  say(world, `Beli 5 benih ${CROPS[crop].name} (Rp${cost}) — stok ${world.seeds[crop]}.`);
  return true;
}

/** Sell the whole basket at today's market prices. Returns coins earned. */
export function sellBasket(world) {
  let earned = 0;
  for (const crop of CROP_ORDER) {
    earned += world.basket[crop] * world.prices[crop];
    world.basket[crop] = 0;
  }
  if (earned === 0) {
    say(world, 'Keranjang kosong — panen dulu, baru jual!');
    return 0;
  }
  world.coins += earned;
  if (world.coins >= WIN_COINS && !world.won) {
    world.won = true;
    say(world, `PANEN RAYA! Koin ${world.coins} — kebunmu makmur, Paduka!`);
  } else {
    say(world, `Panen terjual +${earned} koin (harga pasar hari ini) — saldo ${world.coins}.`);
  }
  return earned;
}

/** Final score at the Harvest Festival: coins + basket at market prices
 *  + 20 per ready bed + 5 per planted bed. */
export function festivalScore(world) {
  let score = world.coins;
  for (const crop of CROP_ORDER) score += world.basket[crop] * world.prices[crop];
  score += readyCount(world) * 20;
  score += plantedCount(world) * 5;
  return score;
}

/** One click on a bed does the obvious thing, in priority order. */
export function clickBed(world, col, row) {
  const bed = bedAt(world, col, row);
  if (bed.weed) return pullWeed(world, bed);
  if (bed.pest) return removePest(world, bed);
  if (bed.crop !== null && bed.stage >= 4) return harvest(world, bed) !== null;
  if (bed.crop !== null) return water(world, bed, col, row);
  return plant(world, bed);
}

/** End the day: crops grow when watered, water dries, weeds and pests
 *  move in, the market turns over — and on day 40 the festival begins. */
export function nextDay(world) {
  const next = mulberry32(world.seed * 7919 + world.day * 131);
  const boost = world.fertArmed ? 2 : 1;
  for (let i = 0; i < BED_COUNT; i += 1) {
    const bed = world.beds[i];
    if (bed.crop !== null) {
      const grows = bed.water >= WATER_GROW && !bed.pest;
      if (grows) {
        // Off-season crops grow only half the nights.
        const bonus = inSeason(bed.crop, world.day) ? boost : next() < 0.5 ? boost : 0;
        bed.stage = Math.min(4, bed.stage + bonus);
      }
      bed.water = Math.max(0, bed.water - WATER_DECAY);
    }
    if (bed.crop === null && !bed.weed && next() < WEED_CHANCE) bed.weed = true;
    if (bed.crop !== null && !bed.pest && bed.stage < 4 && next() < PEST_CHANCE) bed.pest = true;
  }
  world.fertArmed = false;
  world.day += 1;
  world.targetToday = 0;
  world.targetDone = false;
  world.timeOfDay = 0.18;
  const market = marketPrices(world.seed, world.day);
  world.prices = market.prices;
  world.mults = market.mults;
  const season = SEASONS[seasonOf(world.day)];
  if (world.day >= FESTIVAL_DAY && !world.festival) {
    world.festival = true;
    world.festivalScore = festivalScore(world);
    say(world, `PANEN RAYA! Harvest Festival Hari ${FESTIVAL_DAY} — skor akhir ${world.festivalScore}!`);
  } else {
    say(world, `Hari ${world.day} — Musim ${season.name}. ${season.note}! Pasar baru: ${marketText(world)}`);
  }
}

/** Per-frame housekeeping: message fade, droplet fall, day drift. */
export function step(world, dt) {
  if (world.messageT > 0) world.messageT = Math.max(0, world.messageT - dt / 6);
  for (const d of world.droplets) {
    d.y += d.vy * dt;
    d.life -= dt * 1.6;
  }
  world.droplets = world.droplets.filter((d) => d.life > 0);
  if (!world.watering) world.timeOfDay = Math.min(0.92, world.timeOfDay + dt / 240);
}

export function readyCount(world) {
  return world.beds.filter((b) => b.crop !== null && b.stage >= 4).length;
}
export function plantedCount(world) {
  return world.beds.filter((b) => b.crop !== null).length;
}
export function basketTotal(world) {
  return CROP_ORDER.reduce((s, c) => s + world.basket[c], 0);
}
export function targetText(world) {
  return `Target: Panen ${DAILY_TARGET.count} wortel — ${world.targetToday}/${DAILY_TARGET.count}`;
}
export function marketText(world) {
  return CROP_ORDER.map((c) => `${CROPS[c].name} ${world.prices[c]}${world.mults[c] >= MARKET_BEST_MARK ? '*' : ''}`).join(' · ');
}
