// Draws the kitchen and turns taps into Shift actions.
import * as D from './data.js';
import * as A from './art.js';
import { nameOf, shortOf, isFilling, isGrill, COOKABLE } from './game.js';
const C = { red: '#E3173A', deep: '#C4102E', dark: '#7E0A1E', ember: '#FF6A1A', flame: '#FFB22E', cream: '#EFDCC8', light: '#F5E8DA', paper: '#FBF4EA', char: '#1B0F0C', char2: '#2A1712', night: '#120907', green: '#3E8E41' };
const HEAD = '"Bebas Neue", Impact, sans-serif', BODY = '"DM Sans", system-ui, sans-serif', HAND = '"Permanent Marker", cursive';
const ease = t => 1 - Math.pow(1 - t, 3);

export class Kitchen {
  constructor(canvas) { this.cv = canvas; this.x = canvas.getContext('2d'); this.hits = []; this.parts = []; this.fly = new Map(); this.floats = []; this.tab = 0; this.t = 0; this.shake = 0; this.calm = false; this.pulse = {}; canvas.addEventListener('pointerdown', e => this.down(e)); }
  start(shift) { this.s = shift; this.parts = []; this.fly.clear(); this.floats = []; this.tab = 0; this.pulse = {}; this.flames = 1; this.shake = 0; this.tabs = this.makeTabs(shift.level); this.resize(); }
  makeTabs(L) {
    const grill = [...L.grill, ...(L.specials || []), ...(L.fillings || [])], b = L.built || [], sides = [...(L.sides || []), ...(L.desserts || [])], dd = [...(L.dips || []), ...(L.drinks || [])];
    const all = [...grill, ...b, ...sides, ...dd]; if (all.length <= 12) return [{ name: 'All', ids: all }];
    return [{ name: 'Grill', icon: 'quarter', ids: grill }, b.length && { name: 'Build', icon: 'burger', ids: b }, sides.length && { name: L.desserts ? 'Sides+' : 'Sides', icon: 'fries', ids: sides }, dd.length && { name: L.dips && L.drinks ? 'Dips+' : L.dips ? 'Dips' : 'Drinks', icon: L.dips ? 'd_ketchup' : 'can', ids: dd }].filter(Boolean);
  }
  resize() {
    const r = this.cv.getBoundingClientRect(); if (!r.width) return; const dpr = Math.min(2.5, devicePixelRatio || 1);
    this.k = Math.min(r.width / 390, r.height / 680); this.W = r.width / this.k; this.H = r.height / this.k; this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr); this.scale = this.k * dpr; A.setDpr(this.scale);
    const cs = getComputedStyle(this.cv.parentElement), top = (parseFloat(cs.getPropertyValue('--sat')) || 0) / this.k + 54 / this.k, bot = (parseFloat(cs.getPropertyValue('--sab')) || 0) / this.k + 4;
    const tabs = this.tabs && this.tabs.length > 1 ? 48 : 0, base = { cust: 194, grill: 122, plate: 90, rail: 60, tabs, tiles: 112 + (tabs ? 0 : 14) }; const extra = Math.max(-24, this.H - top - bot - Object.values(base).reduce((a, b) => a + b));
    const share = { cust: .34, grill: .28, plate: .16, rail: .06, tabs: 0, tiles: .16 }; let y = top; this.R = {};
    for (const k in base) { const h = base[k] + extra * share[k]; this.R[k] = { x: 0, y, w: this.W, h }; y += h; }
    this.bg = null;
  }
  // ---------- input ----------
  down(e) {
    if (!this.s || !this.live) return; e.preventDefault(); const r = this.cv.getBoundingClientRect(), x = (e.clientX - r.left) / this.k, y = (e.clientY - r.top) / this.k;
    for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { this.press = { key: h.key, t: this.t }; h.act(h); return; } }
  }
  hit(key, x, y, w, h, act) { this.hits.push({ key, x, y, w, h, act }); }
  rect(key) { return this.hits.find(h => h.key === key); }
  center(key) { const r = this.rect(key); return r ? [r.x + r.w / 2, r.y + r.h / 2] : null; }
  pressed(key) { return this.press && this.press.key === key && this.t - this.press.t < .12 ? .93 : 1; }

  // ---------- events from the shift ----------
  on(type, d) {
    const slotC = i => this.center('slot' + i) || [this.W / 2, this.R.grill.y + 60], s = this.s;
    if (type === 'grill') { const f = s.slots[d.slot]; this.fly.set(f.uid, { from: this.lastTap(), t: 0 }); setTimeout(() => this.burst(...slotC(d.slot), 10, [C.ember, C.flame, '#fff'], 130), 170); }
    if (type === 'lift') { const it = s.plate.sel || s.plate.items[s.plate.items.length - 1]; const [x, y] = slotC(d.slot); if (it) this.fly.set(it.kind === 'built' && it.filling ? it.filling.uid : it.uid, { from: [x, y], t: 0 }); if (d.state === 'perfect') { this.burst(x, y, 16, [C.flame, '#fff', C.ember], 190); this.float(x, y - 20, 'Perfect!', C.flame, 24); } if (d.state === 'charred') this.float(x, y - 20, 'Charred', '#fff', 20); }
    if (type === 'extra' || type === 'base') { const it = type === 'base' ? s.plate.items[0] : s.plate.items[s.plate.items.length - 1]; this.fly.set(it.uid, { from: this.lastTap(), t: 0 }); }
    if (type === 'glaze') { this.pulse[d.it.uid] = .5; const p = this.center('it' + d.it.uid); if (p) this.burst(...p, 14, [D.GLAZES[d.g].bg, D.GLAZES[d.g].hi], 120); }
    if (type === 'part') { const b = s.plate.sel; if (b) this.pulse[b.uid] = .35; }
    if (type === 'bin' && d.from === 'grill') { const [x, y] = slotC(d.slot); this.smoke(x, y, 14); }
    if (type === 'serve') {
      const p = this.center('cust' + d.slot) || [this.W / 2, 120], y = p[1] - 30; this.burst(p[0], y, d.feast ? 60 : 24, [C.flame, C.ember, C.red, '#fff'], d.feast ? 340 : 220); for (let i = 0; i < (d.feast ? 16 : 7); i++) this.parts.push({ kind: 'coin', x: p[0], y, vx: (Math.random() - .5) * 220, vy: -120 - Math.random() * 160, g: 520, life: 1, max: 1, r: 9 });
      this.float(p[0], y - 6, `+${d.base + d.tip}`, C.red, 34); this.float(p[0], y + 24, d.perfect ? `Perfect! Tip x${d.heat}` : d.charred ? 'A bit charred' : 'Served!', C.char, 18, .15);
      if (d.perfect && s.heat > d.heat) this.heatPop = 1;
    }
    if (type === 'mistake') { this.shake = this.calm ? 0 : .4; if (d.slot !== undefined) { const p = this.center('cust' + d.slot); if (p) this.smoke(p[0], p[1] - 40, 8); } }
    if (type === 'change') { d.c.swapT = 4; }
    if ((type === 'mistake' || type === 'missing') && s.customers[d.slot]) s.customers[d.slot].badT = 1;
    if (type === 'feast') { this.shake = this.calm ? 0 : .3; this.tab = 0; }
  }
  lastTap() { return (this.press && this.center(this.press.key)) || [this.W / 2, this.H - 60]; }
  burst(x, y, n, cols, sp) { if (this.calm) n = Math.ceil(n / 4); for (let i = 0; i < n && this.parts.length < 170; i++) { const a = Math.random() * 6.3, v = sp * (.3 + Math.random() * .7); this.parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 260, life: .5 + Math.random() * .35, max: .8, r: 1.6 + Math.random() * 2.6, c: cols[i % cols.length] }); } }
  smoke(x, y, n) { for (let i = 0; i < n && this.parts.length < 170; i++) this.parts.push({ kind: 'smoke', x: x + (Math.random() - .5) * 30, y, vx: (Math.random() - .5) * 20, vy: -30 - Math.random() * 30, g: -10, life: 1 + Math.random() * .6, max: 1.6, r: 7 + Math.random() * 9, c: '#5b4a44' }); }
  float(x, y, text, c, size, delay = 0) { this.floats.push({ x, y, text, c, size, t: -delay }); }

  // ---------- helpers ----------
  box(x, y, w, h, r, f, s, lw = 3) { const c = this.x; c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); } }
  text(t, x, y, size, col, { font = BODY, align = 'center', max = 0, weight = '', stroke = null } = {}) {
    const c = this.x; c.font = `${weight} ${size}px ${font}`; if (max) { const w = c.measureText(t).width; if (w > max) { size *= max / w; c.font = `${weight} ${size}px ${font}`; } } c.textAlign = align; c.textBaseline = 'middle'; if (stroke) { c.strokeStyle = stroke; c.lineWidth = size * .22; c.lineJoin = 'round'; c.strokeText(t, x, y); } c.fillStyle = col; c.fillText(t, x, y);
  }
  tick(x, y, r = 8) { const c = this.x; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = C.green; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); c.beginPath(); c.moveTo(x - r * .45, y); c.lineTo(x - r * .1, y + r * .4); c.lineTo(x + r * .5, y - r * .4); c.lineWidth = 2.4; c.lineCap = 'round'; c.stroke(); }

  // ---------- background, drawn once ----------
  makeBg() {
    const b = document.createElement('canvas'); b.width = this.cv.width; b.height = this.cv.height; const keep = this.x, c = this.x = b.getContext('2d'); c.scale(this.scale, this.scale); const { W, H, R } = this;
    c.fillStyle = C.cream; c.fillRect(0, 0, W, H);
    // tiled wall
    const wy = R.cust.y, wh = R.cust.h; c.strokeStyle = 'rgba(126,10,30,.09)'; c.lineWidth = 2; for (let y = wy - 60, j = 0; y < wy + wh; y += 22, j++) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); for (let x = (j % 2) * 24; x < W; x += 48) { c.moveTo(x, y); c.lineTo(x, y + 22); } c.stroke(); }
    const n = Math.ceil(W / 26); for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? C.red : C.paper; c.beginPath(); c.roundRect(i * W / n, wy - 6, W / n, 20, [0, 0, 9, 9]); c.fill(); } c.fillStyle = 'rgba(27,15,12,.14)'; c.fillRect(0, wy + 14, W, 3);
    // counter
    c.fillStyle = C.char; c.fillRect(0, wy + wh - 26, W, H); c.fillStyle = '#A85F2C'; c.fillRect(0, wy + wh - 26, W, 20); c.fillStyle = '#C97A3C'; c.fillRect(0, wy + wh - 26, W, 6); c.strokeStyle = C.char; c.lineWidth = 3; c.strokeRect(-4, wy + wh - 26, W + 8, 20);
    // grill body
    const g = R.grill, gg = c.createLinearGradient(0, g.y, 0, g.y + g.h); gg.addColorStop(0, '#4B3B36'); gg.addColorStop(1, '#241613'); this.box(6, g.y + 2, W - 12, g.h - 6, 18, gg, C.night, 4); this.box(14, g.y + 9, W - 28, g.h - 20, 12, '#0c0504', '#6b5850', 2);
    // steel pass
    const p = R.plate, pg = c.createLinearGradient(0, p.y, 0, p.y + p.h); pg.addColorStop(0, '#C9CED0'); pg.addColorStop(.5, '#A9B0B3'); pg.addColorStop(1, '#8b9396'); c.fillStyle = pg; c.fillRect(0, p.y, W, p.h); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; for (let y = p.y + 4; y < p.y + p.h; y += 5) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.fillStyle = C.char; c.fillRect(0, p.y - 2, W, 3); c.fillRect(0, p.y + p.h - 2, W, 3);
    c.fillStyle = C.char2; c.fillRect(0, R.rail.y, W, H); this.x = keep; this.bg = b;
  }

  // ---------- frame ----------
  draw(dt) {
    const s = this.s, c = this.x; if (!s || !this.R) return; this.t += dt; this.dt = dt; this.hits = []; if (!this.bg) this.makeBg();
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.bg, 0, 0); let sx = 0; if (this.shake > 0) { this.shake -= dt; sx = Math.sin(this.t * 70) * 5 * Math.max(0, this.shake); } c.setTransform(this.scale, 0, 0, this.scale, sx * this.scale, 0);
    for (const [k, f] of this.fly) { f.t += dt / .24; if (f.t >= 1) this.fly.delete(k); } for (const k in this.pulse) { this.pulse[k] -= dt; if (this.pulse[k] <= 0) delete this.pulse[k]; }
    this.flames += (s.heat - this.flames) * Math.min(1, dt * 4); if (this.heatPop > 0) this.heatPop -= dt * 2;
    this.customers(dt); this.grill(dt); this.plates(); this.rail(); this.tiles(); this.particles(dt); if (this.hint) this.drawHint();
  }
  customers(dt) {
    const s = this.s, c = this.x, R = this.R.cust, n = s.customers.length, plate = s.plate;
    s.customers.forEach((u, i) => {
      if (!u) { if (!s.boss && !s.closed && !s.covered(i)) { const cw = this.W / n; this.text('Grab a seat', cw * (i + .5), R.y + R.h - 58, 15, 'rgba(126,10,30,.3)', { font: HAND }); } return; }
      const boss = u === s.boss, big = boss || u.wide, cw = boss ? this.W : this.W / n * (u.wide ? 2 : 1), cx = boss ? this.W / 2 : this.W / n * i + cw / 2, tw = boss ? this.W - 12 : u.wide ? cw - 4 : Math.min(130, cw - 2), th = boss ? Math.min(146, R.h - 66) : Math.min(132, R.h - 74), ty = R.y + R.h - th - 5;
      const come = Math.min(1, u.age / .35), out = u.state === 'out' ? Math.min(1, u.out / .9) : 0; let dy = (1 - ease(come)) * 90, dx = 0; if (u.shake > 0) { u.shake -= dt * 2; if (!this.calm) dx = Math.sin(this.t * 45) * 5 * Math.max(0, u.shake); }
      c.save(); c.globalAlpha = (out > .5 ? 2 - out * 2 : 1) * come; const size = Math.min(104, R.h - th + (boss ? 0 : 6)), bob = this.calm ? 0 : Math.sin(this.t * (u.mood === 'cross' ? 9 : 2.4) + i * 2) * (u.mood === 'cross' ? 1.4 : 2); if (out && u.mood === 'love') dy -= Math.sin(out * Math.PI * 2) * 8;
      const fy = ty - size / 2 + 26 + dy + bob;
      if (boss) { A.putCustomer(c, u.party[0], u.mood, cx - 74, fy + 6, size * .92); A.putCustomer(c, u.party[1], u.mood, cx + 74, fy + 6, size * .92); A.putCustomer(c, u.look, u.mood, cx, fy, size, { crown: true }); } else A.putCustomer(c, u.look, u.mood, cx + dx, fy, size);
      if (!out) this.ticket(u, cx - tw / 2 + dx, ty + dy * .4, tw, th, plate, big); c.restore();
      if (!out) this.hit('cust' + i, cx - cw / 2 + 1, R.y, cw - 2, R.h, () => this.do('serve', i));
    });
  }
  ticket(u, x, y, w, h, plate, boss) {
    const c = this.x, s = this.s, o = u.order, f = Math.max(0, u.patience / u.max), r = plate.items.length ? s.check(o, plate) : { ticks: [] }, ready = r.ok;
    const low = f < .3, fresh = u.swapT > 0; if (u.swapT > 0) u.swapT -= this.dt; if (u.badT > 0) u.badT -= this.dt; c.save(); if (low && !this.calm) { c.translate(x + w / 2, y); c.rotate(Math.sin(this.t * 14) * .012); c.translate(-x - w / 2, -y); }
    c.fillStyle = 'rgba(27,15,12,.25)'; c.beginPath(); c.roundRect(x + 2, y + 4, w, h, 9); c.fill(); this.box(x, y, w, h, 9, C.paper, u.badT > 0 ? C.red : ready ? C.green : C.char, u.badT > 0 ? 6 : ready ? 4 : 2.6); const ring = (i, px, py, r) => { if (fresh && u.swapped === i) { c.beginPath(); c.arc(px, py, r * (this.calm ? 1 : 1 + .12 * Math.sin(this.t * 12)), 0, 7); c.fillStyle = 'rgba(255,178,46,.6)'; c.fill(); c.strokeStyle = C.red; c.lineWidth = 2.5; c.stroke(); } }; c.setLineDash([5, 4]); this.box(x + 4, y + 4, w - 8, h - 8, 6, null, low ? C.red : 'rgba(227,23,58,.65)', 1.6); c.setLineDash([]);
    this.box(x + 9, y + 9, w - 18, 8, 4, '#DCC7B2'); this.box(x + 9, y + 9, Math.max(8, (w - 18) * f), 8, 4, f > .6 ? C.green : f > .3 ? '#E08A12' : C.red); this.box(x + 9, y + 9, w - 18, 8, 4, null, C.char, 1.6);
    const price = o.special ? 'Special' : '£' + o.price.toFixed(2);
    if (boss) {
      const title = o.feast ? `${D.FEASTS[o.feast].name}: ${u.name}, ${u.party[0]} & ${u.party[1]}` : `${D.REGULARS[u.regular].name}'s usual`; this.text(title, x + 12, y + 29, 18, C.red, { font: HAND, align: 'left', max: w - 92 }); this.text(price, x + w - 12, y + 29, 17, C.char, { font: HAND, align: 'right' });
      const G = o.items.map((it, i) => [it, i]).filter(e => e[0].kind === 'grill'), E = o.items.map((it, i) => [it, i]).filter(e => e[0].kind !== 'grill'), row = (h - 40) / 2, gw = Math.min(104, (w - 14) / G.length), ew = Math.min(62, (w - 14) / E.length), x0 = x + w / 2;
      G.forEach(([it, i], k) => { const px = x0 + (k - (G.length - 1) / 2) * gw, py = y + 38 + row / 2, z = Math.min(o.feast === 'bonfire' ? 46 : 52, row + 3); A.putFood(c, it.id, px - 13, py, z, { n: it.n, glazes: [] }); if (it.n) this.text('x' + it.n, px - 26, py + z * .4, 12, C.char, { font: HEAD, stroke: C.paper }); it.glazes.forEach((g, j) => A.putGlaze(c, g, px + 20, py + (it.glazes.length > 1 ? (j ? 11 : -11) : 0), it.glazes.length > 1 ? 23 : 30)); if (r.ticks[i]) this.tick(px - 2, py - 10, 9); });
      E.forEach(([it, i], k) => { const px = x0 + (k - (E.length - 1) / 2) * ew, py = y + 38 + row * 1.5; ring(i, px, py, 21); A.putFood(c, it.id, px, py, Math.min(41, row)); if (r.ticks[i]) this.tick(px + 11, py - 8, 8); });
      c.restore(); return;
    }
    const m = o.items[0], ex = o.items.slice(1), k = h / 100, my = y + 47 * k + 1, z = 43 * Math.min(1.15, k);
    this.text(nameOf(m.id), x + w / 2, y + 25 * k + 1, 15, C.char, { font: HAND, max: w - 18 });
    A.putFood(c, m.id, x + 30, my, z, m.kind === 'built' ? { filling: { id: m.filling, look: 1 } } : {}); if (r.ticks[0]) this.tick(x + 45, my - 11, 9);
    const rx = x + (w + 52) / 2 - 1, rw = w - 70;
    if (m.kind === 'built') { A.putFood(c, m.filling, rx, my - 6, 29 * k); this.text(shortOf(m.filling), rx, my + 15 * k, 12.5, C.char, { max: rw, weight: 700 }); }
    else if (!m.glazes.length) { this.text('No glaze', rx, my - 5, 12, C.dark, { font: HAND, max: rw }); this.text('just perfect', rx, my + 10, 10, C.char, { max: rw, weight: 700 }); }
    else { const two = m.glazes.length > 1; m.glazes.forEach((g, j) => A.putGlaze(c, g, rx + (two ? (j ? 15 : -15) : 0), my - 6, two ? 27 : 31)); if (two) this.text('Half & half', rx, my + 15 * k, 12.5, C.char, { max: rw, weight: 700 }); else this.text(D.GLAZES[m.glazes[0]].short, rx, my + 15 * k, 12.5, C.char, { max: rw, weight: 700 }); }
    const ey = y + 81 * k + 1; c.fillStyle = 'rgba(227,23,58,.35)'; c.fillRect(x + 12, y + 68 * k + 1, w - 24, 1.4);
    if (ex.length) { const ez = 28 * Math.min(1.2, k), gap = Math.min(34, (w - 16) / ex.length), solo = ex.length === 1; ex.forEach((it, j) => { const px = solo ? x + 26 : x + w / 2 + (j - (ex.length - 1) / 2) * gap; ring(j + 1, px, ey, 16); A.putFood(c, it.id, px, ey, ez); if (r.ticks[j + 1]) this.tick(px + 9, ey + 6, 6.5); }); if (solo) this.text(shortOf(ex[0].id), x + 45, ey, 13, C.char, { align: 'left', max: w - 54, weight: 700 }); }
    else this.text(price, x + w / 2, ey, 14, C.dark, { font: HAND });
    c.restore();
    this.nameTag(u.name, x, y, !!u.regular);
    if (ex.length || o.special || o.meal) { const l = o.meal && !u.regular ? 'Meal ' + price : price; c.font = `15px ${HEAD}`; const pw = c.measureText(l).width + 12; c.save(); c.translate(x + w - pw / 2 + 1, y - 7); c.rotate(.05); this.box(-pw / 2, -9.5, pw, 19, 5, o.special ? C.flame : C.red, C.char, 2); this.text(l, 0, 1, 15, o.special ? C.char : '#fff', { font: HEAD }); c.restore(); }
  }
  nameTag(name, x, y, regular) { const c = this.x; c.font = `16px ${HEAD}`; const w = c.measureText(name).width + 14; this.box(x - 1, y - 17, w, 20, 5, regular ? C.flame : C.paper, C.char, 2); this.text(name, x - 1 + w / 2, y - 6, 16, C.char, { font: HEAD }); }
  flame(x, y, w, h, ph, a = 1) {
    const c = this.x, sw = this.calm ? 0 : Math.sin(this.t * 5 + ph) * w * .18, hh = h * (this.calm ? 1 : .85 + .18 * Math.sin(this.t * 7 + ph * 2.1)); c.globalAlpha = a;
    for (const [k, col] of [[1, C.ember], [.68, C.flame], [.36, '#FFF0B8']]) { const W = w * k, H = hh * k; c.fillStyle = col; c.beginPath(); c.moveTo(x - W / 2, y); c.bezierCurveTo(x - W * .75, y - H * .45, x - W * .05, y - H * .5, x + sw * k, y - H); c.bezierCurveTo(x + W * .2, y - H * .6, x + W * .75, y - H * .4, x + W / 2, y); c.closePath(); c.fill(); } c.globalAlpha = 1;
  }
  grillFire(x, y, w, h, heat) {
    const c = this.x; c.save(); c.beginPath(); c.roundRect(x, y, w, h, 12); c.clip(); const g = c.createLinearGradient(0, y, 0, y + h); const glow = this.calm ? .5 : .5 + .12 * Math.sin(this.t * 2.6); g.addColorStop(0, '#2b0b06'); g.addColorStop(1, `rgb(${150 + 90 * glow | 0},${40 + 14 * heat | 0},12)`); c.fillStyle = g; c.fillRect(x, y, w, h);
    for (let i = 0; i < 26; i++) { const q = (i * 73 % 97) / 97, px = x + (i / 25) * w, py = y + h - 6 - q * h * .5; c.fillStyle = i % 3 ? '#3a120a' : '#6b1c0c'; c.beginPath(); c.ellipse(px, py, 13, 8, q, 0, 7); c.fill(); c.fillStyle = `rgba(255,${110 + q * 90 | 0},30,${.25 + .4 * (this.calm ? .5 : Math.abs(Math.sin(this.t * 1.7 + i)))})`; c.beginPath(); c.ellipse(px + 3, py - 2, 5, 2.6, q, 0, 7); c.fill(); }
    const n = 7; for (let i = 0; i < n; i++) this.flame(x + (i + .5) * w / n, y + h + 4, w / n * .95, h * (.2 + .15 * heat) * (i % 2 ? .82 : 1), i * 1.9, .55 + heat * .07);
    c.restore();
    c.lineCap = 'round'; for (let i = 0; i < 15; i++) { const px = x + 10 + i * (w - 20) / 14; c.strokeStyle = '#17100e'; c.lineWidth = 5; c.beginPath(); c.moveTo(px, y + 3); c.lineTo(px, y + h - 3); c.stroke(); c.strokeStyle = 'rgba(190,170,160,.55)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px - 1, y + 4); c.lineTo(px - 1, y + h - 4); c.stroke(); }
  }
  grill(dt) {
    const s = this.s, c = this.x, R = this.R.grill, gx = 14, gy = R.y + 9, gw = this.W - 28, gh = R.h - 20, n = s.slots.length; this.grillFire(gx, gy, gw, gh, this.flames);
    let best = [n, 1], bz = 0; for (const rows of [1, 2]) { const cols = Math.ceil(n / rows), z = Math.min(gw / cols, gh / rows); if (z > bz + 1) { bz = z; best = [cols, rows]; } } const [cols, rows] = best, cw = gw / cols, ch = gh / rows, z = Math.min(cw - 6, ch - 6, 108);
    s.slots.forEach((f, i) => {
      const row = Math.floor(i / cols), inRow = row === rows - 1 ? n - cols * (rows - 1) : cols, px = gx + gw / 2 + (i % cols - (inRow - 1) / 2) * cw, py = gy + ch * (row + .5); this.hit('slot' + i, px - cw / 2, py - ch / 2, cw, ch, () => this.do('tapSlot', i));
      if (!f) { c.setLineDash([6, 6]); c.beginPath(); c.arc(px, py, z * .4, 0, 7); c.strokeStyle = 'rgba(239,220,200,.4)'; c.lineWidth = 2.5; c.stroke(); c.setLineDash([]); return; }
      const q = s.cookInfo(f), r = z * .46, tot = q.end, a0 = -Math.PI / 2, ang = t => a0 + Math.PI * 2 * Math.min(1, t / tot), fl = this.fly.get(f.uid);
      if (!fl) { // ring: cooking, perfect zone, char zone, then a needle
        c.lineCap = 'butt'; c.beginPath(); c.arc(px, py, r, 0, 7); c.strokeStyle = 'rgba(18,9,7,.82)'; c.lineWidth = 12; c.stroke(); const arc = (a, b, col, w = 7) => { c.beginPath(); c.arc(px, py, r, ang(a) + .03, ang(b) - .03); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
        arc(0, q.p0, '#6b5850'); arc(q.p0, q.p1, '#5FBF4A', 9); arc(q.p1, q.end, C.dark); if (f.t < q.p0) arc(0, f.t, C.flame); else { arc(0, q.p0, C.flame); }
        const na = ang(f.t), nx = px + Math.cos(na) * r, ny = py + Math.sin(na) * r; c.beginPath(); c.arc(nx, ny, 6.5, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = C.char; c.lineWidth = 2.5; c.stroke();
      }
      const wob = this.calm || q.state === 'burnt' ? 0 : Math.sin(this.t * 16 + i) * .7; const p = this.flyPos(f.uid, px + wob, py), pop = q.state === 'perfect' && !this.calm ? 1 + .035 * Math.sin(this.t * 9) : 1; A.putFood(c, f.id, p[0], p[1], z * .7, { look: q.look, n: f.n });
      if (pop !== 1 || q.state === 'perfect') { const yy = py + z * .36; this.box(px - 27, yy - 9, 54, 18, 9, '#3E8E41', '#fff', 2); this.text('Perfect', px, yy + 1, 15, '#fff', { font: HEAD }); }
      if (q.state === 'charred') { const yy = py + z * .36, bl = this.calm || Math.sin(this.t * 14) > -.3; this.box(px - 30, yy - 9, 60, 18, 9, bl ? C.red : C.dark, '#fff', 2); this.text('Charring!', px, yy + 1, 15, '#fff', { font: HEAD }); }
      if (q.state === 'burnt') { const yy = py + z * .36; this.box(px - 32, yy - 9, 64, 18, 9, C.night, '#fff', 2); this.text('Burnt: bin it', px, yy + 1, 13, '#fff', { font: HEAD }); }
      if (!this.calm && Math.random() < dt * (q.state === 'burnt' ? 8 : q.state === 'charred' ? 6 : 1.6)) this.smoke(px, py - 14, 1); if (!this.calm && Math.random() < dt * 2) this.burst(px, py + 10, 1, [C.flame, C.ember], 90);
    });
    // Heat badge
    const hp = this.heatPop > 0 ? 1 + .35 * Math.sin(this.heatPop * Math.PI) : 1; c.save(); c.translate(this.W - 34, R.y + 1); c.scale(hp, hp); this.box(-31, -13, 62, 25, 12, s.heat > 1 ? C.red : C.char2, C.flame, 2.5); this.text(`Heat x${s.heat}`, 0, 1, 18, s.heat > 1 ? '#fff' : C.cream, { font: HEAD }); c.restore();
  }
  flyPos(uid, x, y) { const f = this.fly.get(uid); if (!f) return [x, y]; const t = ease(f.t); return [f.from[0] + (x - f.from[0]) * t, f.from[1] + (y - f.from[1]) * t - Math.sin(t * Math.PI) * 34]; }
  plates() {
    const s = this.s, c = this.x, R = this.R.plate, bw = 50, n = s.plates.length, pw = (this.W - bw - 14 - (n - 1) * 6) / n, ph = R.h - 12, y = R.y + 6;
    s.plates.forEach((p, k) => {
      const x = 7 + k * (pw + 6), act = k === s.active; this.hit('plate' + k, x, y, pw, ph, () => this.do('selectPlate', k));
      c.fillStyle = 'rgba(27,15,12,.3)'; c.beginPath(); c.roundRect(x + 2, y + 4, pw, ph, 20); c.fill(); const g = c.createLinearGradient(x, y, x + pw, y + ph); g.addColorStop(0, '#F4F6F7'); g.addColorStop(.5, '#CDD3D6'); g.addColorStop(1, '#E6EAEC'); this.box(x, y, pw, ph, 20, g, act ? C.red : '#5d6568', act ? 4 : 2.5); this.box(x + 7, y + 7, pw - 14, ph - 14, 14, act ? '#DDE2E4' : '#C3C9CC', 'rgba(255,255,255,.9)', 1.6);
      if (!p.items.length) { this.text(act ? (n > 1 ? 'Plating here' : s.boss ? 'Feast platter' : 'Steel plate') : 'Tap to use', x + pw / 2, y + ph / 2, 15, act ? C.dark : '#6d7578', { font: HAND, max: pw - 30 }); }
      const m = p.items.length; if (m) {
        const ax = x + 10, aw = pw - 20, ah = ph - (s.boss ? 8 : 14); let bc = 1, bz = 0; for (let q = 1; q <= m; q++) { const z = Math.min(aw / q, ah / Math.ceil(m / q)); if (z > bz) { bz = z; bc = q; } } const main = !s.boss && m > 2 && p.items.filter(q => q.kind !== 'extra').length === 1 ? p.items.findIndex(q => q.kind !== 'extra') : -1; // the main gets the big spot
        if (main >= 0) { const mw = Math.min(ah, aw * .5), rw = aw - mw, e = m - 1; bz = 0; for (let q = 1; q <= e; q++) { const z = Math.min(rw / q, ah / Math.ceil(e / q)); if (z > bz) { bz = z; bc = q; } } }
        const mainW = main >= 0 ? Math.min(ah, aw * .5) : 0;
        p.items.forEach((it, n0) => {
          const i = main < 0 ? n0 : n0 > main ? n0 - 1 : n0, cnt = main < 0 ? m : m - 1, rows = Math.ceil(cnt / bc), isMain = n0 === main, cw = isMain ? mainW : (aw - mainW) / bc, ch = isMain ? ah : ah / rows, z = isMain ? Math.min(mainW, 78) : Math.min(bz, 78), row = Math.floor(i / bc), inRow = row === rows - 1 ? cnt - bc * (rows - 1) : bc;
          const ix = isMain ? ax + mainW / 2 : ax + mainW + (aw - mainW) / 2 + (i % bc - (inRow - 1) / 2) * cw, iy = isMain ? y + 7 + ah / 2 : y + 7 + ch * (row + .5), pl = this.pulse[it.uid] ? 1 + .18 * Math.sin(this.pulse[it.uid] * 12) : 1, [fx, fy] = this.flyPos(it.uid, ix, iy);
          this.hit('it' + it.uid, ix - cw / 2, iy - ch / 2, cw, ch, () => this.do('tapPlateItem', k, it));
          const raw = it.kind === 'grill' && (it.state === 'raw' || it.state === 'cooking'), sel = act && p.sel === it && it.kind === 'grill' && isGrill(it.id) && !raw;
          if (sel && m > 1) { c.setLineDash([5, 4]); this.box(ix - z / 2, iy - z / 2, z, z, 10, 'rgba(255,178,46,.3)', C.red, 2.2); c.setLineDash([]); }
          A.putFood(c, it.id, fx, fy, z * (m > 5 ? 1.06 : .9) * pl, it.kind === 'built' ? { parts: it.parts, filling: it.filling ? { id: it.filling.id, look: it.filling.look } : null, done: !!it.filling && it.parts.length === D.BUILT[it.id].parts.length } : it.kind === 'grill' ? { look: it.look, glazes: it.glazes, n: it.n } : {});
          if (z > 36) it.glazes && it.glazes.forEach((g, j) => A.putGlaze(c, g, ix + z * .32 - j * 17, iy - z * .3, Math.max(17, z * .26)));
          if (raw) { this.box(ix - 27, iy + z * .22, 54, 17, 8, C.red, '#fff', 1.6); this.text('Not cooked', ix, iy + z * .22 + 9, 12, '#fff', { font: HEAD }); }
          else if (act && it.kind === 'grill' && isGrill(it.id) && !it.glazes.length && (z > 44 || p.sel === it)) { this.box(ix - 22, iy + z * .26, 44, 16, 8, C.flame, C.char, 1.6); this.text('Glaze me', ix, iy + z * .26 + 8.5, 12, C.char, { font: HEAD }); }
          else if (it.kind === 'built' && !it.filling && act) { this.box(ix - 28, iy + z * .28, 56, 16, 8, C.flame, C.char, 1.6); this.text('Needs filling', ix, iy + z * .28 + 8.5, 12, C.char, { font: HEAD, max: 50 }); }
        });
      }
    });
    const bx = this.W - bw - 1, z = this.pressed('bin'); this.hit('bin', bx - 2, y, bw + 3, ph, () => this.do('tapBin')); A.put(c, 'bin', bx + bw / 2 - 1, y + ph / 2 - 6, 40 * z, A.bin); this.text('Bin', bx + bw / 2 - 1, y + ph - 8, 14, C.char, { font: HEAD });
  }
  rail() {
    const s = this.s, c = this.x, R = this.R.rail, b = s.openBuild(), list = b ? D.BUILT[b.id].parts : s.level.glazes, W = this.W - 8, cw = Math.min(W / list.length, b ? 110 : 400), x0 = this.W / 2 - cw * list.length / 2;
    if (b) { c.fillStyle = C.dark; c.fillRect(0, R.y, this.W, R.h); }
    list.forEach((id, i) => {
      const cx = x0 + cw * (i + .5), used = b && b.parts.includes(id), z = this.pressed((b ? 'part' : 'pot') + id), h = R.h - 8; if (!used) this.hit((b ? 'part' : 'pot') + id, cx - cw / 2, R.y, cw, R.h, () => this.do(b ? 'tapPart' : 'tapGlaze', id));
      const G = D.GLAZES[id]; this.box(cx - cw / 2 + 2, R.y + 4, cw - 4, h, 11, b ? C.paper : G.bg, b ? C.char : G.hi, 2.4); c.globalAlpha = used ? .3 : 1;
      if (b) A.putFood(c, id, cx, R.y + 4 + h * .38, h * .6 * z); else A.putPot(c, id, cx, R.y + 4 + h * .37, h * .62 * z); this.text(b ? D.PARTS[id] : G.short, cx, R.y + h - 5, 11.5, b ? C.char : ['coconut', 'carolina'].includes(id) ? C.char : '#fff', { max: cw - 9, weight: 700 }); c.globalAlpha = 1; if (used) this.tick(cx, R.y + 4 + h * .4, 11);
    });
  }
  tiles() {
    const s = this.s, c = this.x, T = this.R.tabs, R = this.R.tiles;
    if (this.tabs.length > 1) this.tabs.forEach((t, i) => { const w = (this.W - 8) / this.tabs.length, x = 4 + i * w, on = i === this.tab; this.hit('tab' + i, x, T.y, w, T.h, () => { this.tab = i; this.onTab && this.onTab(); }); this.box(x + 2, T.y + 4, w - 4, T.h + (on ? 8 : -6), 10, on ? C.red : '#4a2a20', on ? C.char : null, 2); A.putFood(c, t.icon, x + 20, T.y + T.h / 2, 27); this.text(t.name, x + 36 + (w - 40) / 2, T.y + T.h / 2 + 1, 20, on ? '#fff' : C.cream, { font: HEAD, max: w - 44 }); });
    const ids = this.tabs[Math.min(this.tab, this.tabs.length - 1)].ids, n = ids.length, pad = 5, fit = q => Math.min(Math.min(150, (this.W - 18) / q) - 10, (R.h - 10) / Math.ceil(n / q) - 19), cols = [1, 2, 3, 4, 5, 6].filter(q => n / q <= 2).reduce((a, q) => fit(q) > fit(a) + .5 ? q : a), rows = Math.ceil(n / cols); this.box(4, R.y, this.W - 8, R.h - 1, 12, this.tabs.length > 1 ? C.red : '#4a2a20'); const cw = (this.W - 8 - pad * 2) / cols, left = this.W / 2 - cw * cols / 2, ch = (R.h - pad * 2) / rows;
    ids.forEach((id, i) => {
      const x = left + (i % cols) * cw, y = R.y + pad + Math.floor(i / cols) * ch, z = this.pressed('tile' + id), cookable = id in COOKABLE, bl = id in D.BUILT; this.hit('tile' + id, x, y, cw, ch, () => this.do(cookable ? 'tapFood' : bl ? 'tapBuilt' : 'tapExtra', id));
      this.box(x + 2, y + 2, cw - 4, ch - 4, 10, id in D.SPECIALS ? '#FFE0A0' : cookable ? '#F3D9CC' : C.paper, C.char, 2); const fz = Math.min(cw - 10, ch - 23, 84) * z; const heap = n > 3 ? 1 : Math.max(1, Math.min(4, Math.floor(cw / (fz * .95)))); for (let q = 0; q < heap; q++) A.putFood(c, id, x + cw / 2 + (q - (heap - 1) / 2) * fz * .86, y + (ch - 15) / 2, fz, cookable ? { look: 0 } : {}); this.text(shortOf(id), x + cw / 2, y + ch - 11, 11.5, C.char, { max: cw - 9, weight: 700 });
    });
  }
  particles(dt) {
    const c = this.x; this.parts = this.parts.filter(p => (p.life -= dt) > 0);
    for (const p of this.parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = Math.min(1, p.life / p.max * 1.4); if (p.kind === 'coin') { A.put(c, 'coin', p.x, p.y, 20, A.coin); continue; } c.globalAlpha = p.kind === 'smoke' ? a * .3 : a; c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.kind === 'smoke' ? p.r * (2 - a) : p.r, 0, 7); c.fill(); } c.globalAlpha = 1;
    this.floats = this.floats.filter(f => (f.t += dt) < 1.3); for (const f of this.floats) { if (f.t < 0) continue; const w = Math.min(1, f.t / .16); c.globalAlpha = f.t > .9 ? (1.3 - f.t) / .4 : 1; c.font = `${f.size}px ${HEAD}`; const half = c.measureText(f.text).width / 2 + 6; this.text(f.text, Math.max(half, Math.min(this.W - half, f.x)), f.y - f.t * 26, f.size * (.6 + .4 * w), f.c, { font: HEAD, stroke: f.c === '#fff' || f.c === C.flame ? C.char : '#fff' }); } c.globalAlpha = 1;
  }
  drawHint() { // tutorial pointer
    const { key, text } = this.hint, r = this.rect(key), c = this.x; if (!r) return; const cx = r.x + r.w / 2, up = r.y > this.H * .42, off = this.calm ? 0 : Math.abs(Math.sin(this.t * 4)) * 8;
    c.setLineDash([9, 6]); c.lineDashOffset = this.calm ? 0 : -this.t * 30; this.box(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 14, null, C.flame, 5); c.setLineDash([]); c.lineDashOffset = 0;
    c.font = `17px ${HAND}`; const words = text.split(' '), lines = ['']; for (const w of words) { const t = (lines[lines.length - 1] + ' ' + w).trim(); if (c.measureText(t).width > 270) lines.push(w); else lines[lines.length - 1] = t; } const bw = Math.max(...lines.map(l => c.measureText(l).width)) + 32, bh = lines.length * 22 + 20, bx = Math.max(8, Math.min(this.W - bw - 8, cx - bw / 2)), ay = up ? r.y - 6 - off : r.y + r.h + 6 + off, by = up ? ay - 26 - bh : ay + 26;
    c.fillStyle = C.flame; c.strokeStyle = C.char; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); const d = up ? -1 : 1; c.moveTo(cx, ay); c.lineTo(cx - 17, ay + 20 * d); c.lineTo(cx + 17, ay + 20 * d); c.closePath(); c.fill(); c.stroke(); this.box(bx, by, bw, bh, 14, C.paper, C.char, 3); lines.forEach((l, i) => this.text(l, bx + bw / 2, by + 21 + i * 22, 17, C.char, { font: HAND }));
  }
}
