// Shift rules. No drawing in here, so tools/balance.mjs can play it without a browser.
import * as D from './data.js';

const EXTRA = { ...D.SIDES, ...D.DIPS, ...D.DESSERTS, ...D.DRINKS };
export const COOKABLE = { ...D.GRILL, ...D.FILLINGS, ...D.SPECIALS };
export const nameOf = id => (COOKABLE[id] || D.BUILT[id] || EXTRA[id] || {}).name || D.PARTS[id] || id;
export const shortOf = id => (COOKABLE[id] || D.BUILT[id] || EXTRA[id] || {}).short || nameOf(id);
export const isExtra = id => id in EXTRA;
export const isBuilt = id => id in D.BUILT;
export const isFilling = id => id in D.FILLINGS;
export const isGrill = id => id in D.GRILL;

let uid = 1;

export class Shift {
  constructor(level, upgrades = {}, { rng = Math.random, emit = () => {} } = {}) {
    this.level = level; this.rng = rng; this.emit = emit;
    const up = k => upgrades[k] ? D.UPGRADES[k].values[upgrades[k] - 1] : 0;
    this.slots = Array(D.BASE_GRILL_SLOTS + up('grill')).fill(null);
    this.windowMul = 1 + up('window'); this.patienceMul = 1 + up('patience'); this.prep = up('prep') || 1;
    this.customers = Array(level.maxCustomers || 3).fill(null);
    this.plates = Array.from({ length: level.plates || 2 }, () => ({ items: [], sel: null }));
    this.active = 0; this.time = 0; this.nextIn = 0.6; this.spawned = 0;
    this.heat = 1; this.bestHeat = 1; this.stars = 3; this.score = 0; this.done = false; this.failed = false;
    this.feastQueue = level.endless ? [] : [...(level.feasts || [])]; this.boss = null;
    this.regularQueue = level.endless ? [] : this.shuffle(level.regulars || []); this.dueRegular = null; this.dishes = {}; this.met = {};
    this.stats = { served: 0, perfect: 0, wrong: 0, late: 0, burnt: 0, tips: 0 };
    this.log = []; this.freeze = false; this.lastMain = null;
  }
  shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  pick(a) { return a[Math.floor(this.rng() * a.length)]; }
  get timeLeft() { return Math.max(0, this.level.time - this.time); }
  get closed() { return this.time >= this.level.time; }
  get plate() { return this.plates[this.active]; }

  // ---- cooking ----
  cookInfo(f) {
    const d = COOKABLE[f.id], win = d.window * this.windowMul, p0 = d.cook, p1 = p0 + win, end = p1 + D.CHAR_TIME;
    const state = f.t < p0 * 0.35 ? 'raw' : f.t < p0 ? 'cooking' : f.t <= p1 ? 'perfect' : f.t < end ? 'charred' : 'burnt';
    // look: 0 raw, 1 perfect, 2 charred, 3 burnt
    const look = f.t < p0 ? f.t / p0 : f.t <= p1 ? 1 + 0.25 * (f.t - p0) / win : f.t < end ? 1.5 + 1.1 * (f.t - p1) / D.CHAR_TIME : 3;
    return { state, look, p0, p1, end };
  }

  // ---- orders ----
  makeOrder() {
    const L = this.level, r = this.rng;
    let kinds = Object.entries(L.mix), roll = r() * kinds.reduce((s, k) => s + k[1], 0), kind = kinds[0][0];
    for (const [k, w] of kinds) { roll -= w; if (roll <= 0) { kind = k; break; } }
    const items = []; let price = 0, pts = 0, meal = false;
    if (kind === 'special') {
      const id = this.pick(L.specials); items.push({ kind: 'grill', id, glazes: [] }, { kind: 'extra', id: 'fries' });
      pts = D.SPECIALS[id].coins;
      return { items, price: 0, points: pts, special: true };
    }
    if (kind === 'built') {
      const id = this.pick(L.built); items.push({ kind: 'built', id, filling: this.pick(L.fillings) }); price = D.BUILT[id].price;
    } else {
      const pool = []; for (const id of L.grill) for (let i = 0; i < ((L.boost || {})[id] || 1); i++) pool.push(id);
      let id = this.pick(pool); if (id === this.lastMain) id = this.pick(pool); this.lastMain = id;
      const [lo, hi] = D.GRILL[id].glazes, two = hi > lo && r() < 0.65;
      items.push({ kind: 'grill', id, glazes: this.glazeSet(two ? hi : lo) }); price = D.GRILL[id].price;
    }
    const e = L.extras || {};
    const add = (list) => { const id = this.pick(list); items.push({ kind: 'extra', id }); return EXTRA[id].price; };
    if (L.meal && r() < L.meal) {
      meal = true; price += D.MEAL.price;
      add(L.sides.filter(s => D.MEAL.sides.includes(s))); add(L.drinks.filter(s => D.MEAL.drinks.includes(s)));
    } else {
      if (L.sides && r() < (e.side || 0)) price += add(L.sides);
      if (L.drinks && r() < (e.drink || 0)) price += add(L.drinks);
    }
    if (L.dips && r() < (e.dip || 0)) price += add(L.dips);
    if (L.desserts && r() < (e.dessert || 0)) price += add(L.desserts);
    return { items, price, points: Math.round(price * D.SCORING.pointsPerPound), meal };
  }
  // Regulars: the same order rules, bent to fit their habit
  regularOrder(id) {
    const who = D.REGULARS[id], L = this.level;
    if (who.big) {
      const [mains, extras] = who.big, items = []; let price = 0; const pool = this.shuffle(L.grill);
      for (let i = 0; i < mains; i++) { const g = pool[i % pool.length]; items.push({ kind: 'grill', id: g, glazes: this.glazeSet(1) }); price += D.GRILL[g].price; }
      const lists = [L.sides, L.dips, L.sides, L.drinks, L.desserts, L.sides, L.dips].filter(Boolean), have = [];
      for (let i = 0; have.length < extras && i < 40; i++) { const e = this.pick(lists[i % lists.length]); if (!have.includes(e)) { have.push(e); price += EXTRA[e].price; } }
      items.push(...have.map(e => ({ kind: 'extra', id: e }))); return { items, price, points: Math.round(price * D.SCORING.pointsPerPound) };
    }
    let o; for (let i = 0; i < 30; i++) { o = this.makeOrder(); if (!o.special && (!who.changes || (!o.meal && o.items.length > 1))) break; }
    if (who.changes && (o.meal || o.special || o.items.length < 2)) { o = { ...o, meal: false, special: false, items: [o.items[0]] }; const e = this.pick(L.sides); o.items.push({ kind: 'extra', id: e }); o.price = (D.GRILL[o.items[0].id] || D.BUILT[o.items[0].id] || { price: 9 }).price + EXTRA[e].price; o.points = Math.round(o.price * D.SCORING.pointsPerPound); }
    if (who.fussy) o.fussy = true; return o;
  }
  changeMind(slot, c) {
    const L = this.level, k = c.order.items.findIndex(i => i.kind === 'extra'), it = c.order.items[k], have = c.order.items.map(i => i.id);
    const from = [L.sides, L.dips, L.desserts, L.drinks].find(l => l && l.includes(it.id)) || L.sides, opts = from.filter(i => !have.includes(i)); if (!opts.length) return;
    const now = this.pick(opts), d = EXTRA[now].price - EXTRA[it.id].price; c.order.items[k] = { kind: 'extra', id: now }; c.order.price += d; c.order.points = Math.round(c.order.price * D.SCORING.pointsPerPound); c.swapped = k;
    this.emit('change', { slot, from: it.id, to: now, c });
  }
  oneMore(slot, c) {
    const L = this.level, have = c.order.items.map(i => i.id), opts = [L.desserts, L.sides, L.dips, L.drinks].filter(Boolean).flat().filter(i => !have.includes(i)), id = this.pick(opts.length ? opts : L.sides);
    c.order.items.push({ kind: 'extra', id }); c.order.price += EXTRA[id].price; c.order.points = Math.round(c.order.price * D.SCORING.pointsPerPound); c.swapped = c.order.items.length - 1; this.emit('change', { slot, to: id, more: true, c });
  }
  covered(i) { return !!(i > 0 && this.customers[i - 1] && this.customers[i - 1].wide); }
  glazeSet(n) { const g = [...this.level.glazes], out = []; while (out.length < n) out.push(g.splice(Math.floor(this.rng() * g.length), 1)[0]); return out; }
  makeFeast(id) {
    const F = D.FEASTS[id], L = this.level, items = [];
    for (const g of F.grill) items.push({ kind: 'grill', id: g, glazes: this.glazeSet(g === 'whole' && id === 'bonfire' ? 2 : 1), n: g === 'wings' ? F.wingsEach : undefined });
    const some = (list, n) => { const a = [...list]; for (let i = 0; i < n; i++) items.push({ kind: 'extra', id: a.splice(Math.floor(this.rng() * a.length), 1)[0] }); };
    some(L.sides, F.sides); some(L.dips, F.dips);
    return { items, price: F.price, points: Math.round(F.price * D.SCORING.pointsPerPound), feast: id };
  }
  ramp() { return this.level.endless ? Math.min(1, this.spawned / this.level.rampOrders) : 0; }
  // names come out of a shuffled bag, so nobody repeats until everyone has been in
  nextName() {
    const here = this.customers.flatMap(c => c ? [c.name, ...(c.party || [])] : []); if (!this.names || !this.names.length) this.names = this.shuffle(D.CUSTOMERS);
    const i = Math.max(0, this.names.findIndex(n => !here.includes(n))); return this.names.splice(i, 1)[0];
  }
  seat(slot, order, patience, more = {}) {
    const c = { uid: uid++, order, patience, max: patience, mood: 'happy', state: 'in', age: 0, look: more.look || this.nextName(), slips: 0, ...more }; c.name = c.regular ? D.REGULARS[c.regular].name : c.look;
    this.customers[slot] = c; this.spawned++; this.emit('arrive', { slot, c }); return c;
  }
  spawn() {
    const free = this.customers.map((c, i) => c || this.covered(i) ? -1 : i).filter(i => i >= 0); if (!free.length) return false;
    const L = this.level, k = this.ramp(), every = L.time < 100 || (L.regulars || []).length > 2 ? 2 : 3;
    // regulars are spread through the shift: every third customer, or every second when time is short
    if (!this.dueRegular && this.spawned > 0) {
      if (L.endless) { if (this.spawned % L.regularEvery === 0 && this.lastRegularAt !== this.spawned) { this.dueRegular = this.pick(L.regulars.filter(r => r !== this.lastRegular)); this.lastRegularAt = this.spawned; } }
      else if (this.regularQueue.length && this.spawned % every === every - 1) this.dueRegular = this.regularQueue.shift();
    }
    const id = this.dueRegular, who = id && D.REGULARS[id], pair = [0, 1].find(i => free.includes(i) && free.includes(i + 1));
    if (who && who.big && pair === undefined) return false; // Gary waits outside until two seats are free
    const o = who ? this.regularOrder(id) : this.makeOrder();
    const base = L.patience + ((L.patienceMin ?? L.patience) - L.patience) * k;
    const m = o.items[0], cook = COOKABLE[m.kind === 'built' ? m.filling : m.id].cook;
    const slot = free.includes(1) && free.length === 3 ? 1 : free[0];
    const wait = (base + (cook - 6) + (o.items.length - 1) * 3 + (m.kind === 'built' ? 2 : 0)) * this.patienceMul * (who ? who.patience : 1);
    const c = this.seat(who && who.big ? pair : slot, o, wait, who ? { regular: id, wide: !!who.big, look: id } : {});
    if (who) { this.dueRegular = null; this.lastRegular = id; this.met[id] = 'waiting'; this.emit('regular', { id, slot: this.customers.indexOf(c), line: this.pick(who.hello) }); }
    return true;
  }
  spawnFeast(id) {
    const F = D.FEASTS[id], slot = Math.floor(this.customers.length / 2);
    this.boss = this.seat(slot, this.makeFeast(id), F.patience * this.patienceMul); this.boss.party = [this.nextName(), this.nextName()]; this.active = 0;
    // one big platter: keep whatever was already on the plates
    const kept = this.plates.flatMap(p => p.items);
    this.smallPlates = this.plates.length; this.plates = [{ items: kept, sel: null }];
    this.emit('feast', { id, c: this.boss });
  }
  endFeast() { const spare = this.plates[0].items; this.boss = null; this.plates = Array.from({ length: this.smallPlates }, () => ({ items: [], sel: null })); this.plates[0].items = spare; this.active = 0; }

  // ---- clock ----
  update(dt) {
    if (this.done) return;
    if (!this.freeze) this.time += dt;
    this.slots.forEach((f, i) => {
      if (!f) return; const a = this.cookInfo(f).state;
      if (this.freeze && a === 'perfect') return; // the tutorial never burns the first wings
      f.t += dt; const b = this.cookInfo(f).state;
      if (a !== b) { this.emit('cook', { slot: i, state: b, id: f.id }); if (b === 'burnt') this.stats.burnt++; }
    });
    let here = 0;
    this.customers.forEach((c, i) => {
      if (!c) return; c.age += dt;
      if (c.state === 'out') { c.out += dt; if (c.out > 0.9) this.customers[i] = null; return; }
      here++; if (this.freeze) return;
      const ch = c.regular && D.REGULARS[c.regular].changes; if (ch && !c.changed && c.age >= ch) { c.changed = true; this.changeMind(i, c); }
      const mo = c.regular && D.REGULARS[c.regular].more; if (mo && !c.changed && c.age >= mo) { c.changed = true; this.oneMore(i, c); }
      c.patience -= dt; const f = c.patience / c.max;
      c.mood = f > 0.6 ? 'happy' : f > 0.3 ? 'ok' : 'cross';
      if (c.patience <= 0) { this.stats.late++; const who = c.regular && D.REGULARS[c.regular]; if (who) this.met[c.regular] = 'lost'; this.leave(i, 'angry'); this.mistake(`Too slow! ${c.order.feast ? c.name + '\'s table' : c.name} left hungry`, i); }
    });
    if (this.done) return;
    const L = this.level, empty = this.customers.every(c => !c);
    if (this.boss) return;
    const feastDue = L.endless ? this.feastDue : this.closed && this.feastQueue.length;
    if (feastDue) {
      if (empty && here === 0) {
        if (L.endless) { this.feastDue = false; const n = Math.floor(this.spawned / L.feastEvery); this.spawnFeast(L.feasts[Math.min(L.feasts.length - 1, Math.max(0, n - 1))]); }
        else this.spawnFeast(this.feastQueue.shift());
      }
      return;
    }
    if (this.closed) { if (empty) this.finish(); return; }
    if (this.freeze) { if (this.spawned === 0 && (this.nextIn -= dt) <= 0) this.spawn(); return; }
    this.nextIn -= dt; if (here === 0 && this.nextIn > 1.2) this.nextIn = 1.2;
    if (this.nextIn <= 0 && this.spawn()) {
      const g = L.gap + ((L.gapMin ?? L.gap) - L.gap) * this.ramp(); this.nextIn = g * (0.85 + this.rng() * 0.3);
      if (L.endless && this.spawned % L.feastEvery === 0) this.feastDue = true;
    }
  }
  leave(i, mood) { const c = this.customers[i]; c.state = 'out'; c.out = 0; c.mood = mood; if (c === this.boss) this.endFeast(); }
  mistake(why, slot) {
    this.stars--; this.heat = Math.max(1, this.heat - D.SCORING.heatLostOnMistake); this.log.push(why);
    this.emit('mistake', { why, slot, stars: this.stars });
    if (this.stars <= 0) { this.failed = true; this.finish(); }
  }
  finish() {
    if (this.done) return; this.done = true;
    const g = this.level.goals; let earned = 0; g.forEach((v, i) => { if (this.score >= v) earned = i + 1; });
    this.result = this.level.endless ? 0 : this.failed ? 0 : Math.min(this.stars, earned);
    this.coins = Math.round(this.score * D.SCORING.coinsPerPoint + this.result * D.SCORING.coinsPerStar);
    this.emit('end', {});
  }

  // ---- player actions. Each returns true if something happened ----
  tapFood(id) {
    const i = this.slots.indexOf(null);
    if (i < 0) { this.emit('nope', { why: 'The grill is full' }); return false; }
    this.slots[i] = { id, t: 0, uid: uid++, n: id === 'wings' && this.boss ? D.FEASTS[this.boss.order.feast].wingsEach : undefined };
    this.emit('grill', { slot: i, id }); return true;
  }
  room(p) { if (p.items.length < (this.boss ? 18 : 10)) return true; this.emit('nope', { why: 'That plate is full' }); return false; }
  tapSlot(i) {
    const f = this.slots[i]; if (!f) return false; const c = this.cookInfo(f);
    if (c.state === 'burnt') { this.slots[i] = null; this.heat = Math.max(1, this.heat - 1); this.emit('bin', { from: 'grill', slot: i, why: 'Burnt! Straight in the bin' }); return true; }
    const p = this.plate, it = { kind: 'grill', id: f.id, t: f.t, n: f.n, glazes: [], state: c.state, look: c.look, uid: f.uid };
    if (isFilling(f.id) && c.state !== 'raw' && c.state !== 'cooking') {
      const b = p.items.find(x => x.kind === 'built' && !x.filling);
      if (b) { b.filling = it; this.slots[i] = null; this.emit('lift', { slot: i, state: c.state, id: f.id }); return true; }
    }
    if (!this.room(p)) return false;
    this.slots[i] = null; p.items.push(it); p.sel = it; this.emit('lift', { slot: i, state: c.state, id: f.id });
    if (c.state === 'raw' || c.state === 'cooking') this.emit('nope', { why: 'Not cooked yet. Tap it to put it back on' });
    return true;
  }
  selectPlate(k) { if (this.active === k) return false; this.active = k; this.emit('select', {}); return true; }
  tapPlateItem(k, it) {
    if (this.active !== k) return this.selectPlate(k); // first tap on the other plate only switches to it
    const p = this.plate;
    if (it.kind === 'grill' && (it.state === 'raw' || it.state === 'cooking')) {
      const i = this.slots.indexOf(null); if (i < 0) { this.emit('nope', { why: 'The grill is full' }); return false; }
      p.items.splice(p.items.indexOf(it), 1); if (p.sel === it) p.sel = null;
      this.slots[i] = { id: it.id, t: it.t, n: it.n, uid: it.uid }; this.emit('grill', { slot: i, id: it.id }); return true;
    }
    if (it.kind === 'extra') { p.items.splice(p.items.indexOf(it), 1); this.emit('remove', { id: it.id }); return true; }
    p.sel = it; this.emit('select', {}); return true;
  }
  needsGlaze(it) { return it && it.kind === 'grill' && isGrill(it.id) && it.state !== 'raw' && it.state !== 'cooking'; }
  tapGlaze(g) {
    const p = this.plate, can = it => this.needsGlaze(it) && it.glazes.length < D.GRILL[it.id].glazes[1] && !it.glazes.includes(g);
    let it = can(p.sel) ? p.sel : p.items.find(x => can(x) && !x.glazes.length);
    if (!it) { const any = p.items.some(x => this.needsGlaze(x)); this.emit('nope', { why: any ? 'Already glazed. Bin it to start again' : 'Put cooked food on this plate first' }); return false; }
    it.glazes.push(g); this.emit('glaze', { it, g });
    // move on to the next bare item, unless this one can take a second glaze
    if (it.glazes.length >= D.GRILL[it.id].glazes[1]) { const n = p.items.find(x => this.needsGlaze(x) && !x.glazes.length); p.sel = n || it; }
    else p.sel = it;
    return true;
  }
  tapExtra(id) { const p = this.plate; if (!this.room(p)) return false; p.items.push({ kind: 'extra', id, uid: uid++ }); this.emit('extra', { id }); return true; }
  tapBuilt(id) {
    const p = this.plate; if (!this.room(p)) return false;
    const it = { kind: 'built', id, parts: [], filling: null, uid: uid++ };
    const k = p.items.findIndex(x => x.kind === 'grill' && isFilling(x.id) && x.state !== 'raw' && x.state !== 'cooking');
    if (k >= 0) it.filling = p.items.splice(k, 1)[0];
    p.items.unshift(it); p.sel = it; this.emit('base', { id }); return true;
  }
  openBuild() { const p = this.plate, open = x => x.kind === 'built' && x.parts.length < D.BUILT[x.id].parts.length; return p.sel && open(p.sel) ? p.sel : p.items.find(open) || null; }
  tapPart(part) {
    const b = this.openBuild(); if (!b || b.parts.includes(part)) return false;
    b.parts.push(part); let n = this.prep - 1;
    for (const q of D.BUILT[b.id].parts) if (n > 0 && !b.parts.includes(q)) { b.parts.push(q); n--; }
    this.emit('part', { part, full: b.parts.length === D.BUILT[b.id].parts.length }); return true;
  }
  tapBin() {
    const p = this.plate; if (!p.items.length) { this.emit('nope', { why: 'This plate is already empty' }); return false; }
    const it = p.items.includes(p.sel) ? p.sel : p.items[p.items.length - 1];
    p.items.splice(p.items.indexOf(it), 1); p.sel = p.items.find(x => this.needsGlaze(x) && !x.glazes.length) || null;
    this.emit('bin', { from: 'plate', id: it.id }); return true;
  }

  // ---- checking ----
  itemFits(o, p, fussy) {
    if (o.kind !== p.kind || o.id !== p.id) return false;
    if (fussy && this.charred(p)) return false;
    if (o.kind === 'grill') return p.state !== 'raw' && p.state !== 'cooking' && o.glazes.length === p.glazes.length && o.glazes.every(g => p.glazes.includes(g));
    if (o.kind === 'built') return !!p.filling && p.filling.id === o.filling && p.parts.length === D.BUILT[o.id].parts.length;
    return true;
  }
  charred(p) { const f = p.kind === 'built' ? p.filling : p; return !!f && f.state === 'charred'; }
  // Customers take only what they ordered. Spare food on the plate is fine and stays there.
  check(order, plate) {
    const left = [...plate.items], ticks = [], open = []; let near = false; let missing = [], wrong = [];
    order.items.forEach((o, i) => { const fits = left.filter(p => this.itemFits(o, p, order.fussy)), k = left.indexOf(fits.find(p => !this.charred(p)) || fits[0]); if (k >= 0) { ticks[i] = left.splice(k, 1)[0]; } else open.push(o); });
    for (const o of open) {
      // judge the closest match: one that only needs finishing beats one with the wrong glaze or filling
      const same = left.filter(p => p.kind === o.kind && p.id === o.id), fixable = p => o.kind === 'grill' ? p.state !== 'raw' && p.state !== 'cooking' && p.glazes.every(g => o.glazes.includes(g)) : !p.filling || p.filling.id === o.filling;
      const k = left.indexOf(same.find(fixable) || same[0]); if (same.length) near = true;
      if (k < 0) { missing.push(nameOf(o.id)); continue; }
      const p = left.splice(k, 1)[0];
      if (order.fussy && this.charred(p)) { missing.push(`${shortOf(o.id)} with no char`); continue; }
      if (o.kind === 'grill') {
        if (p.state === 'raw' || p.state === 'cooking') wrong.push(`${shortOf(o.id)} not cooked`);
        else if (p.glazes.every(g => o.glazes.includes(g))) missing.push(o.glazes.filter(g => !p.glazes.includes(g)).map(g => D.GLAZES[g].name + ' glaze').join(' and '));
        else wrong.push(`Wrong glaze: wanted ${o.glazes.map(g => D.GLAZES[g].name).join(' + ')}`);
      } else {
        if (p.filling && p.filling.id !== o.filling) wrong.push(`Wrong filling: wanted ${nameOf(o.filling)}`);
        else if (!p.filling) missing.push(nameOf(o.filling) + ' filling');
        const q = D.BUILT[o.id].parts.filter(x => !p.parts.includes(x)); if (q.length) missing.push(q.map(nameOf).join(', '));
      }
    }
    // only a plate with nothing at all for this customer counts as somebody else's order
    if (left.length && !near && !ticks.some(Boolean)) wrong.push(`Didn't order ${nameOf(left[0].id)}`);
    return { ok: !missing.length && !wrong.length, missing, wrong, ticks, left };
  }
  serve(slot) {
    const c = this.customers[slot]; if (!c || c.state === 'out') return false;
    const p = this.plate;
    if (!p.items.length) { this.emit('nope', { why: 'Fill the plate first, then tap the customer' }); return false; }
    const r = this.check(c.order, p);
    if (r.wrong.length) { this.stats.wrong++; c.slips++; c.shake = 1; this.mistake(r.wrong[0], slot); return true; }
    if (!r.ok) { c.shake = 1; if (!this.freeze) c.patience -= c.max * 0.06; this.emit('missing', { slot, why: 'Still needs ' + r.missing[0] }); return true; }
    const cooked = r.ticks.map(t => t.kind === 'built' ? t.filling : t).filter(t => t.kind === 'grill');
    const good = cooked.filter(t => t.state === 'perfect').length / cooked.length, S = D.SCORING, fast = Math.max(0, c.patience / c.max);
    const perfect = good === 1 && !c.slips;
    if (perfect) { this.stats.perfect++; } else if (good < 1) this.heat = Math.max(1, this.heat - 1);
    const who = c.regular && D.REGULARS[c.regular]; if (who) this.met[c.regular] = 'served'; if (c.regular === 'gary') this.stats.gary = (this.stats.gary || 0) + 1; if (c.order.feast) this.stats.feast = c.order.feast;
    for (const it of c.order.items) if (it.kind !== 'extra' && !D.SPECIALS[it.id]) this.dishes[it.id] = (this.dishes[it.id] || 0) + (it.id === 'wings' ? it.n || 3 : 1);
    const base = c.order.points, tip = Math.round(base * (S.tipPerfect * good + S.tipSpeed * fast + (c.slips ? 0 : S.tipAccuracy)) * this.heat * (who ? who.tip : 1));
    this.score += base + tip; this.stats.tips += tip; this.stats.served++;
    const used = this.heat; if (perfect) this.heat = Math.min(S.maxHeat, this.heat + 1); this.bestHeat = Math.max(this.bestHeat, this.heat);
    p.items = r.left; p.sel = r.left.find(x => this.needsGlaze(x) && !x.glazes.length) || null; this.leave(slot, 'love');
    const next = this.plates.findIndex(q => q.items.length); if (next >= 0 && !this.plate.items.length) this.active = next;
    this.emit('serve', { slot, base, tip, perfect, charred: good < 1, heat: used, feast: c.order.feast, regular: c.regular, line: who ? this.pick(who.bye) : '' }); return true;
  }
}
