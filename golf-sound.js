// Sound for Stop-golf: short effects, one loop for stopped time, and the volume control.
// The files in assets/sounds/ were generated with ElevenLabs Sound Effects.
const names = ['putt', 'knock', 'cup', 'win', 'stop', 'start', 'burst', 'swish', 'frozen'];
const LOOP_START = .2, LOOP_LENGTH = 8; // frozen.mp3 repeats every 8 s and runs a little longer, so the seam is never heard.
const KEY = 'stop-golf-sound';
const clamp = value => Math.min(1, Math.max(0, value));

const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } })();
const state = { volume: Number.isFinite(saved?.volume) ? clamp(saved.volume) : .6, muted: saved?.muted === true };
const silent = () => state.muted || state.volume === 0;

let allowed = false, ctx = null, master = null, loading = null, stopped = false, loop = null;
const buffers = {}, playing = new Set(), lastPlayed = {};

// Decoding needs no permission to play, so the first putt already has its sound.
function load() {
  loading ??= Promise.allSettled(names.map(async name => {
    const response = await fetch(new URL(`assets/sounds/${name}.mp3`, import.meta.url));
    if (!response.ok) throw new Error(`${name}.mp3: ${response.status}`);
    buffers[name] = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await response.arrayBuffer());
  })).then(results => {
    results.filter(r => r.status === 'rejected').forEach(r => console.warn('Sound not loaded:', r.reason));
    ambience();
  });
}

// Browsers only allow audio after a tap, a click or a key.
function unlock() {
  allowed = true;
  if (silent()) return;
  load();
  if (!ctx) {
    ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = state.volume ** 2; master.connect(ctx.destination);
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume();
  ambience();
}

export function play(name, { volume = 1, rate = 1, delay = 0, gap = .05 } = {}) {
  const buffer = buffers[name];
  if (silent() || !ctx || !buffer) return;
  const at = ctx.currentTime + delay;
  if (at - (lastPlayed[name] ?? -1) < gap) return;
  lastPlayed[name] = at;
  const source = ctx.createBufferSource(), gain = ctx.createGain(), sound = { source, gain };
  source.buffer = buffer; source.playbackRate.value = rate; gain.gain.value = volume;
  source.connect(gain).connect(master); source.start(at);
  playing.add(sound); source.onended = () => playing.delete(sound);
}

// Whatever is still ringing when time stops winds down with it.
function windDown() {
  const now = ctx.currentTime;
  for (const { source, gain } of playing) {
    source.playbackRate.setValueAtTime(source.playbackRate.value, now); source.playbackRate.linearRampToValueAtTime(.08, now + .4);
    gain.gain.setValueAtTime(gain.gain.value, now); gain.gain.linearRampToValueAtTime(0, now + .45); source.stop(now + .5);
  }
  playing.clear();
}

function ambience() {
  const wanted = stopped && !silent() && ctx && buffers.frozen;
  if (wanted && !loop) {
    const source = ctx.createBufferSource(), gain = ctx.createGain(), now = ctx.currentTime;
    Object.assign(source, { buffer: buffers.frozen, loop: true, loopStart: LOOP_START, loopEnd: LOOP_START + LOOP_LENGTH });
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(1.2, now + 1.4);
    source.connect(gain).connect(master); source.start(now, LOOP_START); loop = { source, gain };
  } else if (!wanted && loop) {
    const { source, gain } = loop, now = ctx.currentTime; loop = null;
    gain.gain.cancelScheduledValues(now); gain.gain.setTargetAtTime(0, now, .09); source.stop(now + .6);
  }
}

export function stopTime(next) {
  stopped = next;
  if (ctx && next) windDown();
  play(next ? 'stop' : 'start', { volume: .6 });
  ambience();
}

/* Control --------------------------------------------------------------- */

const box = document.createElement('div');
box.className = 'sound';
box.innerHTML = `<button type="button" aria-keyshortcuts="M"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="currentColor" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="wave" d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path class="wave loud" d="M18.2 6.6a7.7 7.7 0 0 1 0 10.8"/><path class="cross" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button><input type="range" min="0" max="100" step="5" aria-label="Volume">`;
const button = box.querySelector('button'), slider = box.querySelector('input');

function show() {
  const level = silent() ? 0 : Math.round(state.volume * 100);
  box.dataset.level = level === 0 ? 'off' : level < 50 ? 'low' : 'high';
  button.setAttribute('aria-label', silent() ? 'Unmute sound' : 'Mute sound'); button.title = `${silent() ? 'Unmute' : 'Mute'} (M)`;
  slider.value = level; slider.style.setProperty('--level', `${level}%`); slider.setAttribute('aria-valuetext', `${level}%`);
}
function apply() {
  show();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: the choice lasts for this visit */ }
  if (ctx) master.gain.setTargetAtTime(silent() ? 0 : state.volume ** 2, ctx.currentTime, .03);
  if (allowed) unlock(); else if (!silent()) load();
  ambience();
}
function toggle() {
  const mute = !silent();
  state.muted = mute; if (!mute && state.volume === 0) state.volume = .6;
  apply(); play('knock', { volume: .5 });
}
button.addEventListener('click', event => {
  // Touch has no hover: the first tap opens the slider, the next one mutes.
  if (event.pointerType === 'touch' && !box.classList.contains('expanded')) box.classList.add('expanded'); else toggle();
  // After a mouse click, Space should stop time again instead of pressing this button.
  if (event.detail) button.blur();
});
slider.addEventListener('input', () => { state.volume = slider.value / 100; state.muted = false; apply(); });
slider.addEventListener('change', event => { play('knock', { volume: .7 }); if (slider.matches(':not(:focus-visible)')) event.target.blur(); });

export function mountSound(parent) {
  parent.prepend(box); ('requestIdleCallback' in window ? requestIdleCallback : setTimeout)(apply); show();
  for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, unlock, { capture: true, passive: true });
  addEventListener('pointerdown', event => { if (!box.contains(event.target)) box.classList.remove('expanded'); });
  addEventListener('keydown', event => { if (event.key.toLowerCase() === 'm' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) toggle(); });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
}
