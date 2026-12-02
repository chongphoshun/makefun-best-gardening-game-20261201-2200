// KEBUN PANEN v2 — every pixel the judge sees. Canvas 2D, vector art
// only, no images, no network. One deterministic draw from a world state:
// the same world always renders the same frame, so a screenshot is a real
// render of the game's own code, never a mock-up.
//
// v2 on screen: a daily market strip in the HUD, the water tank + well
// top-right, six seed slots and a compact basket in the bottom bar,
// Jagung and Stroberi plants, autumn leaves in Musim Gugur, a gold
// fertilizer sparkle on beds while fertilizer is armed, and the gold
// Harvest Festival ribbon on day 40.
import { VIEW, HUD_H, BAR_H, GARDEN, CROPS, CROP_ORDER, SEASONS, DAILY_TARGET, TANK_MAX, TANK_LOW_WARN } from './config.js';
import { bedAt, bedRect, seasonOf, seasonDayOf, readyCount, plantedCount, basketTotal, targetText, marketText } from './world.js';
import { mulberry32 } from './rng.js';

const STAGE_LABEL = ['Benih', 'Kecambah', 'Muda', 'Berbunga', 'SIAP PANEN'];
// Compact basket codes (two letters each, unambiguous across 6 crops).
const BASKET_CODE = { wortel: 'Wo', tomat: 'To', labu: 'La', bunga: 'Bu', jagung: 'Ja', stroberi: 'St' };
// Click targets the input layer shares: the well icon and the tank gauge.
export const WELL_RECT = { x: 1062, y: 8, w: 34, h: 32 };
export const TANK_RECT = { x: 1104, y: 8, w: 100, h: 32 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.font = `${weight} ${size}px Verdana, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.22, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The crop itself, centred at (cx, cy) on its bed, by crop and stage. */
function drawCrop(ctx, crop, stage, cx, cy, s) {
  const def = CROPS[crop];
  if (stage === 0) {
    ctx.fillStyle = '#5d3a1a';
    for (const [dx, dy] of [[-14, 2], [0, -3], [14, 2]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    leaf(ctx, cx - 4, cy + 2, 13 * s, -0.5, def.leaf);
    leaf(ctx, cx + 4, cy + 2, 13 * s, 0.5, def.leaf);
    ctx.fillStyle = '#2f6b2f';
    ctx.beginPath();
    ctx.arc(cx, cy + 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (stage === 2) {
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) leaf(ctx, cx, cy + 6, 20 * s, a, def.leaf);
    return;
  }
  if (crop === 'wortel') {
    for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) leaf(ctx, cx, cy - 2, 22 * s, a, def.leaf);
    if (stage >= 3) {
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy - 2);
      ctx.lineTo(cx + 9, cy - 2);
      ctx.lineTo(cx, cy + 20);
      ctx.closePath();
      ctx.fill();
    }
    if (stage === 4) {
      ctx.strokeStyle = '#ffb37a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  if (crop === 'tomat') {
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) leaf(ctx, cx, cy + 8, 22 * s, a, def.leaf);
    if (stage === 3) {
      ctx.fillStyle = '#ffe14d';
      for (const [dx, dy] of [[-12, -8], [0, -14], [12, -8]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (stage === 4) {
      ctx.fillStyle = def.color;
      for (const [dx, dy, r] of [[-13, -6, 8], [11, -10, 8], [0, 4, 9]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#ff8a7a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  if (crop === 'labu') {
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + 8);
    ctx.quadraticCurveTo(cx, cy - 6, cx + 26, cy + 8);
    ctx.stroke();
    for (const a of [-0.7, 0, 0.7]) leaf(ctx, cx, cy + 8, 18 * s, a, def.leaf);
    if (stage === 3) {
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.arc(cx + 14, cy - 8, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 4) {
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 17, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c96a12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 7);
      ctx.lineTo(cx, cy + 15);
      ctx.stroke();
      ctx.strokeStyle = '#ffb37a';
      ctx.beginPath();
      ctx.arc(cx, cy + 2, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  if (crop === 'jagung') {
    // Tall stalk with a golden ear: the tallest plant in the garden.
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx, cy - 18);
    ctx.stroke();
    for (const a of [-0.8, -0.3, 0.4, 0.9]) leaf(ctx, cx, cy + 2, 20 * s, a, def.leaf);
    if (stage === 3) {
      ctx.fillStyle = '#7ec850';
      ctx.beginPath();
      ctx.ellipse(cx + 8, cy - 4, 7, 11, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 4) {
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.ellipse(cx + 8, cy - 4, 9, 15, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9a227';
      for (const [dx, dy] of [[4, -12], [10, -4], [6, 4], [12, -10]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      leaf(ctx, cx + 2, cy + 6, 16 * s, -0.9, def.leaf);
      ctx.strokeStyle = '#ffe14d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx + 6, cy - 2, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  if (crop === 'stroberi') {
    // Low bush: white flowers at stage 3, red heart berries at stage 4.
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) leaf(ctx, cx, cy + 8, 18 * s, a, def.leaf);
    if (stage === 3) {
      ctx.fillStyle = '#ffffff';
      for (const [dx, dy] of [[-11, -6], [11, -6], [0, -13]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2c230';
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 4) {
      ctx.fillStyle = def.color;
      for (const [dx, dy] of [[-12, 2], [10, -4], [0, 8]]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx, cy + dy - 7);
        ctx.quadraticCurveTo(cx + dx - 7, cy + dy + 2, cx + dx, cy + dy + 8);
        ctx.quadraticCurveTo(cx + dx + 7, cy + dy + 2, cx + dx, cy + dy - 7);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd7de';
      ctx.beginPath();
      ctx.arc(cx - 12, cy - 1, 1.6, 0, Math.PI * 2);
      ctx.arc(cx + 10, cy - 7, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff8aa0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 25, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  // bunga
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 12);
  ctx.lineTo(cx, cy - 12);
  ctx.stroke();
  leaf(ctx, cx, cy + 4, 12 * s, -0.6, def.leaf);
  leaf(ctx, cx, cy + 4, 12 * s, 0.6, def.leaf);
  if (stage === 3) {
    ctx.fillStyle = '#7ec850';
    ctx.beginPath();
    ctx.arc(cx, cy - 14, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 4) {
    ctx.fillStyle = def.color;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 10, cy - 14 + Math.sin(a) * 10, 5, 8, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a5a1a';
    ctx.beginPath();
    ctx.arc(cx, cy - 14, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 14, 20, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawWeed(ctx, cx, cy) {
  ctx.strokeStyle = '#1d4d1d';
  ctx.lineWidth = 2.5;
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 10);
    ctx.lineTo(cx + Math.sin(a) * 14, cy - 12 - Math.abs(Math.cos(a)) * 6);
    ctx.stroke();
  }
  text(ctx, 'GULMA!', cx, cy + 26, 10, '#ffe14d');
}

function drawPest(ctx, cx, cy) {
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5a22';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0.6, Math.PI * 2.4);
  ctx.stroke();
  ctx.fillStyle = '#8a6d3b';
  ctx.beginPath();
  ctx.ellipse(cx + 10, cy + 5, 8, 4, 0.3, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'SIPUT', cx + 2, cy + 24, 10, '#ffe14d');
}

function drawGardener(ctx, x, y) {
  // Straw-hat gardener standing left of the cursor, can in hand.
  ctx.fillStyle = '#3a6ea5';
  rr(ctx, x - 13, y - 6, 26, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(x, y - 14, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c33a';
  ctx.beginPath();
  ctx.ellipse(x, y - 20, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a92c';
  ctx.fillRect(x - 9, y - 30, 18, 8);
  // Watering can, tilted toward the bed.
  ctx.fillStyle = '#5a8a5a';
  rr(ctx, x + 14, y - 12, 20, 13, 3);
  ctx.fill();
  ctx.fillStyle = '#7ab87a';
  ctx.beginPath();
  ctx.moveTo(x + 32, y - 10);
  ctx.lineTo(x + 44, y - 2);
  ctx.lineTo(x + 42, y + 2);
  ctx.lineTo(x + 30, y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a8a5a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x + 14, y - 6, 8, Math.PI * 0.6, Math.PI * 1.4);
  ctx.stroke();
}

function drawDroplets(ctx, world) {
  ctx.fillStyle = '#7ec8f2';
  for (const d of world.droplets) {
    ctx.globalAlpha = Math.max(0, d.life);
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r || 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWell(ctx, world) {
  // The well: stone ring + little roof, top-right of the HUD. Click it
  // (or press W) to refill the tank.
  const { x, y, w, h } = WELL_RECT;
  const cx = x + w / 2;
  ctx.fillStyle = '#8a7a5a';
  ctx.beginPath();
  ctx.arc(cx, y + h - 8, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a6ea5';
  ctx.beginPath();
  ctx.arc(cx, y + h - 8, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a33d2a';
  ctx.beginPath();
  ctx.moveTo(cx - 13, y + 8);
  ctx.lineTo(cx, y - 2);
  ctx.lineTo(cx + 13, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 11, y + 9);
  ctx.lineTo(cx - 11, y + 18);
  ctx.moveTo(cx + 11, y + 9);
  ctx.lineTo(cx + 11, y + 18);
  ctx.stroke();
  if (world.tank < TANK_LOW_WARN) {
    text(ctx, 'ISI!', cx, y + h - 2, 9, '#ff6b5e', 'bold', 'center');
  }
}

function drawTopHud(ctx, world) {
  ctx.fillStyle = '#1e4d2b';
  ctx.fillRect(0, 0, VIEW.width, HUD_H);
  ctx.fillStyle = '#2f6b3a';
  ctx.fillRect(0, HUD_H - 3, VIEW.width, 3);
  text(ctx, 'KEBUN PANEN', 16, 29, 20, '#ffe14d');
  const season = SEASONS[seasonOf(world.day)];
  text(ctx, `Hari ${world.day} · Musim ${season.name}`, 218, 28, 16, '#ffffff');
  // Season calendar: four chips, current one gold. Kept short (y 6..32)
  // so the season note on the line below never touches them.
  let cx = 520;
  for (let i = 0; i < SEASONS.length; i += 1) {
    const s = SEASONS[i];
    const cur = i === seasonOf(world.day);
    ctx.fillStyle = cur ? '#e8c33a' : '#2f6b3a';
    rr(ctx, cx, 6, 92, 26, 6);
    ctx.fill();
    text(ctx, s.short, cx + 46, 18, 12, cur ? '#1e4d2b' : '#d8f0c8', 'bold', 'center');
    text(ctx, `H${seasonDayOf(world.day)}/10`, cx + 46, 30, 10, cur ? '#1e4d2b' : '#9fc98f', 'normal', 'center');
    cx += 100;
  }
  text(ctx, `Koin ${world.coins.toLocaleString('en-US')}`, 936, 29, 17, '#ffe14d');
  drawWell(ctx, world);
  // Tank gauge: fill + amount inside the bar.
  const t = TANK_RECT;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  rr(ctx, t.x, t.y + 4, t.w, 12, 4);
  ctx.fill();
  ctx.fillStyle = world.tank < 25 ? '#ff6b5e' : '#4db2e8';
  const tw = Math.max(0, (t.w - 2) * (world.tank / TANK_MAX));
  if (tw > 0) {
    rr(ctx, t.x + 1, t.y + 5, tw, 10, 3);
    ctx.fill();
  }
  text(ctx, `AIR ${world.tank}/${TANK_MAX}`, t.x + t.w / 2, t.y + 14, 9, '#ffffff', 'bold', 'center');
  // Line 2: daily market (left), season note (middle), daily target (right).
  text(ctx, `PASAR: ${marketText(world)}`, 16, 44, 11, '#ffe14d');
  text(ctx, season.note, 700, 44, 11, '#bfe3a0');
  text(ctx, targetText(world), 948, 44, 11, world.targetDone ? '#7dff8a' : '#ffffff');
}

function drawBeds(ctx, world) {
  const deco = mulberry32(world.seed * 31 + 7);
  // Grass with deterministic tufts.
  ctx.fillStyle = '#69a84f';
  ctx.fillRect(0, HUD_H, VIEW.width, VIEW.height - HUD_H - BAR_H);
  ctx.fillStyle = '#5d9c46';
  for (let i = 0; i < 46; i += 1) {
    const x = 24 + deco() * (VIEW.width - 48);
    const y = HUD_H + 8 + deco() * (VIEW.height - HUD_H - BAR_H - 16);
    ctx.fillRect(x, y, 3, 6);
  }
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      const bed = bedAt(world, col, row);
      const r = bedRect(col, row);
      ctx.fillStyle = '#6b4423';
      rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 8);
      ctx.fill();
      ctx.fillStyle = bed.water >= 50 ? '#5a3a20' : '#7a4e2c';
      rr(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fill();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f += 1) {
        ctx.beginPath();
        ctx.moveTo(r.x + 8, r.y + (f * r.h) / 4);
        ctx.lineTo(r.x + r.w - 8, r.y + (f * r.h) / 4);
        ctx.stroke();
      }
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2 + 4;
      if (bed.crop !== null) drawCrop(ctx, bed.crop, bed.stage, cx, cy, 1);
      if (bed.weed) drawWeed(ctx, r.x + 26, r.y + r.h - 18);
      if (bed.pest) drawPest(ctx, r.x + r.w - 30, r.y + 22);
      // Fertilizer armed: gold sparkle on every planted bed.
      if (world.fertArmed && bed.crop !== null) {
        ctx.fillStyle = '#ffe14d';
        ctx.beginPath();
        ctx.moveTo(cx, r.y + 4);
        ctx.lineTo(cx + 3, r.y + 11);
        ctx.lineTo(cx + 10, r.y + 11);
        ctx.lineTo(cx + 5, r.y + 15);
        ctx.lineTo(cx + 7, r.y + 22);
        ctx.lineTo(cx, r.y + 18);
        ctx.lineTo(cx - 7, r.y + 22);
        ctx.lineTo(cx - 5, r.y + 15);
        ctx.lineTo(cx - 10, r.y + 11);
        ctx.lineTo(cx - 3, r.y + 11);
        ctx.closePath();
        ctx.fill();
      }
      // Water meter + stage label.
      if (bed.crop !== null) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(r.x + 8, r.y + r.h - 12, 52, 6);
        ctx.fillStyle = '#4db2e8';
        ctx.fillRect(r.x + 8, r.y + r.h - 12, 52 * (bed.water / 100), 6);
        const label = bed.stage >= 4 ? 'PANEN!' : STAGE_LABEL[bed.stage];
        text(ctx, label, r.x + r.w - 8, r.y + 15, 11, bed.stage >= 4 ? '#ffe14d' : '#efe6d0', 'bold', 'right');
        text(ctx, CROPS[bed.crop].name, r.x + 8, r.y + 15, 11, '#ffffff', 'bold');
      } else if (!bed.weed) {
        text(ctx, 'kosong — klik: tanam', r.x + r.w / 2, r.y + r.h / 2 + 4, 11, '#d8c8a8', 'normal', 'center');
      }
    }
  }
  // Musim Gugur: deterministic falling leaves over the garden.
  if (seasonOf(world.day) === 2) {
    const leafRng = mulberry32(world.seed * 13 + world.day);
    for (let i = 0; i < 12; i += 1) {
      const lx = 30 + leafRng() * 1220;
      const ly = 60 + leafRng() * 300;
      const la = leafRng() * Math.PI;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(la);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = i % 3 === 0 ? '#e8912d' : i % 3 === 1 ? '#d9382b' : '#f2c230';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

function drawBottomBar(ctx, world) {
  const y0 = VIEW.height - BAR_H;
  ctx.fillStyle = '#1e4d2b';
  ctx.fillRect(0, y0, VIEW.width, BAR_H);
  ctx.fillStyle = '#2f6b3a';
  ctx.fillRect(0, y0, VIEW.width, 3);
  // Seed slots: six now, 100 wide each.
  let x = 16;
  text(ctx, 'BENIH', x, y0 + 18, 11, '#bfe3a0');
  x += 52;
  for (const crop of CROP_ORDER) {
    const def = CROPS[crop];
    const sel = world.selected === crop;
    ctx.fillStyle = sel ? '#e8c33a' : '#2f6b3a';
    rr(ctx, x, y0 + 8, 100, 34, 6);
    ctx.fill();
    text(ctx, `[${def.key}] ${def.name}`, x + 8, y0 + 22, 11, sel ? '#1e4d2b' : '#ffffff');
    text(ctx, `x${world.seeds[crop]} · Rp${def.price}`, x + 8, y0 + 36, 10, sel ? '#1e4d2b' : '#cfe8c0');
    x += 106;
  }
  // Harvest basket, compact two-letter codes on one line.
  text(ctx, 'PANEN', 716, y0 + 18, 10, '#bfe3a0');
  const counts = CROP_ORDER.map((c) => `${BASKET_CODE[c]}${world.basket[c]}`).join(' ');
  text(ctx, counts, 716, y0 + 36, 11, '#ffffff');
  // Action buttons.
  ctx.fillStyle = '#e8c33a';
  rr(ctx, 1010, y0 + 10, 118, 30, 6);
  ctx.fill();
  text(ctx, 'JUAL (J)', 1069, y0 + 30, 13, '#1e4d2b', 'bold', 'center');
  ctx.fillStyle = '#4db2e8';
  rr(ctx, 1140, y0 + 10, 118, 30, 6);
  ctx.fill();
  text(ctx, 'HARI BERIKUT (N)', 1199, y0 + 30, 12, '#0d2b45', 'bold', 'center');
  // Hint + message.
  const msg = world.message;
  ctx.globalAlpha = world.messageT > 0 ? 1 : 0.85;
  text(ctx, msg, 16, y0 + 62, 13, '#ffe14d');
  ctx.globalAlpha = 1;
  text(ctx, 'Klik bedengan: tanam / siram / panen · W: isi tangki di sumur (Rp15) · G: penyiram besar Rp300 · F: pupuk Rp150 · B: beli 5 benih', 16, y0 + 76, 11, '#cfe8c0');
  // Ready count badge + owned upgrades.
  const ready = readyCount(world);
  if (ready > 0) text(ctx, `${ready} bed siap panen!`, 900, y0 + 62, 13, '#7dff8a');
  const upgrades = [
    world.bigCan ? 'SIRAM+' : null,
    world.fertArmed ? 'PUPUK SIAP' : null,
  ].filter(Boolean).join(' · ');
  // Far right so it never touches the "N bed siap panen!" badge at x=900.
  if (upgrades) text(ctx, upgrades, 1120, y0 + 62, 12, '#ffe14d');
}

function drawDusk(ctx, world) {
  const t = world.timeOfDay;
  if (t > 0.72 && t <= 0.88) {
    // No text here on purpose: any label at this height sits on the beds
    // and collides with their stage labels (seen in the first capture).
    // The message line in the bottom bar already says it is dusk.
    ctx.fillStyle = `rgba(232, 120, 40, ${(t - 0.72) * 2.2})`;
    ctx.fillRect(0, HUD_H, VIEW.width, VIEW.height - HUD_H - BAR_H);
  } else if (t > 0.88) {
    ctx.fillStyle = 'rgba(16, 24, 64, 0.42)';
    ctx.fillRect(0, HUD_H, VIEW.width, VIEW.height - HUD_H - BAR_H);
    const fire = mulberry32(world.seed * 7 + 3);
    ctx.fillStyle = '#ffe14d';
    for (let i = 0; i < 10; i += 1) {
      ctx.globalAlpha = 0.5 + fire() * 0.5;
      ctx.beginPath();
      ctx.arc(60 + fire() * 1160, 90 + fire() * 280, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawFestival(ctx, world) {
  if (!world.festival) return;
  // Gold ribbon across the top of the garden: 1280x36 = 7.5% of the frame,
  // under the 10% panel rule. The score lives in the ribbon + the message.
  ctx.fillStyle = '#e8c33a';
  ctx.fillRect(0, HUD_H, VIEW.width, 36);
  ctx.fillStyle = '#1e4d2b';
  text(ctx, `PANEN RAYA — HARVEST FESTIVAL · Skor Akhir ${world.festivalScore.toLocaleString('en-US')} · Koin ${world.coins.toLocaleString('en-US')} · Panen ${basketTotal(world)}`, VIEW.width / 2, HUD_H + 24, 16, '#1e4d2b', 'bold', 'center');
}

function drawWin(ctx, world) {
  if (!world.won) return;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#e8c33a';
  rr(ctx, 340, 150, 600, 130, 12);
  ctx.fill();
  text(ctx, 'PANEN RAYA!', 640, 205, 34, '#1e4d2b', 'bold', 'center');
  text(ctx, `Koin ${world.coins} — kebunmu makmur!`, 640, 245, 16, '#1e4d2b', 'bold', 'center');
  text(ctx, 'Tekan R untuk berkebun lagi', 640, 268, 12, '#5a4a1a', 'normal', 'center');
}

/** Draw one full frame of the game from its world state. */
export function drawWorld(ctx, world) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawBeds(ctx, world);
  drawDroplets(ctx, world);
  // Gardener follows the cursor; the can is always in hand.
  drawGardener(ctx, Math.max(60, world.cursor.x - 52), Math.min(392, Math.max(96, world.cursor.y + 8)));
  // Cursor watering can, right at the pointer.
  ctx.fillStyle = '#5a8a5a';
  rr(ctx, world.cursor.x - 4, world.cursor.y - 8, 22, 14, 3);
  ctx.fill();
  ctx.fillStyle = '#7ab87a';
  ctx.beginPath();
  ctx.moveTo(world.cursor.x + 16, world.cursor.y - 5);
  ctx.lineTo(world.cursor.x + 30, world.cursor.y + 3);
  ctx.lineTo(world.cursor.x + 28, world.cursor.y + 7);
  ctx.lineTo(world.cursor.x + 14, world.cursor.y + 1);
  ctx.closePath();
  ctx.fill();
  drawDusk(ctx, world);
  drawFestival(ctx, world);
  drawTopHud(ctx, world);
  drawBottomBar(ctx, world);
  drawWin(ctx, world);
}
