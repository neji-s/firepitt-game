import * as D from './data.js';
import * as A from './art.js';
import { Shift } from './game.js';
import { Kitchen } from './kitchen.js';
import { save, store, reset } from './save.js';
import * as snd from './audio.js';

const $ = s => document.querySelector(s), app = $('#app'), scr = $('#screen'), hud = $('#hud'), toastEl = $('#toast');
const kit = new Kitchen($('#kitchen'));
let shift = null, idx = 0, paused = true, live = false, hero = null, learn = null;

// ---------- small DOM helper ----------
function h(tag, props = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); } e.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false)); return e; }
const btn = (label, fn, cls = '') => h('button', { class: 'btn ' + cls, onclick: () => { snd.unlock(); snd.play('tap'); fn(); } }, label);
const foodIcon = (id, size) => A.icon(size, id.startsWith('g:') ? c => A.glazePot(c, id.slice(2)) : c => A.drawFood(c, id));
const starIcon = (on, size) => A.icon(size, c => A.star(c, on)), coinIcon = s => A.icon(s, A.coin);
function screen(cls, ...kids) { hero = null; scr.className = cls || ''; scr.replaceChildren(...kids); scr.scrollTop = 0; hud.hidden = !(live && shift); toastEl.classList.remove('on'); const f = scr.querySelector('[autofocus]'); if (f) f.focus({ preventScroll: true }); }
const topbar = (title, back) => h('div', { class: 'topbar' }, h('button', { class: 'back', 'aria-label': 'Back', onclick: () => { snd.play('tap'); back(); } }, h('i')), h('h2', {}, title), h('div', { class: 'coins', 'aria-label': save.coins + ' coins' }, coinIcon(24), String(save.coins)));
let toastT; function toast(msg, cls = '', ms = 1700) { toastEl.textContent = msg; toastEl.className = 'on ' + cls; clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), ms); }

const calm = () => save.calm ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
function applySettings() { kit.calm = calm(); app.classList.toggle('calm', calm()); snd.mute(!save.sound); }
const isOpen = i => i === 0 || (save.stars[i - 1] || 0) > 0;
const nextLevel = () => { const i = D.LEVELS.findIndex((_, k) => !(save.stars[k] > 0)); return i < 0 ? 'endless' : i; };

// ---------- screens ----------
function title() {
  live = false; shift = null; snd.setSizzle(0); const cv = h('canvas', { class: 'hero', 'aria-hidden': 'true' }); const started = Object.keys(save.stars).length > 0;
  screen('title', h('img', { class: 'logo', src: 'assets/logo.png', width: 1432, height: 321, alt: 'Firepitt' }), h('h1', {}, 'Feel the heat'), h('p', { class: 'hand' }, 'Man discovered fire.', h('br'), 'We discovered flavour.'), cv,
    h('div', { class: 'menu' }, btn(started ? 'Back to the grill' : 'Grab a seat', () => started ? map() : intro(0), 'big'), h('div', { class: 'row' }, btn('Upgrades', () => upgrades(title), 'sm alt'), btn('Settings', () => settings(title), 'sm alt'))));
  hero = cv;
}
function map() {
  live = false; shift = null; snd.setSizzle(0); const xs = [20, 50, 80, 80, 50, 20], step = app.clientHeight < 700 ? 102 : 128, n = D.LEVELS.length, now = nextLevel(), pos = i => [xs[i % 6], 44 + Math.floor(i / 3) * step + 0];
  const H = Math.ceil(n / 3) * step + 6, d = D.LEVELS.map((_, i) => { const [x, y] = pos(i); return `${i ? 'L' : 'M'}${x} ${y}`; }).join(' ');
  const m = h('div', { class: 'map', style: `height:${H}px` }); m.innerHTML = `<svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="#E3173A" stroke-width="5" stroke-dasharray="2 13" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
  D.LEVELS.forEach((L, i) => { const [x, y] = pos(i), s = save.stars[i] || 0, open = isOpen(i); m.append(h('button', { class: 'node' + (i === now ? ' now' : ''), style: `left:${x}%;top:${y - 36}px`, disabled: !open, 'aria-label': `Shift ${i + 1}, ${L.name}, ${open ? s + ' of 3 stars' : 'locked'}`, onclick: () => { snd.unlock(); snd.play('tap'); intro(i); } }, h('b', {}, String(i + 1)), h('div', { class: 'st' }, open ? [1, 2, 3].map(k => starIcon(k <= s, 17)) : null), h('span', {}, L.name))); });
  const eo = (save.stars[n - 1] || 0) > 0;
  screen('', topbar('Shifts', title), m, h('div', { class: 'stack', style: 'margin-top:auto;padding-top:8px' }, h('div', { class: 'row' }, h('button', { class: 'btn hot', disabled: !eo, onclick: () => { snd.play('tap'); intro('endless'); } }, eo ? `Endless${save.endless ? ': best ' + save.endless.toLocaleString('en-GB') : ''}` : 'Endless: clear shift 12')), h('div', { class: 'row' }, btn('Upgrades', () => upgrades(map), 'sm alt'), btn('Settings', () => settings(map), 'sm alt'))));
}
function intro(i) {
  const e = i === 'endless', L = e ? D.ENDLESS : D.LEVELS[i];
  screen('', topbar(e ? 'Endless' : 'Shift ' + (i + 1), map), h('div', { class: 'stack', style: 'margin:auto 0' }, h('div', { class: 'card' }, h('p', { class: 'hand', style: 'font-size:18px' }, e ? 'Feed the flame' : i ? 'New: ' + L.idea : 'From the Pitt'), h('h2', { class: 'big' }, L.name), h('div', { class: 'show' }, (e ? ['whole', 'burger', 'wagyu'] : L.show).map(id => foodIcon(id, 78))), h('p', { style: 'margin-top:8px' }, e ? 'The full menu, faster and faster, with feasts along the way. Three mistakes and the fire goes out.' : L.blurb),
    e ? h('p', { class: 'goals' }, `Best score ${save.endless.toLocaleString('en-GB')}`) : [h('div', { class: 'goals' }, L.goals.map((g, k) => h('span', { 'aria-label': `${k + 1} stars: ${g} points` }, starIcon(true, 19), `${k + 1}: ${g.toLocaleString('en-GB')}`))), h('p', { class: 'note', style: 'margin-top:6px' }, 'Every wrong or late order costs a star.')]), btn('Light the grill', () => startShift(i), 'big')));
}
function startShift(i) {
  idx = i; const L = i === 'endless' ? D.ENDLESS : D.LEVELS[i]; snd.unlock(); learn = L.tutorial ? { step: 0 } : null;
  shift = new Shift(L, save.upgrades, { emit }); if (learn) shift.freeze = true; live = true; paused = false; kit.start(shift); kit.live = true; kit.hint = null;
  const goal = $('#goal'); goal.hidden = !!L.endless; goal.querySelectorAll('canvas').forEach(c => c.remove()); if (!L.endless) L.goals.forEach(g => { const s = starIcon(true, 17); s.style.left = g / L.goals[2] * 97 + '%'; goal.append(s); });
  $('#lives').replaceChildren(...[0, 1, 2].map(() => starIcon(true, 25))); screen(''); shownScore = 0; updateHud(1);
  if (!learn) toast(L.endless ? 'Feel the heat!' : L.name, 'hot', 1300);
}
function pause() {
  if (!live || !shift || shift.done || paused) return; paused = true; kit.live = false; snd.setSizzle(0);
  screen('over', h('div', { class: 'card stack' }, h('h2', { class: 'big' }, 'Paused'), h('p', {}, 'The coals will keep.'), btn('Carry on', resume), btn('Start again', () => startShift(idx), 'alt'), h('div', { class: 'row' }, btn(save.sound ? 'Sound: on' : 'Sound: off', () => { save.sound = !save.sound; store('sound'); applySettings(); paused = false; pause(); }, 'sm alt'), btn('Leave shift', map, 'sm alt'))));
}
function resume() { screen(''); paused = false; kit.live = true; last = performance.now(); }
function results() {
  const s = shift, L = s.level, e = !!L.endless, first = e ? s.score > save.endless : s.score > (save.best[idx] || 0); save.coins += s.coins;
  if (e) { save.endless = Math.max(save.endless, s.score); store('endless'); } else { save.best[idx] = Math.max(save.best[idx] || 0, s.score); if (s.result) save.stars[idx] = Math.max(save.stars[idx] || 0, s.result); store('best', 'stars'); }
  store('coins'); live = false; kit.live = false; snd.setSizzle(0); snd.play(e || s.result ? 'win' : 'lose');
  const slips = Object.entries(s.log.reduce((m, w) => (m[w] = (m[w] || 0) + 1, m), {})).map(([w, n]) => n > 1 ? `${w} (${n} times)` : w).join('. ');
  const got = L.goals.filter(g => s.score >= g).length; let why = '';
  if (!e) { if (s.failed) why = `The fire went out. ${slips}.`; else if (!got) why = `You needed ${L.goals[0]} points for the first star.`; else if (s.result === 3) why = 'Flawless. Three stars, chef.'; else if (s.stars < got) why = `You lost ${3 - s.stars} star${s.stars < 2 ? 's' : ''}: ${slips}.`; else why = `${(L.goals[got] - s.score).toLocaleString('en-GB')} more points for the next star. Perfect cooking and quick serving raise your tips.`; } else why = `The fire went out: ${slips}.`;
  const head = e ? (first ? 'New high score' : 'Fire out') : s.result ? ['', 'Shift done', 'Nice work', 'Feel the heat'][s.result] : 'Fire out', more = !e && s.result > 0;
  screen('', h('div', { class: 'stack', style: 'margin:auto 0' }, h('div', { class: 'card' }, h('img', { class: 'reslogo', src: 'assets/logo.png', width: 1432, height: 321, alt: 'Firepitt' }), h('h2', { class: 'big' }, head), e ? null : h('div', { class: 'stars', role: 'img', 'aria-label': s.result + ' of 3 stars' }, [1, 2, 3].map(k => { const c = starIcon(k <= s.result, innerHeight < 700 ? 48 : 60); if (k <= s.result) { c.classList.add('pop'); c.style.animationDelay = k * .28 + 's'; setTimeout(() => snd.play('star'), k * 280 + 500); } return c; })),
    h('div', { class: 'num score' }, s.score.toLocaleString('en-GB')), h('p', { class: 'hand' }, first && s.result ? 'New best!' : `Best ${(e ? save.endless : save.best[idx]).toLocaleString('en-GB')}`), h('div', { class: 'facts' }, h('div', {}, h('b', {}, 'x' + s.bestHeat), 'Best combo'), h('div', {}, h('b', {}, `${s.stats.perfect}/${s.stats.served}`), 'Perfect orders'), h('div', {}, h('b', {}, '+' + s.coins), 'Coins earned')), h('p', { class: 'why' }, why)),
    h('div', { class: 'row' }, btn('Play again', () => startShift(idx), more ? 'alt' : ''), more ? btn(idx + 1 < D.LEVELS.length ? 'Next shift' : 'Endless', () => intro(idx + 1 < D.LEVELS.length ? idx + 1 : 'endless')) : null),
    h('a', { class: 'btn hot', href: D.LINKS.site, target: '_blank', rel: 'noopener', style: 'font-size:23px' }, 'Hungry? Order the real thing'),
    h('div', { class: 'row' }, btn('Share', share, 'sm alt'), btn('Upgrades', () => upgrades(map), 'sm alt'), btn('Map', map, 'sm alt'))));
}
async function share(ev) {
  const where = idx === 'endless' ? 'in Endless' : `on shift ${idx + 1}`, url = location.origin + location.pathname, text = `I scored ${shift ? shift.score.toLocaleString('en-GB') : 0} ${where} of Firepitt: Feel the Heat. Can you handle the grill?`, say = t => { const b = [...scr.querySelectorAll('.btn')].find(x => /share|copied|copy/i.test(x.textContent)); if (b) { b.textContent = t; setTimeout(() => { b.textContent = 'Share'; }, 1800); } };
  if (navigator.share) { try { await navigator.share({ title: 'Firepitt: Feel the Heat', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); say('Link copied'); } catch { const t = h('textarea', {}, `${text} ${url}`); document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); say(ok ? 'Link copied' : 'Copy failed'); }
}
function upgrades(back) {
  const icons = { grill: 'wings', window: 'sirloin', patience: null, prep: 'burger' };
  screen('', topbar('Upgrades', back), h('div', { class: 'stack' }, Object.entries(D.UPGRADES).map(([k, U]) => { const lv = save.upgrades[k] || 0, max = lv >= U.costs.length, cost = U.costs[lv]; return h('div', { class: 'up' }, icons[k] ? foodIcon(icons[k], 50) : A.icon(50, c => A.customer(c, 4, 'happy')), h('div', {}, h('h3', {}, U.name), h('p', {}, U.text), h('div', { class: 'pips', role: 'img', 'aria-label': `Level ${lv} of ${U.costs.length}` }, U.costs.map((_, i) => h('i', { class: i < lv ? 'on' : '' })))),
    h('button', { class: 'btn sm', disabled: max || save.coins < cost, 'aria-label': max ? U.name + ' is maxed' : `Buy ${U.name} for ${cost} coins`, onclick: () => { save.coins -= cost; save.upgrades[k] = lv + 1; store('coins', 'upgrades'); snd.unlock(); snd.play('buy'); upgrades(back); } }, max ? 'Max' : [coinIcon(19), String(cost)])); })), h('p', { class: 'note', style: 'margin-top:16px' }, 'Coins come from playing. Nothing here costs real money.'));
}
function settings(back) {
  const sw = (label, sub, on, fn) => h('button', { class: 'set', role: 'switch', 'aria-checked': String(on), onclick: () => { snd.unlock(); fn(); applySettings(); snd.play('tap'); settings(back); } }, h('span', {}, label, sub ? h('small', {}, sub) : null), h('i', { class: 'sw' }));
  screen('', topbar('Settings', back), h('div', { class: 'stack' }, h('div', { class: 'card stack' }, sw('Sound', '', save.sound, () => { save.sound = !save.sound; store('sound'); }), sw('Calm mode', 'Less movement, no shaking or sparks', calm(), () => { save.calm = !calm(); store('calm'); })), btn('Replay the tutorial', () => intro(0), 'alt'),
    btn('Reset progress', () => screen('over', h('div', { class: 'card stack' }, h('h2', { class: 'big' }, 'Start from cold?'), h('p', {}, 'This clears your stars, coins, upgrades and scores on this device.'), btn('Keep my progress', () => settings(back)), btn('Reset everything', () => { reset(); title(); }, 'alt'))), 'alt'), h('p', { class: 'note' }, 'Your progress is saved on this device only. No ads, no tracking.')));
}

// ---------- shift events ----------
kit.do = (fn, a, b) => { snd.unlock(); if (!live || paused || !shift || shift.done) return; if (learn && !learn.free && !allowed(fn)) return; if (fn === 'tapPlateItem') shift[fn](a, b); else shift[fn](a); };
kit.onTab = () => snd.play('tap');
function emit(type, d) {
  kit.on(type, d); const S = { grill: 'grill', lift: 'lift', glaze: 'glaze', extra: 'add', base: 'add', select: 'tap', remove: 'tap', bin: 'bin', nope: 'nope', arrive: 'arrive', serve: 'serve', mistake: 'mistake', missing: 'nope', feast: 'feast' };
  if (type === 'cook') { if (d.state === 'perfect') snd.play('perfect'); if (d.state === 'charred') snd.play('char'); if (d.state === 'burnt') snd.play('burnt'); } else if (type === 'part') snd.play(d.full ? 'done' : 'add'); else if (S[type]) snd.play(S[type]);
  if (type === 'mistake') { toast(d.why + '. Star lost', 'bad', 2600); if (navigator.vibrate && !calm()) try { navigator.vibrate(120); } catch { /* not supported */ } }
  if (type === 'missing') toast(d.why, 'hot', 2000); if (type === 'nope') toast(d.why); if (type === 'bin' && d.why) toast(d.why);
  if (type === 'feast') toast(`${D.FEASTS[d.id].name} is here! One big platter`, 'hot', 2600);
  if (type === 'serve') { if (d.perfect && shift.heat > d.heat) snd.play('heat'); if (learn && !learn.free) { learn.free = true; shift.freeze = false; shift.nextIn = 2; toast('That\'s it! Now keep them coming', 'hot', 2400); } }
  if (type === 'end') { const me = shift; setTimeout(() => { if (shift === me) results(); }, shift.failed ? 1600 : 700); }
}
// Tutorial: watches the kitchen and points at the next useful tap
function lesson() {
  const s = shift, f = s.slots.find(Boolean), it = s.plate.items[0], c = s.customers[0] || s.customers[1]; const cust = s.customers.findIndex(Boolean);
  if (learn.free || !c) return null; const raw = it && (it.state === 'raw' || it.state === 'cooking');
  if (raw) return { key: 'it' + it.uid, text: 'Not cooked yet. Tap to put it back on' };
  if (it && !it.glazes.length) return { key: 'potperi', text: 'Brush on the Peri Chooza glaze' };
  if (it) return { key: 'cust' + cust, text: 'Looks good! Tap the customer to serve' };
  if (!f) return { key: 'tilewings', text: 'They want Jumbo Wings. Tap to grill some' };
  const q = s.cookInfo(f), k = 'slot' + s.slots.indexOf(f); return q.state === 'perfect' ? { key: k, text: 'Perfect! Tap to take them off' } : { key: k, text: 'Wait for the dot to reach the green zone', wait: true };
}
function allowed(fn) { const l = lesson(); if (!l) return false; return l.wait ? fn === 'none' : { it: 'tapPlateItem', po: 'tapGlaze', cu: 'serve', ti: 'tapFood', sl: 'tapSlot' }[l.key.slice(0, 2)] === fn; }

// ---------- HUD and loop ----------
let speed = 1, shownScore = 0, last = performance.now(), hudKey = '';
function updateHud(force) {
  const s = shift; shownScore += (s.score - shownScore) * .2; if (s.score - shownScore < 1) shownScore = s.score; const tl = Math.ceil(s.timeLeft), sc = Math.round(shownScore), key = `${tl}|${sc}|${s.stars}|${!!s.boss}|${learn && !learn.free}`; if (key === hudKey && !force) return; hudKey = key;
  const t = $('#hud-time'); t.textContent = learn && !learn.free ? 'Training' : s.boss ? 'Feast!' : s.level.endless ? 'Endless' : tl > 0 ? `${Math.floor(tl / 60)}:${String(tl % 60).padStart(2, '0')}` : 'Last orders'; t.classList.toggle('low', tl <= 15); $('#hud-score').textContent = sc.toLocaleString('en-GB');
  $('#goal-fill').style.width = Math.min(100, sc / (s.level.goals[2] || 1) * 97) + '%'; const L = $('#lives'); L.setAttribute('aria-label', `${s.stars} stars left`); [...L.children].forEach((c, i) => c.classList.toggle('lost', i >= s.stars));
}
let heroKit = null;
function drawHero(dt) {
  const r = hero.getBoundingClientRect(); if (r.height < 10) return; const dpr = Math.min(2.5, devicePixelRatio || 1), W = r.width, H = r.height; if (hero.width !== Math.round(W * dpr) || hero.height !== Math.round(H * dpr)) { hero.width = Math.round(W * dpr); hero.height = Math.round(H * dpr); }
  heroKit ||= Object.assign(Object.create(Kitchen.prototype), { t: 0, parts: [], floats: [] }); const K = heroKit, c = K.x = hero.getContext('2d'); K.calm = calm(); K.t += dt; A.setDpr(dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  const gy = Math.max(66, H - 205), z = Math.min(124, W * .31, gy * 1.05); // buttons sit over the lower part of the grill
  if (!K.calm && Math.random() < dt * 14) K.parts.push({ kind: 'spark', x: Math.random() * W, y: gy + 6, vx: (Math.random() - .5) * 30, vy: -40 - Math.random() * 70, g: -12, life: 1.8, max: 1.8, r: 1.5 + Math.random() * 2.4, c: Math.random() < .5 ? '#FF6A1A' : '#E3173A' });
  for (let i = 0; i < 9; i++) K.flame(W * (i + .5) / 9, gy + 16, W / 7, Math.min(gy * (i % 2 ? .62 : .84), i % 2 ? 150 : 200), i * 1.7, .95);
  c.fillStyle = '#1B0F0C'; c.fillRect(0, gy, W, H); const g = c.createLinearGradient(0, gy + 14, 0, H); g.addColorStop(0, '#7E0A1E'); g.addColorStop(1, '#2A1712'); c.fillStyle = g; c.fillRect(0, gy + 14, W, H); c.fillStyle = '#6b5850'; c.fillRect(0, gy, W, 5);
  const bob = i => K.calm ? 0 : Math.sin(K.t * 2 + i) * 2; A.putFood(c, 'wings', W * .17, gy - z * .3 + bob(0), z * .92, { glazes: ['peri'] }); A.putFood(c, 'burger', W * .83, gy - z * .36 + bob(2), z * .92); A.putFood(c, 'whole', W * .5, gy - z * .38 + bob(1), z * 1.2, { glazes: ['carolina'] }); K.particles(dt);
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (hero) return drawHero(dt); if (!live || !shift) return; if (!paused) for (let i = 0; i < speed; i++) shift.update(dt); kit.hint = learn && !shift.done && !paused ? lesson() : null; if (!paused) { kit.draw(dt); updateHud(); snd.setSizzle(shift.done ? 0 : shift.slots.filter(Boolean).length); }
}
$('#btn-pause').onclick = () => { snd.play('tap'); pause(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); snd.sleep(true); } else { snd.sleep(false); last = performance.now(); } });
addEventListener('pagehide', pause); addEventListener('blur', () => { if (!document.hasFocus()) pause(); });
addEventListener('keydown', e => { if (e.key === 'Escape') paused && live && shift && !shift.done ? resume() : pause(); });
addEventListener('pointerdown', () => snd.unlock(), { passive: true }); addEventListener('touchend', () => snd.unlock(), { passive: true });
for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, e => e.preventDefault()); $('#kitchen').addEventListener('touchstart', e => e.preventDefault(), { passive: false });
new ResizeObserver(() => { if (shift) { kit.resize(); if (live) kit.draw(0); } }).observe(app);
applySettings(); title(); requestAnimationFrame(frame);
Promise.all(['20px "Bebas Neue"', '20px "DM Sans"', '700 20px "DM Sans"', '20px "Permanent Marker"'].map(f => document.fonts.load(f))).catch(() => {});
if (new URLSearchParams(location.search).has('debug')) window.__fp = { kit, save, get shift() { return shift; }, startShift, map, intro, results, set speed(v) { speed = v; } };
