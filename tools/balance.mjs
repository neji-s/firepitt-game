// Plays every shift with bots of different speeds. Usage: node tools/balance.mjs [runs]
import * as D from '../js/data.js';
import { Shift, isFilling, COOKABLE } from '../js/game.js';
const cli = typeof process !== 'undefined' && process.argv[1]?.endsWith('balance.mjs'), runs = cli ? +process.argv[2] || 60 : 1;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function play(level, { tap, slip }, ups, seed) {
  const rng = mulberry(seed), s = new Shift(level, ups, { rng: mulberry(seed + 999) }); let wait = 0.5, t = 0;
  while (!s.done && t < 900) {
    s.update(0.05); t += 0.05; wait -= 0.05;
    if (wait > 0) continue;
    if (act(s, rng, slip)) wait = tap * (0.7 + rng() * 0.6); else wait = 0.1;
  }
  return s;
}
export function act(s, rng, slip) {
  const cs = s.customers.map((c, i) => ({ c, i })).filter(x => x.c && x.c.state !== 'out').sort((a, b) => a.c.patience - b.c.patience);
  // clear burnt, lift perfect food for the customer each plate is working on
  const plan = s.plates.map((p, k) => { const w = p.who && cs.find(x => x.c.uid === p.who); if (!w) p.who = null; return w; });
  s.plates.forEach((p, k) => { if (!plan[k] && !p.items.length) { const n = cs.find(x => !plan.includes(x)); if (n) { plan[k] = n; p.who = n.c.uid; } } });
  for (let i = 0; i < s.slots.length; i++) if (s.slots[i] && s.cookInfo(s.slots[i]).state === 'burnt') return s.tapSlot(i);
  const need = []; // cookable ids still wanted
  const at = (k, fn) => { if (s.active !== k) { s.selectPlate(k); return true; } return fn(); };
  for (let k = 0; k < s.plates.length; k++) {
    const p = s.plates[k];
    if (!plan[k]) { if (p.items.length) return at(k, () => s.tapBin()); continue; }
    const o = plan[k].c.order, r = s.check(o, p);
    if (r.ok) return at(k, () => s.serve(plan[k].i));
    const left = p.items.filter(q => !r.ticks.includes(q));
    const lack = o.items.filter((it, oi) => { if (r.ticks[oi]) return false; const j = left.findIndex(q => q.kind === it.kind && q.id === it.id && (it.kind !== 'grill' || q.glazes.every(g => it.glazes.includes(g)))); if (j < 0) return true; left.splice(j, 1); return false; });
    // lift ready food
    for (const it of o.items) {
      const id = it.kind === 'built' ? it.filling : it.kind === 'grill' ? it.id : null; if (!id) continue;
      const missing = it.kind === 'built' ? !p.items.some(q => q.kind === 'built' && q.filling) && !p.items.some(q => q.id === id) : lack.includes(it);
      if (!missing) continue;
      const j = s.slots.findIndex(f => f && f.id === id && (o.fussy ? ['perfect'] : ['perfect', 'charred']).includes(s.cookInfo(f).state));
      const old = s.slots.findIndex(f => o.fussy && f && f.id === id && s.cookInfo(f).state === 'charred');
      if (j >= 0) return at(k, () => s.tapSlot(j));
      if (old >= 0) return at(k, () => s.tapSlot(old));
    }
    const bad = o.fussy && p.items.find(q => s.charred(q)); if (bad) return at(k, () => { p.sel = bad; return s.tapBin(); });
    if (left.length) return at(k, () => { p.sel = left[0]; return s.tapBin(); });
    for (const [oi, it] of o.items.entries()) if (it.kind === 'grill' && it.glazes.length && !r.ticks[oi]) {
      const q = p.items.find(q => !r.ticks.includes(q) && q.id === it.id && q.glazes.length < it.glazes.length && q.glazes.every(g => it.glazes.includes(g))); 
      if (q) return at(k, () => { if (p.sel !== q) { p.sel = q; return true; } let g = it.glazes.find(g => !q.glazes.includes(g)); if (rng() < slip) g = s.pick(s.level.glazes); return s.tapGlaze(g); });
    }
    for (const it of lack) { if (it.kind === 'extra') return at(k, () => s.tapExtra(it.id)); if (it.kind === 'built') return at(k, () => s.tapBuilt(it.id)); }
    const b = p.items.find(q => q.kind === 'built' && q.parts.length < D.BUILT[q.id].parts.length);
    if (b) return at(k, () => s.tapPart(D.BUILT[b.id].parts.find(x => !b.parts.includes(x))));
  }
  for (const { c } of cs) { const k = plan.findIndex(x => x && x.c === c), p = s.plates[k];
    for (const it of c.order.items) { const id = it.kind === 'built' ? it.filling : it.kind === 'grill' ? it.id : null; if (!id) continue;
      if (it.kind === 'built' && p && p.items.some(q => (q.filling && q.filling.id === id) || q.id === id)) continue; need.push([id, p]); } }
  const have = {}; s.slots.forEach(f => f && (have[f.id] = (have[f.id] || 0) + 1)); s.plates.forEach(p => p.items.forEach(q => q.kind === 'grill' && !isFilling(q.id) && (have[q.id] = (have[q.id] || 0) + 1)));
  if (s.slots.includes(null)) for (const [id] of need) { if (have[id]) { have[id]--; continue; } return s.tapFood(id); }
  return false;
}
const bots = { expert: { tap: 0.4, slip: 0.0 }, good: { tap: 0.62, slip: 0.006 }, casual: { tap: 0.95, slip: 0.02 }, slow: { tap: 1.5, slip: 0.04 } };
const typical = i => ({ grill: i > 8 ? 2 : i > 3 ? 1 : 0, window: i > 6 ? 1 : 0, patience: i > 5 ? 1 : 0 });
const row = (L, ups, i) => Object.entries(bots).map(([n, b]) => {
  const rs = Array.from({ length: runs }, (_, k) => play(L, b, ups, k * 7 + 1 + i * 1000)); const pc = f => Math.round(100 * rs.filter(f).length / runs);
  const sc = rs.map(r => r.score).sort((a, b) => a - b);
  return `${n}: 3★${pc(r => r.result === 3)}% win${pc(r => r.result > 0)}% med${sc[runs >> 1]} ${Math.round(rs.reduce((a, r) => a + r.time, 0) / runs)}s`;
}).join(' | ');
if (cli) {
D.LEVELS.forEach((L, i) => { console.log(`${i + 1} none  ${row(L, {}, i)}`); if (i > 3) console.log(`${i + 1} upgr  ${row(L, typical(i), i)}`); });
console.log('Endless ' + row(D.ENDLESS, { grill: 2, window: 2, patience: 2, prep: 1 }, 50));
}
