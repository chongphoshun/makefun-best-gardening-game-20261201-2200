// KEBUN PANEN v2 — hand-in program (Node 22, standard library only).
//
// What it does: copies this repo's game/ and screenshots/ into the output
// directory and writes output/dossier.json with the vendored make.fun
// dossier builder. The grader runs it twice from an arbitrary working
// directory, so every path below is resolved from this file's own folder,
// never from process.cwd(). Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// v2: six crops, daily market, water tank + well, upgrades, Harvest
// Festival — the four screenshots below are the v2 frames; a missing or
// renamed one fails preflight instead of shipping a stale v1 frame.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The four v2 frames, in order: cover (6 crops + market), watering
// close-up (big can + tank), Harvest Festival finale, Musim Gugur.
const EXPECTED_SHOTS = [
  '1-garden-cover.jpg',
  '2-watering-action.jpg',
  '3-harvest-basket.jpg',
  '4-dusk-season.jpg',
];

// The caps the scorer enforces: at most four screenshots, none over
// 256 KiB; game/ under 993 entries and 48 MiB in total, no path inside it
// over 1000 bytes; dossier text under 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function human(n: number): string {
  return n.toLocaleString('en-US');
}

// My own pre-flight walk: list every cap the entry would break, so a local
// run prints all of them at once instead of the builder's first refusal.
function preflight(root: string): string[] {
  const problems: string[] = [];
  const gameDir = join(root, 'game');
  const shotsDir = join(root, 'screenshots');
  if (!existsSync(gameDir)) problems.push('dossier: game/ is missing');
  else {
    let entries = 0;
    let bytes = 0;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of readdirSync(join(gameDir, rel), { withFileTypes: true })) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) problems.push(`dossier cap: game/${path} is over ${human(GAME_PATH_MAX_BYTES)} bytes`);
        entries += 1;
        const st = statSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) bytes += st.size;
        else problems.push(`dossier: game/${path} is not a plain file`);
      }
    }
    if (entries > caps.game_max_files) problems.push(`dossier cap: game/ has ${human(entries)} entries (max ${human(caps.game_max_files)})`);
    if (bytes > caps.game_max_bytes) problems.push(`dossier cap: game/ is ${human(bytes)} bytes (max ${human(caps.game_max_bytes)})`);
    const index = join(gameDir, 'index.html');
    if (!existsSync(index)) problems.push('dossier: game/index.html is missing');
    else if (statSync(index).size > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: game/index.html is over ${human(INDEX_HTML_MAX_BYTES)} bytes`);
  }
  if (!existsSync(shotsDir)) {
    problems.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image');
    if (shots.length > DOSSIER_MAX_IMAGES) problems.push(`dossier cap: screenshots/ has ${shots.length} files (max ${DOSSIER_MAX_IMAGES})`);
    for (const name of EXPECTED_SHOTS) {
      if (!shots.includes(name)) problems.push(`dossier: screenshots/${name} is missing (v2 frame)`);
    }
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`dossier: screenshots/${name}: bad name`);
      const size = statSync(join(shotsDir, name)).size;
      if (size > DOSSIER_MAX_BYTES) problems.push(`dossier cap: screenshots/${name} is ${human(size)} bytes (max ${human(DOSSIER_MAX_BYTES)})`);
    }
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

const problems = preflight(outDir);
if (problems.length > 0) {
  console.error(`main.ts: entry breaks ${problems.length} dossier rule(s):\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
    const dossierBytes = statSync(join(outDir, 'dossier.json')).size;
    console.log(`main.ts: wrote ${join(outDir, 'dossier.json')} OK (${human(dossierBytes)} bytes, cap 1.5 MiB)`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: buildDossier refuses: ${err.message}`);
    process.exitCode = 1;
  }
}
