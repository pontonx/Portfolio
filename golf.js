// The homepage: a minigolf course where time can be stopped. home.mjs renders the markup at build time.
import { play, stopTime, mountSound } from './golf-sound.js';

const $ = (selector, scope = document) => scope.querySelector(selector), $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value)), lerp = (a, b, t) => a + (b - a) * t;
const root = document.documentElement, calm = root.hasAttribute('data-calm'), coarse = matchMedia('(pointer: coarse)').matches;
const random = (a, b) => a + Math.random() * (b - a);


/* Project dialog. Without JavaScript, or in a new tab, the same links open the project's own page. */
const dialog = $('.sheet');
let origin = null, transition = null;
const dialogOpen = () => dialog.open, cover = () => $('.sheet-shot img', dialog);
function morph(from, to, update) {
  transition?.skipTransition();
  if (!document.startViewTransition || calm || !from) return update();
  from.style.viewTransitionName = 'shot';
  transition = document.startViewTransition(() => { from.style.viewTransitionName = ''; update(); const target = to(); if (target) target.style.viewTransitionName = 'shot'; });
  const clear = () => { const target = to(); if (target) target.style.viewTransitionName = ''; };
  transition.ready.catch(() => {}); transition.finished.then(clear, clear);
}
function closeProject() { const target = origin?.isConnected ? origin : null; morph(target && cover(), () => target, () => dialog.close()); }
dialog.addEventListener('cancel', event => { event.preventDefault(); closeProject(); });
dialog.addEventListener('click', event => { if (event.target === dialog || event.target.closest('.sheet-close')) closeProject(); });
document.addEventListener('click', event => {
  const opener = event.target.closest('[data-open]');
  if (!opener || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  origin = $('.shot', opener.closest('article'));
  morph(origin, cover, () => { dialog.innerHTML = $(`#sheet-${opener.dataset.open}`).innerHTML; if (!dialog.open) dialog.showModal(); dialog.scrollTop = 0; });
});

/* Time. Everything that moves reads `flow`: 1 is normal speed, 0 is frozen. */
const watch = $('.watch'), watchLabel = $('.watch-label'), hand = $('#hand');
let frozen = false, flow = 1, clock = 0, last = 0;
function setFrozen(next) {
  if (frozen === next || calm) return;
  frozen = next;
  if (frozen && rolling()) stops++;
  const r = watch.getBoundingClientRect();
  root.style.setProperty('--wx', `${r.left + 34}px`); root.style.setProperty('--wy', `${r.top + r.height / 2}px`);
  root.classList.toggle('frozen', frozen);
  watchLabel.textContent = frozen ? 'Start time' : 'Stop time';
  if (!frozen) papers.forEach(p => { p.read = false; });
  clips.forEach(update => update()); stopTime(frozen); if (!frozen && aimed) hitBall();
  coach();
}
watch.addEventListener('click', () => setFrozen(!frozen));
addEventListener('keydown', event => {
  if (dialogOpen() || calm) return;
  if (event.key === 'Escape') papers.forEach(p => { p.read = false; });
  // Space only belongs to the game where there is something to stop; elsewhere it still scrolls.
  if (event.code !== 'Space' || event.target.closest?.('button, a') || !root.classList.contains('zone')) return;
  event.preventDefault(); if (!event.repeat) setFrozen(!frozen);
});

/* Gameplay clips play only while their card is on screen, and stop with time. */
const clips = calm || navigator.connection?.saveData ? [] : $$('.shot video').map(video => {
  let seen = false;
  const update = () => {
    if (!seen || frozen || dialogOpen()) return video.pause();
    if (!video.src) { video.muted = true; video.src = video.dataset.src; }
    video.play().catch(() => {});
  };
  video.addEventListener('playing', () => video.classList.add('on'));
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; update(); }, { threshold: .4 }).observe(video);
  return update;
});
new MutationObserver(() => clips.forEach(update => update())).observe(dialog, { attributeFilter: ['open'] });

/* Opening green. The physics runs in fixed steps of game time, so the dotted preview is exactly what happens. */
const green = $('.green'), putt = $('#putt'), grip = $('.grip'), keeper = $('.keeper'), mown = $('.mown'), target = $('#target'), rail = $('.rail'), aim = $('.aim path'), strokes = $('#strokes'), again = $('#again'), availability = strokes.textContent, glyphs = $$('h1 span');
const R = 20, STEP = 1 / 240, ball = { x: 0, y: 0, vx: 0, vy: 0 };
let box, walls, hole, patrol, shots = 0, stops = 0, pull = null, aimed = false, sunk = false, turn = 0, spare = 0;
const rolling = () => !sunk && Math.hypot(ball.vx, ball.vy) > 20;
const keeperAt = time => lerp(patrol.a, patrol.b, .5 + .5 * Math.sin(time * 1.15));
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function setup() {
  const g = green.getBoundingClientRect(), bw = green.clientLeft, narrow = innerWidth < 800;
  box = { w: green.clientWidth, h: green.clientHeight };
  const rel = el => { const r = el.getBoundingClientRect(); return { l: r.left - g.left - bw, t: r.top - g.top - bw, r: r.right - g.left - bw, b: r.bottom - g.top - bw }; };
  walls = glyphs.map(el => { const r = rel(el), h = r.b - r.t; return { ...r, t: r.t + h * ('KlkG'.includes(el.textContent) ? .16 : .34), b: r.b - h * (el.textContent === 'p' ? -.02 : .14), el }; });
  const nameRight = Math.max(...walls.map(w => w.r)), nameBottom = walls[11].b, board = rel($('.board')), space = box.w - nameRight;
  walls.push(board);
  if (narrow) {
    hole = { x: box.w * .84, y: nameBottom + 52 }; patrol = { y: (hole.y + board.t) / 2, a: box.w * .35, b: box.w * .7 };
  } else {
    // A rail covers the hole from below: go round it, off the top edge, or stop time and turn.
    const left = nameRight + Math.max(104, space * .42);
    hole = { x: Math.min((left + box.w) / 2 + 30, box.w - 64), y: box.h * .27 };
    patrol = { y: hole.y + 205, a: nameRight + 56, b: box.w - 56 };
    const bar = { l: left, r: box.w + 40, t: hole.y + 74, b: hole.y + 96 };
    rail.style.cssText = `left:${bar.l}px;top:${bar.t}px;width:${box.w - bar.l}px;height:22px`; walls.push(bar);
  }
  rail.hidden = narrow; mown.style.cssText = `left:${patrol.a - 42}px;top:${patrol.y}px;width:${patrol.b - patrol.a + 84}px`;
  target.style.left = `${hole.x}px`; target.style.top = `${hole.y}px`;
  if (!sunk) Object.assign(ball, narrow ? { x: box.w * .16, y: board.t - 48 } : { x: Math.max(board.r + 90, nameRight + 70), y: box.h * .78 }, { vx: 0, vy: 0 });
  aimed = false;
}
function collide(b, w, hit) {
  const cx = clamp(b.x, w.l, w.r), cy = clamp(b.y, w.t, w.b); let dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
  if (d >= R) return;
  if (!d) { const side = [[w.l - b.x, -1, 0], [b.x - w.r, 1, 0], [w.t - b.y, 0, -1], [b.y - w.b, 0, 1]].sort((p, q) => q[0] - p[0])[0]; [, dx, dy] = side; d = 1; b.x += dx * (R - side[0]); b.y += dy * (R - side[0]); } else { b.x += dx / d * (R - d); b.y += dy / d * (R - d); }
  const nx = dx / d, ny = dy / d, v = b.vx * nx + b.vy * ny;
  if (v >= 0) return;
  b.vx -= 1.82 * v * nx; b.vy -= 1.82 * v * ny;
  hit?.(-v, w.el, nx, ny);
}
function step(b, time, hit) {
  const drag = Math.exp(-1.15 * STEP);
  b.x += b.vx * STEP; b.y += b.vy * STEP; b.vx *= drag; b.vy *= drag;
  if (b.x < R || b.x > box.w - R) { hit?.(Math.abs(b.vx)); b.x = clamp(b.x, R, box.w - R); b.vx *= -.82; }
  if (b.y < R || b.y > box.h - R) { hit?.(Math.abs(b.vy)); b.y = clamp(b.y, R, box.h - R); b.vy *= -.82; }
  for (const wall of walls) collide(b, wall, hit);
  const k = keeperAt(time); collide(b, { l: k - 36, r: k + 36, t: patrol.y - 36, b: patrol.y + 36, el: keeper.firstElementChild }, hit);
  const speed = Math.hypot(b.vx, b.vy); if (speed < 9) b.vx = b.vy = 0;
  return Math.hypot(b.x - hole.x, b.y - hole.y) < 30 && speed < 1150;
}
const wobble = (el, nx, ny) => el.animate({ transform: ['none', `translate(${-nx * 12}px, ${-ny * 12}px) rotate(${nx * 7}deg)`, 'none'] }, { duration: 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
function bump(force, el, nx, ny) {
  if (force < 60) return;
  play('knock', { volume: clamp(force / 1000, .2), rate: random(.9, 1.15) });
  if (el) wobble(el, nx, ny);
}
const hitBall = () => play('putt', { volume: clamp(Math.hypot(ball.vx, ball.vy) / 1400, .4), rate: random(.95, 1.06) });

// Full power takes a 220px pull, or less where the edge of the window leaves less room that way.
function shot() {
  const reach = pull ? Math.hypot(pull.dx, pull.dy) : 0; if (reach < 12) return null;
  const ux = -pull.dx / reach, uy = -pull.dy / reach, room = (at, way, size) => way > 0 ? (size - at) / way : way < 0 ? at / -way : Infinity;
  const full = clamp(Math.min(room(pull.x, ux, innerWidth), room(pull.y, uy, innerHeight)) - 8, 50, 220), power = Math.min(reach / full, 1) * 2100;
  return { vx: -ux * power, vy: -uy * power };
}
function drawAim() {
  const next = shot(); let path = '', good = false;
  if (frozen && !sunk && (next || rolling())) {
    const ghost = { ...ball, ...next };
    for (let i = 0; i < 360 && !good; i++) { good = step(ghost, clock + i * STEP); if (i % 5 === 0) path += `${path ? 'L' : 'M'}${ghost.x.toFixed(1)} ${ghost.y.toFixed(1)}`; if (!ghost.vx && !ghost.vy) break; }
  } else if (next && !rolling()) { const k = 370 / 2100; path = `M${ball.x} ${ball.y}L${ball.x + next.vx * k} ${ball.y + next.vy * k}`; }
  aim.setAttribute('d', path); aim.classList.toggle('good', good);
}
function coach() {
  const start = coarse ? 'start time' : 'press Space';
  const text = sunk ? '' : frozen ? (aimed ? `Ready. Now ${start}.` : `Pull to turn the ball, then ${start}.`)
    : rolling() ? (coarse ? 'Stop time to turn the ball.' : 'Press Space to stop time and turn the ball.')
    : 'Pull the ball back and let go.';
  $$('.tip').forEach(tip => { if (tip.textContent !== text) tip.textContent = text; });
  const score = `${count(shots, 'stroke')}${stops ? `, ${count(stops, 'time stop')}` : ''}`;
  const line = sunk ? (shots === 1 ? `Hole in one!${stops ? ` ${count(stops, 'time stop')}` : ''}` : `In the hole: ${score}`) : shots ? score : availability;
  if (strokes.textContent !== line) strokes.textContent = line;
  again.hidden = !sunk;
}
function sink() {
  sunk = true; grip.hidden = true; aim.setAttribute('d', ''); coach();
  play('cup'); play('win', { volume: .7, delay: .32 });
  putt.animate({ transform: [`translate(${ball.x}px, ${ball.y}px) scale(1)`, `translate(${hole.x}px, ${hole.y + 6}px) scale(.5)`], opacity: [1, 0] }, { duration: 260, easing: 'ease-out', fill: 'forwards' });
  for (let i = 0; i < 34; i++) {
    const bit = document.createElement('i'), a = Math.random() * 6.28, d = random(60, 250); bit.className = 'bit'; bit.style.cssText = `left:${hole.x}px;top:${hole.y}px;background:${['#d9343c', '#fff', '#ffd869', '#2f79c4'][i % 4]}`;
    green.append(bit); bit.animate({ transform: ['none', `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d - 90}px) rotate(180deg)`, `translate(${Math.cos(a) * d * 1.2}px, ${Math.sin(a) * d + 160}px) rotate(360deg)`], opacity: [1, 1, 0] }, { duration: random(1100, 1600), easing: 'cubic-bezier(.2,.7,.4,1)' }).finished.then(() => bit.remove());
  }
  setTimeout(() => { if (sunk && !frozen && scrollY < innerHeight * .3) $('.pit').scrollIntoView({ behavior: 'smooth' }); }, 1400);
}
again.addEventListener('click', () => { putt.getAnimations().forEach(a => a.cancel()); sunk = false; shots = stops = 0; grip.hidden = false; setup(); coach(); });

// A mouse can pull from anywhere on the grass, so a ball by the wall is as easy to hit. On touch only the ball takes the pull; the rest scrolls.
const grass = event => !event.target.closest('a, button, .board');
green.addEventListener('pointerdown', event => {
  if (sunk || calm || event.button || !(event.target === grip || (event.pointerType === 'mouse' && grass(event)))) return;
  pull = { x: event.clientX, y: event.clientY, dx: 0, dy: 0 }; grip.setPointerCapture(event.pointerId); root.classList.add('pulling');
});
// Without this the browser treats the pull as selecting text and scrolls the page at the window's edge.
green.addEventListener('mousedown', event => { if (!calm && grass(event)) { event.preventDefault(); document.activeElement?.blur?.(); } });
const letGo = () => { pull = null; root.classList.remove('pulling'); };
grip.addEventListener('pointermove', event => { if (pull) { pull.dx = pull.x - event.clientX; pull.dy = pull.y - event.clientY; } });
grip.addEventListener('pointerup', () => {
  const next = shot(), moving = rolling(); letGo();
  if (!next || (moving && !frozen)) return;
  // Turning a ball that is already rolling costs the time stop, not another stroke.
  if (!(frozen && (moving || aimed))) shots++;
  Object.assign(ball, next); aimed = frozen; if (!frozen) hitBall(); coach();
});
grip.addEventListener('pointercancel', letGo);

/* The course: one fairway through every cup; scrolling rolls the ball along it. */
const course = $('.course'), roller = $('#roller'), fairway = $$('.course > svg g path'), pits = $$('.pit');
let table = [], cups = [], roll = null, turned = 0;
function lay() {
  const top = course.getBoundingClientRect().top + scrollY, width = course.clientWidth;
  cups = $$('[data-stop]').map(el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + scrollY - top + r.height / 2 }; });
  const vias = $$('[data-via]').map(el => ({ x: width * el.dataset.via / 100, y: el.getBoundingClientRect().top + scrollY - top - 90 }));
  const points = [{ x: hole.x + green.clientLeft, y: -40 }, ...cups, ...vias].sort((a, b) => a.y - b.y);
  const d = points.slice(1).reduce((path, p, i) => { const a = points[i], m = (p.y - a.y) * .5; return `${path}C${a.x} ${a.y + m} ${p.x} ${p.y - m} ${p.x} ${p.y}`; }, `M${points[0].x} ${points[0].y}`);
  fairway.forEach(path => path.setAttribute('d', d));
  const total = fairway[0].getTotalLength(), steps = Math.ceil(total / 24);
  table = Array.from({ length: steps + 1 }, (_, i) => { const p = fairway[0].getPointAtLength(total * i / steps); return { x: p.x, y: p.y, at: total * i / steps }; });
}
function along(y) {
  let a = 0, b = table.length - 1; if (y <= table[0].y) return table[0]; if (y >= table[b].y) return table[b];
  while (b - a > 1) { const m = (a + b) >> 1; if (table[m].y < y) a = m; else b = m; }
  const t = (y - table[a].y) / (table[b].y - table[a].y || 1); return { x: lerp(table[a].x, table[b].x, t), y, at: lerp(table[a].at, table[b].at, t) };
}

/* Office Fools. The sheets always have a resting place in the page; the ball only knocks them into the air. */
const scene = $('#office-fools'), officeIndex = pits.indexOf(scene);
const papers = $$('.paper').map((el, i) => ({ el, i, rest: [-1.6, 1.1, -.6, 1.8, -1.2][i % 5], up: false, read: false, x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, az: 0, spin: 0, flat: 1, size: 1, air: 0, free: 0, home: 0 }));
let held = null, knocked = false;
const DRAG = 1.9;
function land(p) { p.up = p.read = false; p.el.classList.remove('up'); p.el.style.zIndex = ''; p.el.style.transform = calm ? '' : `rotate(${p.rest}deg)`; }
function measure() {
  papers.forEach(({ el }) => { el.style.transform = 'none'; });
  papers.forEach(p => { const r = p.el.getBoundingClientRect(); p.bx = r.left + scrollX + r.width / 2; p.by = r.top + scrollY + r.height / 2; });
  papers.forEach(p => { if (!p.up) land(p); });
}
function throwUp() {
  knocked = true; measure(); play('burst');
  const W = innerWidth, H = innerHeight, wide = W >= 800, c = $('.card', scene).getBoundingClientRect();
  const clear = c.left > W - c.right ? [0, c.left] : [c.right, W];
  papers.forEach((p, n) => {
    // Most sheets hang on the cup's side so the project card stays readable.
    const aside = wide && n % 5 < 3, x = aside ? random(clear[0] + 90, clear[1] - 70) : random(W * .12, W * .88);
    const y = scrollY + H * (wide && !aside ? random(.72, .9) : .06 + .66 * ((n * 7) % papers.length) / papers.length);
    Object.assign(p, { up: true, read: false, x: p.bx, y: p.by, vx: (x - p.bx) * DRAG, vy: (y - p.by) * DRAG, ax: random(0, 6), ay: random(0, 6), az: random(-.5, .5), spin: random(-.6, .6), flat: 1, size: 1, air: random(5.5, 9), free: 0, home: 0 });
    p.el.classList.add('up');
  });
}
function fly(p, dt) {
  const k = rate => 1 - Math.exp(-dt * rate);
  const t = dt * Math.max(flow, clamp(p.free * 3)), floating = p.air > 0;
  if (p === held || p.read) p.flat = lerp(p.flat, 1, k(12));
  else {
    p.free = Math.max(0, p.free - dt); p.air -= dt * flow;
    if (floating) {
      p.vx += (Math.sin(clock * .9 + p.i * 2) * 30 - p.vx) * DRAG * t; p.vy += (38 + (p.i % 4) * 14 - p.vy) * DRAG * t;
      p.x += p.vx * t; p.y += p.vy * t;
      if (p.x < 90 || p.x > innerWidth - 90) { p.x = clamp(p.x, 90, innerWidth - 90); p.vx *= -.6; }
      p.ax += 1.3 * t; p.ay += 1.1 * t; p.az += p.spin * t; p.flat = lerp(p.flat, 0, 1 - Math.exp(-t * 3));
    } else {
      p.home = Math.min(p.home + t * 2.2, 5); const q = 1 - Math.exp(-t * p.home);
      p.x = lerp(p.x, p.bx, q); p.y = lerp(p.y, p.by, q); p.flat = lerp(p.flat, 1, q);
      if (p.flat > .995 && Math.hypot(p.x - p.bx, p.y - p.by) < .8) { play('swish', { volume: .12, rate: random(.6, .75) }); return land(p); }
    }
  }
  const s = p.read || (!floating && p !== held) ? 1 : (innerWidth < 800 ? .6 : .74) * (p === held ? 1.1 : 1), loose = 1 - p.flat;
  p.size = lerp(p.size, s, k(p.read || p === held ? 12 : 4) * (p.read || p === held ? 1 : Math.max(flow, clamp(p.free))));
  p.el.style.transform = `translate(${p.x - p.bx}px, ${p.y - p.by}px) perspective(1100px) rotateX(${Math.sin(p.ax) * 36 * loose}deg) rotateY(${Math.cos(p.ay) * 40 * loose}deg) rotate(${Math.sin(p.az) * 28 * loose + p.rest * p.flat}deg) scale(${p.size})`;
  p.el.style.zIndex = p === held || p.read ? 27 : 12 + p.i;
}
let grab = null, trail = [];
document.addEventListener('pointerdown', event => {
  if (event.button || dialogOpen()) return;
  const el = event.target.closest('.paper.up'), item = el && papers.find(p => p.el === el);
  papers.forEach(p => { if (p !== item) p.read = false; });
  if (!item || event.target.closest('a')) return;
  grab = { item, x: event.pageX, y: event.pageY, dx: item.x - event.pageX, dy: item.y - event.pageY, moved: false };
  trail = [[event.pageX, event.pageY, performance.now()]]; el.setPointerCapture(event.pointerId);
});
document.addEventListener('pointermove', event => {
  if (!grab) return;
  if (!grab.moved && Math.hypot(event.pageX - grab.x, event.pageY - grab.y) < 6) return;
  if (!grab.moved) play('swish', { volume: .5, rate: random(.8, .95) });
  grab.moved = true; held = grab.item; held.read = false; held.x = event.pageX + grab.dx; held.y = event.pageY + grab.dy;
  trail.push([event.pageX, event.pageY, performance.now()]); trail = trail.filter(([, , t]) => performance.now() - t < 90);
});
function release(event) {
  if (!grab) return;
  const { item, moved } = grab; grab = held = null;
  if (moved) {
    const [x, y, t] = trail[0] ?? [event.pageX, event.pageY, 0], dt = Math.max((performance.now() - t) / 1000, .016);
    Object.assign(item, { vx: clamp((event.pageX - x) / dt, -2400, 2400), vy: clamp((event.pageY - y) / dt, -2400, 2400), free: .7, air: Math.max(item.air, 2), home: 0 });
    const speed = Math.hypot(item.vx, item.vy); if (speed > 250) play('swish', { volume: clamp(speed / 1600, .25, .9), rate: random(1, 1.2) });
  } else if (event.type === 'pointerup') { setFrozen(true); item.read = !item.read; play('swish', { volume: .45, rate: item.read ? .9 : .75 }); item.air = Math.max(item.air, 2); item.home = 0; }
}
document.addEventListener('pointerup', release); document.addEventListener('pointercancel', release);
$('#throw').addEventListener('click', () => { setFrozen(false); throwUp(); });

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, .033), H = innerHeight; last = now;
  flow += ((frozen ? 0 : 1) - flow) * (1 - Math.exp(-dt * (frozen ? 14 : 4)));
  if (frozen && flow < .004) flow = 0;
  hand.setAttribute('transform', `rotate(${clock * 48})`);

  if (scrollY < H) {
    const was = rolling();
    spare += dt * flow;
    while (spare >= STEP) {
      spare -= STEP; clock += STEP;
      if (sunk || !shots) continue;
      const inHole = step(ball, clock, bump); turn += ball.vx * STEP / R;
      if (inHole) { sink(); break; }
    }
    if (!frozen && aimed) aimed = false;
    if (was !== rolling()) coach();
    // The mower faces where it drives and squeezes through the turn instead of flipping at once.
    const way = Math.cos(clock * 1.15), flip = Math.sign(way || 1) * clamp(Math.abs(way) * 5, .35);
    keeper.style.transform = `translate(${keeperAt(clock)}px, ${patrol.y + Math.round(Math.sin(clock * 24))}px) scaleX(${flip})`;
    if (!sunk) { putt.style.transform = `translate(${ball.x}px, ${ball.y}px) rotate(${turn}rad)`; grip.style.transform = `translate(${ball.x}px, ${ball.y}px)`; drawAim(); }
  } else clock += dt * flow;

  const goal = scrollY - course.offsetTop + H * .52;
  roll = roll === null ? goal : lerp(roll, goal, 1 - Math.exp(-dt * 9 * flow));
  rollTo();
  const cup = cups[officeIndex], cupView = cup.y + course.offsetTop - scrollY, r = scene.getBoundingClientRect();
  if (!knocked && flow > .6 && roll > cup.y - 8 && cupView > H * .1 && cupView < H * .9) throwUp();
  for (const p of papers) if (p.up) fly(p, dt);
  root.classList.toggle('top', scrollY < 60);
  root.classList.toggle('zone', scrollY < H * .5 || (r.top < H * .6 && r.bottom > H * .4));
}
function rollTo() {
  const p = along(roll), near = Math.min(...cups.map(c => Math.hypot(c.x - p.x, c.y - p.y))), drop = clamp(1 - near / 34);
  turned += Math.sign(p.x - (roller.x ?? p.x) || 1) * (p.at - (roller.at ?? p.at)) / R * .6; roller.x = p.x; roller.at = p.at;
  roller.style.opacity = scrollY < 40 ? 0 : 1;
  roller.style.transform = `translate(${p.x}px, ${p.y + drop * 7}px) rotate(${calm ? 0 : turned}rad) scale(${1 - drop * .45})`;
  pits.forEach((pit, i) => pit.classList.toggle('played', roll > cups[i].y - innerHeight * .2));
}

for (const button of $$('.motion')) button.addEventListener('click', () => {
  const choice = calm ? 'on' : 'off';
  try { localStorage.setItem('motion', choice); scrollTo({ top: 0, behavior: 'instant' }); history.replaceState(null, '', location.pathname); location.reload(); } catch { location.search = `?motion=${choice}`; }
});

await document.fonts.ready;
const relay = () => { setup(); lay(); measure(); };
root.classList.add('ready'); relay(); addEventListener('resize', relay); coach(); if (!calm) mountSound($('.dock'));
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
if (calm) {
  putt.style.transform = `translate(${ball.x}px, ${ball.y}px)`;
  const still = () => { roll = scrollY - course.offsetTop + innerHeight * .52; rollTo(); };
  still(); addEventListener('scroll', still, { passive: true }); addEventListener('resize', still);
} else requestAnimationFrame(now => { last = now; frame(now); });
