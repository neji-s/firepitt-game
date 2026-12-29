// A bot that cooks ahead and plates for whoever is waiting. Shows the best scores a quick player could get.
import * as D from '../js/data.js';
import { Shift } from '../js/game.js';
function rnd(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function playAhead(level, tap, ups, seed, maxTime = 900) {
  const s = new Shift(level, ups, { rng: rnd(seed) }); let wait = 0, t = 0;
  while (!s.done && t < maxTime) { s.update(0.05); t += 0.05; wait -= 0.05; if (wait <= 0 && step(s)) wait = tap; }
  return { score: s.score, time: t, served: s.stats.served, stars: s.stars };
}
function step(s) {
  const L = s.level, cs = s.customers.map((c, i) => ({ c, i })).filter(x => x.c && x.c.state !== 'out').sort((a, b) => a.c.patience - b.c.patience);
  for (const { c, i } of cs) for (let k = 0; k < s.plates.length; k++) if (s.plates[k].items.length && s.check(c.order, s.plates[k]).ok) { if (k !== s.active) return s.selectPlate(k); return s.serve(i); }
  const p = s.plate, r = cs.length ? s.check(cs[0].c.order, p) : null, o = cs.length ? cs[0].c.order : null;
  for (let i = 0; i < s.slots.length; i++) { const f = s.slots[i]; if (!f) continue; const q = s.cookInfo(f).state; if (q === 'burnt' || (q === 'perfect' && p.items.length < 8)) return s.tapSlot(i); }
  if (o) for (const [j, it] of o.items.entries()) {
    if (r.ticks[j]) continue;
    if (it.kind === 'extra' && p.items.length < 9) return s.tapExtra(it.id);
    if (it.kind === 'grill') { const q = p.items.find(x => x.id === it.id && !r.ticks.includes(x) && x.glazes.length < it.glazes.length && x.glazes.every(g => it.glazes.includes(g))); if (q) { p.sel = q; return s.tapGlaze(it.glazes.find(g => !q.glazes.includes(g))); } }
    if (it.kind === 'built') { const b = p.items.find(x => x.kind === 'built' && x.id === it.id); if (!b && p.items.length < 9) return s.tapBuilt(it.id); if (b && b.parts.length < D.BUILT[it.id].parts.length) { p.sel = b; return s.tapPart(D.BUILT[it.id].parts.find(x => !b.parts.includes(x))); } }
  }
  if (p.items.length > 7) { p.sel = p.items.find(x => !r || !r.ticks.includes(x)) || null; return s.tapBin(); }
  if (s.slots.includes(null)) {
    const have = {}; s.slots.forEach(f => f && (have[f.id] = (have[f.id] || 0) + 1)); p.items.forEach(x => { if (x.kind === 'grill' && !x.glazes.length) have[x.id] = (have[x.id] || 0) + 1; });
    for (const { c } of cs) for (const it of c.order.items) { const id = it.kind === 'built' ? (p.items.some(x => x.filling && x.filling.id === it.filling) ? null : it.filling) : it.kind === 'grill' ? it.id : null; if (!id) continue; if (have[id]) { have[id]--; continue; } return s.tapFood(id); }
    if (!s.boss) { const pool = [...L.grill, ...(L.fillings || [])], id = pool.sort((a, b) => (have[a] || 0) - (have[b] || 0))[0]; if ((have[id] || 0) < Math.ceil(4 / pool.length)) return s.tapFood(id); }
  }
  return false;
}
