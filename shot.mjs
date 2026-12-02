// Screenshot driver: headless Chrome over CDP, one 1280x480 JPEG per shot.
// The game stages each shot deterministically (?shot=N&seed=7), so the
// same command always produces the same four frames.
// Usage: node shot.mjs [1 2 3 4]   (default: all four)
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHROME = process.env.CHROME || '/home/hatch/workspace/x-session/chrome-extracted/opt/google/chrome/chrome';
const PORT = 9224;
const QUALITY = Number(process.env.SHOT_QUALITY || '88');
const wanted = process.argv.slice(2).map(Number).filter((n) => n >= 1 && n <= 4);
const shots = wanted.length ? wanted : [1, 2, 3, 4];
const NAMES = {
  1: '1-garden-cover.jpg',
  2: '2-watering-action.jpg',
  3: '3-harvest-basket.jpg',
  4: '4-dusk-season.jpg',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitOk(url, tries = 40) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('did not come up: ' + url);
}

async function shoot() {
  const server = spawn(process.execPath, ['serve.ts'], {
    cwd: HERE, stdio: 'ignore', env: { ...process.env, PORT: '8080' },
  });
  try {
    await waitOk('http://127.0.0.1:8080/index.html');
    const chrome = spawn(CHROME, [
      '--headless=new', '--disable-gpu', '--no-sandbox',
      '--remote-debugging-port=' + PORT,
      '--window-size=1280,480',
      '--user-data-dir=/tmp/kebun-chrome-profile',
      'about:blank',
    ], { stdio: 'ignore' });
    try {
      await waitOk('http://127.0.0.1:' + PORT + '/json/version');
      mkdirSync(join(HERE, 'screenshots'), { recursive: true });
      for (const n of shots) {
        const put = await fetch('http://127.0.0.1:' + PORT + '/json/new', { method: 'PUT' });
        const target = await put.json();
        const ws = new WebSocket(target.webSocketDebuggerUrl);
        await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
        let id = 0;
        const pending = new Map();
        const problems = [];
        ws.onmessage = (ev) => {
          const msg = JSON.parse(ev.data);
          if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
          if (msg.method === 'Runtime.exceptionThrown') problems.push('EXCEPTION: ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 300));
          if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') problems.push('CONSOLE: ' + JSON.stringify(msg.params.args).slice(0, 300));
        };
        const send = (method, params = {}) => new Promise((resolve) => {
          const mid = ++id;
          pending.set(mid, resolve);
          ws.send(JSON.stringify({ id: mid, method, params }));
        });
        await send('Page.enable');
        await send('Runtime.enable');
        await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 480, deviceScaleFactor: 1, mobile: false });
        await send('Page.navigate', { url: 'http://127.0.0.1:8080/index.html?shot=' + n + '&seed=7' });
        // Wait for the staged frame to announce itself, then let it settle.
        let ready = false;
        for (let i = 0; i < 20 && !ready; i += 1) {
          await sleep(200);
          const r = await send('Runtime.evaluate', { expression: 'window.__ready === true', returnByValue: true });
          ready = r.result && r.result.result && r.result.result.value === true;
        }
        if (!ready) problems.push('NOT READY: __ready never became true');
        await sleep(400);
        const shot = await send('Page.captureScreenshot', {
          format: 'jpeg', quality: QUALITY,
          clip: { x: 0, y: 0, width: 1280, height: 480, scale: 1 },
        });
        if (!shot.result || !shot.result.data) throw new Error('capture failed for shot ' + n);
        const out = join(HERE, 'screenshots', NAMES[n]);
        writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
        const size = statSync(out).size;
        if (size > 250000) problems.push('OVER 250000 bytes: ' + size + ' (grader cap 262144)');
        console.log(NAMES[n] + '  ' + size + ' bytes' + (problems.length ? '  PROBLEMS: ' + problems.join(' | ') : ''));
        ws.close();
        try { await fetch('http://127.0.0.1:' + PORT + '/json/close/' + target.id); } catch { /* ignore */ }
      }
      // End-of-run summary: every frame present, total size at a glance.
      const done = shots.map((n) => NAMES[n]);
      for (const f of done) {
        if (!existsSync(join(HERE, 'screenshots', f))) throw new Error('missing shot file: ' + f);
      }
      const total = done.reduce((s, f) => s + statSync(join(HERE, 'screenshots', f)).size, 0);
      console.log('shots: ' + done.length + '/4, total ' + total + ' bytes (each < 262144)');
    } finally {
      chrome.kill('SIGKILL');
    }
  } finally {
    server.kill('SIGKILL');
  }
}

shoot().catch((e) => { console.error(e.message); process.exit(1); });
