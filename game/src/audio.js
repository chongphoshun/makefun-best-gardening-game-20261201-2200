// KEBUN PANEN — tiny WebAudio blips, no files. Everything is guarded:
// headless Chrome has no sound device and the game must never throw there.
let ctx = null;

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type = 'sine', gain = 0.08) {
  const a = ac();
  if (!a) return;
  try {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g);
    g.connect(a.destination);
    o.start();
    o.stop(a.currentTime + dur);
  } catch {
    // Sound is garnish; a silent game is still a game.
  }
}

/** Named sound effects; unknown names stay silent. */
export function sfx(name) {
  if (name === 'plant') blip(320, 0.12, 'triangle');
  else if (name === 'water') { blip(520, 0.1, 'sine'); setTimeout(() => blip(660, 0.1, 'sine'), 90); }
  else if (name === 'harvest') { blip(660, 0.09, 'triangle'); setTimeout(() => blip(880, 0.14, 'triangle'), 80); }
  else if (name === 'sell') { blip(880, 0.1, 'square', 0.05); setTimeout(() => blip(1170, 0.16, 'square', 0.05), 90); }
  else if (name === 'day') blip(440, 0.18, 'sine');
  else if (name === 'buy') blip(500, 0.08, 'triangle');
  else if (name === 'weed') blip(240, 0.1, 'sawtooth', 0.04);
  else if (name === 'pest') { blip(300, 0.08, 'square', 0.04); setTimeout(() => blip(420, 0.1, 'square', 0.04), 70); }
  else if (name === 'select') blip(700, 0.05, 'sine', 0.04);
}
