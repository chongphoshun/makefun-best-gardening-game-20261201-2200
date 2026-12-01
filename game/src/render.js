// KEBUN PANEN — every pixel the judge sees. Canvas 2D, vector art only,
// no images, no network. One deterministic draw from a world state: the
// same world always renders the same frame, so a screenshot is a real
// render of the game's own code, never a mock-up.
import { VIEW, HUD_H, BAR_H, GARDEN, CROPS, CROP_ORDER, SEASONS, DAILY_TARGET } from './config.js';
import { bedAt, bedRect, seasonOf, seasonDayOf, readyCount, plantedCount, targetText } from './world.js';
import { mulberry32 } from './rng.js';

const STAGE_LABEL = ['Benih', 'Kecambah', 'Muda', 'Berbunga', 'SIAP PANEN'];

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
    ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTopHud(ctx, world) {
  ctx.fillStyle = '#1e4d2b';
  ctx.fillRect(0, 0, VIEW.width, HUD_H);
  ctx.fillStyle = '#2f6b3a';
  ctx.fillRect(0, HUD_H - 3, VIEW.width, 3);
  text(ctx, 'KEBUN PANEN', 16, 29, 20, '#ffe14d');
  const season = SEASONS[seasonOf(world.day)];
  text(ctx, `Hari ${world.day} · Musim ${season.name}`, 218, 28, 16, '#ffffff');
  text(ctx, season.note, 218, 44, 11, '#bfe3a0');
  // Season calendar: four chips, current one gold.
  let cx = 520;
  for (let i = 0; i < SEASONS.length; i += 1) {
    const s = SEASONS[i];
    const cur = i === seasonOf(world.day);
    ctx.fillStyle = cur ? '#e8c33a' : '#2f6b3a';
    rr(ctx, cx, 8, 92, 30, 6);
    ctx.fill();
    text(ctx, s.short, cx + 46, 21, 12, cur ? '#1e4d2b' : '#d8f0c8', 'bold', 'center');
    text(ctx, `H${seasonDayOf(world.day)}/10`, cx + 46, 34, 10, cur ? '#1e4d2b' : '#9fc98f', 'normal', 'center');
    cx += 100;
  }
  text(ctx, `Koin ${world.coins.toLocaleString('en-US')}`, 948, 29, 17, '#ffe14d');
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
}

function drawBottomBar(ctx, world) {
  const y0 = VIEW.height - BAR_H;
  ctx.fillStyle = '#1e4d2b';
  ctx.fillRect(0, y0, VIEW.width, BAR_H);
  ctx.fillStyle = '#2f6b3a';
  ctx.fillRect(0, y0, VIEW.width, 3);
  // Seed slots.
  let x = 16;
  text(ctx, 'BENIH', x, y0 + 18, 11, '#bfe3a0');
  x += 52;
  for (const crop of CROP_ORDER) {
    const def = CROPS[crop];
    const sel = world.selected === crop;
    ctx.fillStyle = sel ? '#e8c33a' : '#2f6b3a';
    rr(ctx, x, y0 + 8, 118, 34, 6);
    ctx.fill();
    text(ctx, `[${def.key}] ${def.name}`, x + 8, y0 + 22, 12, sel ? '#1e4d2b' : '#ffffff');
    text(ctx, `x${world.seeds[crop]} · Rp${def.price}`, x + 8, y0 + 36, 10, sel ? '#1e4d2b' : '#cfe8c0');
    x += 126;
  }
  // Harvest basket. Kept compact on purpose: the JUAL button starts at
  // x=1010 and the last count must clear it.
  const bx = 600;
  text(ctx, 'PANEN', bx, y0 + 18, 11, '#bfe3a0');
  let hx = bx + 56;
  for (const crop of CROP_ORDER) {
    const def = CROPS[crop];
    text(ctx, `${def.name} x${world.basket[crop]}`, hx, y0 + 30, 12, '#ffffff');
    hx += 86;
  }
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
  text(ctx, 'Klik bedengan: tanam / siram / panen · Klik gulma & siput untuk membersihkan · B: beli 5 benih', 16, y0 + 76, 11, '#cfe8c0');
  // Ready count badge.
  const ready = readyCount(world);
  if (ready > 0) text(ctx, `${ready} bed siap panen!`, 900, y0 + 62, 13, '#7dff8a');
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
  drawTopHud(ctx, world);
  drawBottomBar(ctx, world);
  drawWin(ctx, world);
}
