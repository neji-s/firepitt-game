// Original illustrations, all drawn in a 100x100 box with one chunky outline style.
import { GLAZES, BUILT } from './data.js';
const OL = '#1B0F0C', LW = 3.6;
const P = d => new Path2D(d);
const cache = {}; const path = d => cache[d] || (cache[d] = new Path2D(d));
const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function ramp(stops, v) { v = Math.max(0, Math.min(stops.length - 1, v)); const i = Math.min(stops.length - 2, Math.floor(v)); return mix(stops[i], stops[i + 1], v - i); }
const SKIN = ['#F6BFAE', '#C9752E', '#5B2E18', '#231512'], FISH = ['#C3D2D6', '#D99A4A', '#6A3B1E', '#241613'], BEEF = ['#D0404F', '#7D3A22', '#43211A', '#1E1311'], MUSH = ['#EFE2CE', '#B47A44', '#5E3820', '#231512'];

function fill(c, p, f) { c.fillStyle = f; c.fill(p); }
function line(c, p, s = OL, w = LW) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(p); }
function solid(c, d, f, { shade = .16, w = LW, dx = -5, dy = -7 } = {}) {
  const p = typeof d === 'string' ? path(d) : d; fill(c, p, f);
  if (shade) { c.save(); c.clip(p); const q = new Path2D(); q.rect(-50, -50, 200, 200); q.addPath(p, new DOMMatrix().translate(dx, dy)); c.fillStyle = `rgba(40,8,0,${shade})`; c.fill(q, 'evenodd'); c.restore(); }
  if (w) line(c, p, OL, w); return p;
}
const circ = (x, y, r, ry = r, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, r, ry, rot, 0, 7); return p; };
const rr = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const dots = (c, list, r, f) => { c.fillStyle = f; for (const [x, y, k = 1] of list) { c.beginPath(); c.arc(x, y, r * k, 0, 7); c.fill(); } };
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// one piece of meat: colour by cook look, grill marks, char spots, glaze
function meat(c, d, { look = 1, glazes = [], pal = SKIN, marks = null, seed = 7, shine = null, box = [8, 8, 84, 84] }) {
  const p = typeof d === 'string' ? path(d) : d; fill(c, p, ramp(pal, look)); c.save(); c.clip(p);
  const R = seeded(seed), [bx, by, bw, bh] = box, spot = (n, r, f) => { for (let i = 0; i < n; i++) { c.fillStyle = f; c.beginPath(); c.ellipse(bx + R() * bw, by + R() * bh, r * (.6 + R() * .8), r * (.4 + R() * .5), R() * 3, 0, 7); c.fill(); } };
  if (look < .5) { c.globalAlpha = 1 - look * 2; spot(7, 6, 'rgba(255,240,230,.55)'); c.globalAlpha = 1; }
  if (look > .55) { c.globalAlpha = Math.min(1, (look - .55) * 2); spot(7, 5, 'rgba(110,40,8,.35)'); c.globalAlpha = 1; }
  if (glazes.length) {
    glazes.forEach((g, i) => {
      const G = GLAZES[g]; c.save();
      if (glazes.length === 2) { const h = new Path2D(i ? 'M52 -10 L48 14 L55 32 L47 50 L55 68 L48 86 L52 110 L120 110 L120 -10Z' : 'M52 -10 L48 14 L55 32 L47 50 L55 68 L48 86 L52 110 L-20 110 L-20 -10Z'); c.clip(h); }
      c.fillStyle = G.bg; c.globalAlpha = .93; c.fillRect(-60, -60, 180, 180); c.globalAlpha = 1;
      spot(9, 6, G.hi); spot(9, 1.7, g === 'jerk' ? '#B4532A' : g === 'chermoula' ? '#BFD98A' : g === 'peri' ? '#7E0A1E' : g === 'huli' ? '#E9A23B' : g === 'carolina' ? '#7A4A10' : '#B4511F');
      c.restore();
    });
  }
  if (marks && look > .7) { c.strokeStyle = `rgba(45,16,6,${glazes.length ? .4 : Math.min(.75, (look - .7) * 2.2)})`; c.lineWidth = 4; c.lineCap = 'round'; for (const m of marks) { c.beginPath(); c.moveTo(m[0], m[1]); c.lineTo(m[2], m[3]); c.stroke(); } }
  if (look > 1.45) { c.globalAlpha = Math.min(1, (look - 1.45) * 1.6); spot(12, 9, '#1a0f0c'); c.globalAlpha = 1; }
  const q = new Path2D(); q.rect(-50, -50, 200, 200); q.addPath(p, new DOMMatrix().translate(-5, -7)); c.fillStyle = 'rgba(30,5,0,.2)'; c.fill(q, 'evenodd');
  c.restore();
  if (look < 2.3 && shine) line(c, path(shine), `rgba(255,255,255,${glazes.length ? .75 : .45})`, 4);
  line(c, p); if (look > 2.5) dots(c, [[.3, .45], [.6, .35], [.7, .6], [.45, .66]].map(([x, y]) => [bx + bw * x, by + bh * y]), 2, '#FF6A1A');
}
const bone = (c, x1, y1, x2, y2, w = 8) => { const p = new Path2D(); p.moveTo(x1, y1); p.lineTo(x2, y2); const a = Math.atan2(y2 - y1, x2 - x1), k = w * .62; const e = new Path2D(); e.addPath(circ(x2 + Math.cos(a + 1.2) * k, y2 + Math.sin(a + 1.2) * k, k)); e.addPath(circ(x2 + Math.cos(a - 1.2) * k, y2 + Math.sin(a - 1.2) * k, k)); line(c, p, OL, w + LW * 2); line(c, e, OL, LW * 2); line(c, p, '#FBF4EA', w); fill(c, e, '#FBF4EA'); };

function wing(c, x, y, s, rot, o, seed) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  meat(c, 'M-34 14 C-42 6 -38 -8 -26 -10 C-14 -12 -8 -2 0 0 C6 -14 16 -26 30 -24 C40 -22 42 -12 34 -6 C26 0 20 6 14 14 C6 24 -6 22 -14 18 C-22 16 -28 20 -34 14Z', { ...o, seed, box: [-36, -22, 72, 42], shine: 'M-28 -2 C-22 -5 -16 -3 -12 1 M16 -12 C20 -17 26 -18 30 -17' });
  c.restore();
}
const food = {
  wings(c, o) {
    const n = o.n || 3;
    if (n >= 3) wing(c, 62, 25, .92, .25, o, 11);
    wing(c, n >= 3 ? 36 : 54, n >= 3 ? 50 : 34, n >= 3 ? .92 : 1.12, n >= 3 ? -.12 : .1, o, 23); wing(c, n >= 3 ? 60 : 46, n >= 3 ? 76 : 70, n >= 3 ? .95 : 1.12, .12, o, 5);
  },
  quarter(c, o) {
    bone(c, 28, 76, 15, 88, 9);
    meat(c, 'M90 40 C94 18 72 8 54 15 C38 21 34 38 29 52 C25 62 19 70 24 77 C30 85 40 80 48 76 C66 70 86 64 90 40Z', { ...o, marks: [[50, 18, 78, 58], [66, 12, 90, 46], [36, 38, 56, 70]], shine: 'M44 34 C48 26 54 23 60 22' });
    line(c, path('M50 72 C44 62 46 52 54 46'), 'rgba(27,15,12,.45)', 3);
  },
  half(c, o) {
    bone(c, 72, 74, 88, 88, 8);
    meat(c, 'M8 46 C8 22 34 8 58 14 C80 18 94 36 90 54 C88 66 82 78 72 80 C64 82 60 74 50 76 C28 82 8 70 8 46Z', { ...o, marks: [[24, 20, 40, 72], [42, 14, 58, 70], [62, 16, 78, 74]], shine: 'M20 38 C24 28 34 23 42 22' });
    line(c, path('M50 76 C46 60 56 48 70 48 C80 48 86 54 86 62'), 'rgba(27,15,12,.55)', 3);
    line(c, path('M16 58 C24 48 38 50 40 60 C41 68 34 72 28 72'), 'rgba(27,15,12,.45)', 3);
  },
  whole(c, o) { // roast bird from the front: breast on top, drumsticks crossing below
    const g = o.glazes || [], left = { ...o, glazes: g.slice(0, 1) }, right = { ...o, glazes: g.slice(-1) };
    meat(c, 'M16 44 C4 46 0 58 6 66 C12 72 20 68 24 60Z', { ...left, seed: 3, box: [0, 44, 26, 28] }); meat(c, 'M84 44 C96 46 100 58 94 66 C88 72 80 68 76 60Z', { ...right, seed: 4, box: [74, 44, 26, 28] });
    meat(c, 'M50 5 C74 3 92 22 90 46 C89 68 74 82 50 82 C26 82 11 68 10 46 C8 22 26 3 50 5Z', { ...o, marks: [[28, 14, 24, 42], [72, 14, 76, 42]], shine: 'M22 34 C24 24 30 18 38 15' });
    line(c, path('M50 14 C49 26 49 36 50 48'), 'rgba(27,15,12,.55)', 3.2);
    bone(c, 45, 82, 36, 93, 7); bone(c, 55, 82, 64, 93, 7);
    meat(c, 'M14 56 C16 42 36 40 44 54 C49 64 52 76 47 84 C40 90 32 84 25 78 C17 72 12 66 14 56Z', { ...left, seed: 13, box: [12, 44, 38, 42], shine: 'M21 58 C22 53 27 50 31 50' });
    meat(c, 'M86 56 C84 42 64 40 56 54 C51 64 48 76 53 84 C60 90 68 84 75 78 C83 72 88 66 86 56Z', { ...right, seed: 17, box: [50, 44, 38, 42], shine: 'M64 55 C66 51 70 50 73 50' });
  },
  thigh(c, o) {
    meat(c, 'M12 32 C16 16 34 20 46 14 C60 7 84 10 91 26 C96 38 86 46 88 58 C90 75 78 87 62 83 C52 80 46 91 32 87 C15 83 5 70 12 56 C16 47 8 43 12 32Z', { ...o, marks: [[20, 30, 48, 82], [40, 20, 70, 80], [62, 14, 86, 62], [16, 64, 46, 20], [32, 82, 74, 18], [60, 80, 88, 40]], shine: 'M20 34 C22 27 29 27 35 26' });
  },
  tilapia(c, o) {
    meat(c, 'M4 50 C18 24 48 18 70 40 C78 36 88 28 95 26 C92 40 90 44 90 50 C90 58 93 66 96 76 C86 74 78 66 70 60 C48 82 18 76 4 50Z', { ...o, pal: FISH, marks: [[38, 26, 34, 74], [50, 28, 47, 74], [62, 32, 60, 70]], shine: 'M20 40 C26 34 32 32 36 31' });
    meat(c, 'M34 28 C42 14 56 16 62 32 C54 27 44 26 34 28Z', { ...o, pal: FISH, glazes: [] });
    line(c, path('M26 32 C32 42 32 58 26 68'), OL, 3); fill(c, circ(17, 45, 4.4), '#fff'); fill(c, circ(16.5, 45, 2.4), OL); line(c, circ(17, 45, 4.4), OL, 2);
  },
  f_chicken(c, o) {
    line(c, path('M6 90 L94 10'), OL, 8); line(c, path('M6 90 L94 10'), '#C99A5E', 3.5);
    [[27, 71], [50, 50], [73, 29]].forEach(([x, y], i) => { c.save(); c.translate(x - 50, y - 50); meat(c, i % 2 ? 'M34 40 C38 30 54 28 64 36 C70 44 68 60 60 66 C48 70 36 66 33 56 C31 50 31 46 34 40Z' : 'M35 36 C46 28 62 32 66 44 C68 56 60 68 48 68 C36 66 30 56 32 46Z', { ...o, seed: 5 + i, box: [30, 28, 40, 42], marks: [[42, 32, 52, 66], [54, 32, 62, 60]], shine: 'M40 42 C42 38 46 37 48 37' }); c.restore(); });
  },
  f_tilapia(c, o) {
    [[-10, -12], [10, 14]].forEach(([x, y], i) => { c.save(); c.translate(x, y); meat(c, 'M14 54 C18 38 40 32 60 34 C76 34 88 40 88 48 C86 58 72 64 54 66 C36 70 16 68 14 54Z', { ...o, pal: ['#F3E3DC', '#E3A95C', '#7A4623', '#241613'], seed: 4 + i, marks: [[34, 36, 30, 68], [50, 34, 47, 68], [66, 34, 64, 66]], shine: 'M24 48 C28 44 32 43 36 42' }); c.restore(); });
  },
  f_mushroom(c, o) {
    const pc = ramp(['#F7EEDF', '#D9AE78', '#7A4E2C', '#2a1a14'], o.look ?? 1);
    [[30, 34, 1], [70, 38, .92], [48, 68, 1.12]].forEach(([x, y, s], i) => { c.save(); c.translate(x, y); c.scale(s, s); solid(c, 'M-9 4 C-8 14 -10 20 -8 23 C-4 27 5 27 9 23 C10 19 8 13 9 4Z', pc); meat(c, 'M-26 7 C-28 -12 -14 -24 0 -24 C15 -24 28 -12 26 7 C14 12 -14 12 -26 7Z', { ...o, pal: MUSH, seed: 9 + i, box: [-26, -24, 52, 34], marks: [[-10, -22, -12, 8], [4, -24, 4, 8]], shine: 'M-17 -6 C-15 -12 -11 -15 -7 -16' }); c.restore(); });
  },
  lamb(c, o) {
    [[-14, 4, -.12], [14, 0, .1]].forEach(([x, y, r], i) => { c.save(); c.translate(50 + x, 50 + y); c.rotate(r); c.translate(-50, -50); bone(c, 52, 52, 66, 10, 7); meat(c, 'M28 62 C24 46 38 34 52 38 C66 40 74 54 70 70 C66 86 44 92 34 82 C30 78 29 70 28 62Z', { ...o, pal: ['#D9596A', '#94502B', '#4a261b', '#1E1311'], seed: 3 + i, box: [26, 38, 46, 48], marks: [[38, 42, 50, 86], [52, 38, 64, 80]], shine: 'M36 56 C37 50 41 47 45 46' }); line(c, path('M66 52 C70 60 70 72 62 80'), '#F3DDB8', 5); c.restore(); });
  },
  sirloin(c, o) {
    solid(c, 'M12 34 C24 12 62 8 82 24 C96 36 92 58 76 66 C62 72 60 84 44 86 C24 88 8 72 8 54 C8 46 9 40 12 34Z', ramp(['#FBEBD2', '#F0CB8B', '#8a5a34', '#2b1b15'], o.look ?? 1));
    meat(c, 'M20 40 C30 22 60 18 76 30 C86 40 82 52 70 58 C56 64 54 76 42 78 C26 78 16 66 16 54 C16 48 17 44 20 40Z', { ...o, pal: BEEF, marks: [[24, 34, 52, 74], [40, 24, 66, 62], [58, 22, 82, 52]], shine: 'M26 44 C30 36 36 32 42 31' });
  },
  wagyu(c, o) {
    meat(c, 'M10 36 C12 20 34 14 54 16 C78 16 92 28 90 48 C90 66 76 82 52 84 C28 86 8 72 8 54Z', { ...o, pal: ['#E77A7F', '#99492F', '#4a261b', '#1E1311'], marks: null, shine: null });
    c.save(); c.clip(path('M10 36 C12 20 34 14 54 16 C78 16 92 28 90 48 C90 66 76 82 52 84 C28 86 8 72 8 54Z')); line(c, path('M14 44 C24 36 30 46 40 38 C50 30 58 40 70 30 M20 62 C30 52 40 62 48 54 C58 46 70 56 86 46 M30 78 C40 70 52 76 62 68 C70 62 76 66 80 62 M34 24 C38 30 34 34 40 38 M58 38 C56 46 60 48 58 54 M46 56 C44 64 50 66 48 74'), ramp(['#FFF1EA', '#F3D3A4', '#7a4a30', '#2b1b15'], o.look ?? 1), 3.2); c.restore();
    line(c, path('M70 26 L78 -2'), OL, 3); solid(c, 'M78 -1 L98 4 L94 16 L74 11Z', '#FFB22E', { shade: 0, w: 3 });
  },

  // ---- sides ----
  fries(c) {
    const R = seeded(5); for (let i = 0; i < 11; i++) { c.save(); c.translate(22 + i * 5.6, 56); c.rotate((i - 5) * .055 + (R() - .5) * .12); const h = 34 + R() * 14; const p = rr(-4, -h, 8, h + 10, 2); fill(c, p, i % 2 ? '#FFC94D' : '#F2AE34'); line(c, p, OL, 2.6); c.restore(); }
    solid(c, 'M16 46 C36 58 64 58 84 46 L77 90 C76 94 74 95 70 95 L30 95 C26 95 24 94 23 90Z', '#E3173A');
    fill(c, path('M50 64 C58 72 60 76 56 83 C54 88 46 88 44 83 C41 77 46 74 50 64Z'), '#FBF4EA');
  },
  bowl(c, col = '#FBF4EA') { solid(c, 'M8 52 L92 52 C92 76 76 92 62 92 L38 92 C24 92 8 76 8 52Z', col); line(c, path('M20 64 C24 76 32 83 40 85'), 'rgba(255,255,255,.7)', 4); },
  mound(c, col, d = 'M12 53 C12 28 34 16 50 18 C70 16 88 30 88 53Z') { return solid(c, d, col, { shade: .12 }); },
  grains(c, n, area, cols, seed = 3, l = 3) { const R = seeded(seed); for (let i = 0; i < n; i++) { const a = R() * 3.14, r = Math.sqrt(R()), x = 50 + Math.cos(a) * r * area[0], y = 51 - Math.sin(a) * r * area[1], t = R() * 3; c.strokeStyle = cols[i % cols.length]; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); c.stroke(); } },
  rice(c) { food.mound(c, '#F4B64A'); food.grains(c, 46, [33, 28], ['#FFE3A0', '#FFF2CF', '#D98A24', '#E3173A', '#4F8A45'], 3); food.bowl(c, '#7E0A1E'); },
  slaw(c) {
    food.mound(c, '#E9DDBB'); c.save(); c.clip(path('M12 53 C12 28 34 16 50 18 C70 16 88 30 88 53Z')); const R = seeded(8); ['#8E4A86', '#C7D98C', '#F08A3C', '#F7F0D6', '#8E4A86', '#C7D98C', '#F7F0D6', '#F08A3C', '#3a2018', '#8E4A86', '#F7F0D6', '#C7D98C', '#3a2018', '#F08A3C'].forEach(k => { const x = 14 + R() * 62, y = 24 + R() * 26; c.strokeStyle = k; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y - 12 + R() * 20, x + 18, y + R() * 8 - 4); c.stroke(); }); c.restore(); line(c, path('M12 53 C12 28 34 16 50 18 C70 16 88 30 88 53Z')); food.bowl(c, '#2E5A34');
  },
  corn(c) {
    [[-15, 8, -.5], [15, 6, -.5]].forEach(([x, y, r]) => { c.save(); c.translate(50 + x, 48 + y); c.rotate(r + .1); const p = rr(-14, -40, 28, 74, 13); fill(c, p, '#FFC531'); c.save(); c.clip(p); for (let i = -3; i < 7; i++) for (let j = -1; j < 2; j++) { c.strokeStyle = '#D98A1A'; c.lineWidth = 1.8; c.strokeRect(j * 9 - 4.5, i * 9 - 14, 9, 9); } c.fillStyle = 'rgba(60,20,5,.55)'; [[-8, -20], [6, -6], [-4, 12], [9, 20], [2, -30]].forEach(d => { c.beginPath(); c.ellipse(d[0], d[1], 5, 3, .4, 0, 7); c.fill(); }); dots(c, [[-6, -10], [7, -20], [0, 2], [-9, 22], [5, 12]], 2, '#E3173A'); c.restore(); line(c, p); solid(c, rr(-5, 32, 10, 16, 4), '#C99A5E', { shade: 0 }); c.restore(); });
  },
  leaf(c, x, y, s, r, col) { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); solid(c, 'M0 18 C-20 14 -22 -2 -12 -8 C-14 -20 2 -24 6 -16 C18 -18 24 -4 14 4 C16 14 8 18 0 18Z', col, { shade: .12, w: 3 }); line(c, path('M0 16 C0 4 0 -4 2 -12'), 'rgba(255,255,255,.5)', 2.2); c.restore(); },
  salad(c) { [[24, 42, 1, -.7, '#5E9A3E'], [50, 30, 1.1, 0, '#86BD4F'], [76, 42, 1, .7, '#5E9A3E'], [38, 46, .8, -.2, '#A9D46A'], [62, 46, .8, .3, '#4F8A45']].forEach(a => food.leaf(c, ...a)); solid(c, circ(40, 45, 8), '#E3173A', { w: 3 }); solid(c, circ(66, 40, 8), '#E3173A', { w: 3 }); food.cuke(c, 53, 48, 9); food.bowl(c, '#C99A5E'); },
  cuke(c, x, y, r) { solid(c, circ(x, y, r), '#3E7A38', { shade: 0, w: 3 }); fill(c, circ(x, y, r * .72), '#D5EBA8'); dots(c, [[x - r * .3, y - r * .1], [x + r * .3, y - r * .1], [x, y + r * .35]], r * .11, '#8DB55A'); },
  mac(c) {
    solid(c, rr(6, 42, 88, 46, 14), '#C4102E'); const p = circ(50, 44, 40, 20); fill(c, p, '#FFB22E'); c.save(); c.clip(p); const R = seeded(14); for (let i = 0; i < 17; i++) { const x = 14 + R() * 70, y = 28 + R() * 32, a = R() * 6; c.lineCap = 'butt'; for (const [w, k] of [[9, '#C97812'], [5.5, '#FFD873']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.arc(x, y, 6, a, a + 3.4); c.stroke(); } } dots(c, [[30, 40], [60, 36], [70, 50], [45, 54]], 3.4, 'rgba(110,45,8,.7)'); c.restore(); line(c, p); line(c, path('M2 58 L8 58 M92 58 L98 58'), OL, 7);
  },
  hasselback(c) {
    [[50, 33, 1], [46, 68, 1.08]].forEach(([x, y, s]) => { c.save(); c.translate(x, y); c.scale(s, s); const p = path('M-40 4 C-40 -14 -20 -20 2 -20 C26 -20 42 -10 40 5 C38 18 18 20 -2 20 C-24 20 -39 16 -40 4Z'); fill(c, p, '#E0A040'); c.save(); c.clip(p); for (let i = -4; i < 6; i++) { line(c, path(`M${i * 8 - 2} -22 C${i * 8 + 5} -8 ${i * 8 + 5} 4 ${i * 8} 14`), '#7A3F12', 3); line(c, path(`M${i * 8 + 2} -20 C${i * 8 + 9} -8 ${i * 8 + 9} 4 ${i * 8 + 4} 10`), '#FFE0A0', 2.4); } dots(c, [[-20, -4], [-4, 4], [12, -6], [26, 4], [-28, 6]], 2.2, '#2E5A34'); c.restore(); line(c, p); c.restore(); });
  },
  // ---- dips ----
  pot(c, col, top) { solid(c, 'M12 40 L88 40 L80 82 C79 88 76 90 70 90 L30 90 C24 90 21 88 20 82Z', '#D7DBDD'); line(c, path('M26 52 L30 78 M38 54 L40 80'), '#fff', 3.5); solid(c, circ(50, 40, 39, 17), '#EEF1F2', { shade: 0 }); solid(c, circ(50, 40, 31, 12), col, { shade: 0, w: 2.6 }); top(c); },
  d_mayo(c) { food.pot(c, '#FFD9A8', () => { line(c, path('M30 41 C38 33 46 48 54 39 C60 33 66 38 70 41'), '#E3173A', 4); solid(c, 'M50 4 C60 14 62 20 58 28 C55 33 45 33 42 28 C38 20 46 17 50 4Z', '#FF6A1A', { w: 3 }); }); },
  d_garlic(c) { food.pot(c, '#FFFDF2', () => { solid(c, 'M50 2 C51 10 66 12 67 25 C67 35 58 38 50 38 C42 38 33 35 33 25 C34 12 49 10 50 2Z', '#F6EDE2', { w: 3 }); line(c, path('M50 12 C44 20 44 30 47 37 M50 12 C56 20 56 30 53 37'), '#B79CB0', 2.4); }); },
  d_ketchup(c) { food.pot(c, '#C4102E', () => { solid(c, circ(50, 23, 15), '#E3173A', { w: 3 }); solid(c, 'M50 13 L40 7 L47 6 L50 1 L53 6 L61 7Z', '#4F8A45', { shade: 0, w: 2.6 }); line(c, path('M41 22 C41 18 43 16 45 15'), 'rgba(255,255,255,.7)', 3); }); },
  d_gravy(c) { food.pot(c, '#6B3416', () => { line(c, path('M34 40 C42 36 50 44 62 39'), '#A9683A', 4); [[40, 24, -.4], [60, 24, .4]].forEach(([x, y, r]) => { c.save(); c.translate(x, y); c.rotate(r); solid(c, 'M0 -15 C9 -5 10 10 0 12 C-10 10 -9 -5 0 -15Z', '#E9C58B', { w: 3 }); c.restore(); }); }); },
  // ---- desserts ----
  smores(c) {
    solid(c, 'M16 44 L84 44 L76 90 C75 94 72 95 68 95 L32 95 C28 95 25 94 24 90Z', '#5A2C15'); fill(c, path('M21 62 L79 62 L77 74 L23 74Z'), '#D9A35C'); line(c, path('M16 44 L84 44 L76 90 C75 94 72 95 68 95 L32 95 C28 95 25 94 24 90Z'));
    [[31, 36, -.15], [69, 36, .15], [50, 24, 0]].forEach(([x, y, r]) => { c.save(); c.translate(x, y); c.rotate(r); const p = rr(-17, -15, 34, 31, 10); fill(c, p, '#FFF6EA'); c.save(); c.clip(p); c.fillStyle = '#C98A48'; c.fillRect(-20, -18, 40, 11); c.fillStyle = '#6E3614'; c.fillRect(-20, -18, 40, 6); c.restore(); line(c, p); c.restore(); });
    solid(c, 'M66 8 L92 -1 L97 18 L72 26Z', '#D9A35C', { w: 3 }); dots(c, [[78, 11], [88, 9], [82, 18]], 1.7, '#7A4A18');
  },
  cheesecake(c) {
    solid(c, 'M8 54 L92 40 L92 78 L8 86Z', '#FBE3A6'); fill(c, path('M9 76 L91 68 L91 77 L9 85Z'), '#C08A45'); line(c, path('M8 54 L92 40 L92 78 L8 86Z'));
    solid(c, 'M8 54 C10 48 58 14 66 14 C78 14 92 26 92 40Z', '#6A3112', { shade: 0 }); dots(c, [[50, 38, 1.6], [66, 26, 2], [74, 36, 1.4], [34, 46, 1.2]], 4, '#33170c'); line(c, path('M30 44 C42 34 54 26 62 22'), '#C77A35', 4);
  },
  // ---- drinks ----
  bottle(c) { solid(c, 'M40 6 L60 6 L60 26 C60 34 72 38 72 50 L72 88 C72 94 69 96 64 96 L36 96 C31 96 28 94 28 88 L28 50 C28 38 40 34 40 26Z', '#7A3B1C'); solid(c, rr(37, 2, 26, 11, 3), '#E3173A', { shade: 0 }); const p = rr(28, 54, 44, 24, 0); fill(c, p, '#FBF4EA'); line(c, p, OL, 2.6); fill(c, circ(50, 66, 8), '#FF6A1A'); line(c, path('M36 48 C37 44 40 42 42 40'), 'rgba(255,255,255,.7)', 4); },
  can(c) { solid(c, 'M24 16 L30 8 L70 8 L76 16 L76 86 L70 94 L30 94 L24 86Z', '#FF8A2A'); fill(c, circ(50, 56, 19), '#FBF4EA'); fill(c, path('M50 40 C60 52 64 57 60 65 C56 72 44 72 40 65 C36 56 45 52 50 40Z'), '#7E0A1E'); solid(c, circ(50, 13, 23, 6), '#DfE3E5', { shade: 0, w: 3 }); line(c, path('M46 13 L56 13'), OL, 3.4); line(c, path('M33 26 L33 48'), 'rgba(255,255,255,.75)', 5); line(c, path('M24 16 L30 8 L70 8 L76 16 L76 86 L70 94 L30 94 L24 86Z')); },
  water(c) { solid(c, 'M40 12 L60 12 L60 22 C60 28 72 32 72 42 L70 54 L72 66 L72 88 C72 94 69 96 64 96 L36 96 C31 96 28 94 28 88 L28 66 L30 54 L28 42 C28 32 40 28 40 22Z', '#BFE4F2'); solid(c, rr(37, 3, 26, 11, 3), '#2F7FB0', { shade: 0 }); fill(c, path('M30 48 L70 48 L70 70 L30 70Z'), '#fff'); fill(c, path('M50 50 C56 58 57 60 55 65 C53 69 47 69 45 65 C43 60 46 57 50 50Z'), '#2F7FB0'); line(c, path('M36 38 C37 34 40 32 42 31 M34 76 L34 86'), '#fff', 4); },
  // ---- parts ----
  gem(c) { food.leaf(c, 34, 50, 1.7, -.4, '#7DB84A'); food.leaf(c, 64, 50, 1.8, .35, '#A5D367'); },
  onion(c) { [[36, 40, 24], [64, 62, 25]].forEach(([x, y, r]) => { for (const [k, w] of [[r, 9], [r * .58, 6]]) { line(c, circ(x, y, k, k * .8), OL, w + 4); line(c, circ(x, y, k, k * .8), '#9A4A86', w); line(c, circ(x, y, k - 1.5, k * .8 - 1.5), '#F6E6F1', w - 3.5); } }); },
  mayo(c) { food.squeeze(c, '#FFE9C4', '#E3173A'); }, dressing(c) { food.squeeze(c, '#D7E08A', '#2E5A34'); },
  squeeze(c, col, cap) { solid(c, 'M46 4 L54 4 L58 28 L42 28Z', cap, { shade: 0 }); solid(c, rr(32, 26, 36, 12, 4), cap, { shade: 0 }); solid(c, rr(26, 38, 48, 56, 11), col); solid(c, 'M50 50 C60 62 62 68 57 76 C54 81 46 81 43 76 C38 68 45 64 50 50Z', cap, { shade: 0, w: 0 }); line(c, path('M34 48 L34 76'), 'rgba(255,255,255,.8)', 4); },
  tomato(c) { [[34, 38], [66, 42], [48, 70]].forEach(([x, y]) => { solid(c, circ(x, y, 18), '#E3173A'); fill(c, circ(x, y, 12), '#FF7A5E'); dots(c, [[x - 5, y - 3], [x + 5, y - 3], [x, y + 5]], 2.6, '#FFE3A0'); }); },
  cucumber(c) { food.cuke(c, 34, 38, 23); food.cuke(c, 64, 62, 25); },
  onionsalad(c) { food.leaf(c, 28, 56, 1.1, -.6, '#5E9A3E'); food.leaf(c, 74, 56, 1.1, .6, '#5E9A3E'); [[40, 44, 17], [62, 48, 17], [50, 64, 18]].forEach(([x, y, r]) => { line(c, circ(x, y, r, r * .75), OL, 9); line(c, circ(x, y, r, r * .75), '#C2589F', 5); line(c, circ(x, y, r - 1.5, r * .75 - 1.5), '#F9DDF0', 2); }); dots(c, [[30, 40], [52, 50], [70, 38], [44, 72], [64, 66]], 2.6, '#4F8A45'); },
};

// ---- built dishes: drawn from whatever has been added so far ----
const FC = { f_chicken: SKIN, f_tilapia: ['#F3E3DC', '#E3A95C', '#7A4623', '#241613'], f_mushroom: MUSH };
function chunks(c, f, pts, s = 1) {
  const pal = FC[f.id], look = f.look ?? 1;
  pts.forEach(([x, y, r = 0], i) => {
    c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); const o = { look, pal, seed: 6 + i, box: [-14, -10, 28, 20] };
    if (f.id === 'f_mushroom') { solid(c, 'M-4 0 L-4 11 C-3 14 4 14 5 11 L5 0Z', '#EFD6AE', { w: 2.6 }); meat(c, 'M-14 3 C-15 -8 -6 -12 0 -12 C8 -12 15 -7 14 3 C6 6 -8 6 -14 3Z', o); }
    else if (f.id === 'f_tilapia') { meat(c, 'M-17 0 C-14 -9 4 -10 17 -4 C18 5 6 9 -6 9 C-14 8 -18 5 -17 0Z', o); line(c, path('M-6 -6 L-8 6 M3 -6 L2 6'), 'rgba(60,20,5,.55)', 2.4); }
    else { meat(c, 'M-12 -8 C-4 -13 9 -11 13 -4 C15 5 8 12 -1 11 C-11 11 -15 2 -12 -8Z', o); line(c, path('M-4 -9 L-1 9'), 'rgba(60,20,5,.5)', 2.8); }
    c.restore();
  });
}
const lett = (c, y, x0, x1) => { let d = `M${x0} ${y}`; const n = 6, w = (x1 - x0) / n; for (let i = 0; i < n; i++) d += ` q${w / 2} ${i % 2 ? 13 : 9} ${w} 0`; solid(c, d + ` L${x1 - 4} ${y - 6} L${x0 + 4} ${y - 6}Z`, '#86BD4F', { shade: 0, w: 2.8 }); };
const oni = (c, y, xs) => xs.forEach(x => { line(c, circ(x, y, 9, 3), OL, 6); line(c, circ(x, y, 9, 3), '#D98BC2', 3); });
const drip = (c, d, col = '#FFF3DC') => { line(c, path(d), OL, 8.5); line(c, path(d), col, 5); };
export const built = {
  burger(c, { parts, filling, done }) {
    const has = p => parts.includes(p); solid(c, 'M12 76 L88 76 C89 88 82 93 72 93 L28 93 C18 93 11 88 12 76Z', '#D98A3A'); fill(c, path('M14 77 L86 77 L86 80 L14 80Z'), '#FFE3A8');
    if (has('gem')) lett(c, 71, 8, 92); if (filling) chunks(c, filling, [[25, 62], [50, 61], [75, 62]], 1.05); if (has('onion')) oni(c, 51, [30, 52, 73]); if (has('mayo')) drip(c, 'M20 49 L80 49 M34 50 L34 57 M62 50 L62 60');
    const y = done ? 0 : -8; c.save(); c.translate(done ? 0 : 0, y); solid(c, 'M12 46 C10 20 30 10 50 10 C70 10 90 20 88 46 C76 50 24 50 12 46Z', '#D98A3A'); line(c, path('M22 32 C26 22 34 18 42 17'), 'rgba(255,255,255,.55)', 4); [[38, 26], [52, 20], [66, 27], [58, 35], [76, 37], [30, 38]].forEach(([x, q]) => fill(c, circ(x, q, 3.2, 1.9, .5), '#FFF0CC')); c.restore();
  },
  pocket(c, { parts, filling }) {
    const has = p => parts.includes(p);
    solid(c, 'M12 44 C20 14 80 14 88 44 L84 56 L16 56Z', '#C98238'); // back of the pocket
    if (has('gem')) { food.leaf(c, 24, 38, .95, -.5, '#7DB84A'); food.leaf(c, 76, 38, .95, .5, '#A5D367'); food.leaf(c, 50, 30, .9, 0, '#86BD4F'); }
    if (filling) chunks(c, filling, [[34, 40, -.3], [62, 38, .3], [49, 32]], 1.05); if (has('onion')) oni(c, 46, [32, 54, 72]); if (has('mayo')) drip(c, 'M28 36 C36 28 42 46 50 36 C58 28 64 44 72 36');
    solid(c, 'M5 44 C30 56 70 56 95 44 C97 48 96 52 93 56 L60 93 C55 99 45 99 40 93 L7 56 C4 52 3 48 5 44Z', '#E8AE5C'); solid(c, 'M95 44 C97 48 96 52 93 56 L60 93 C55 99 48 98 44 96 C54 84 70 62 80 49 C86 48 91 46 95 44Z', '#D3923F', { shade: .1, w: 3 }); line(c, path('M18 58 C28 62 40 64 56 62 M28 70 C36 73 44 74 50 72 M38 82 C41 84 44 84 46 83'), '#B4702A', 3.2); dots(c, [[30, 63], [46, 68], [40, 77], [62, 58]], 3, '#8A4A18'); line(c, path('M13 53 C18 55 22 56 27 57'), 'rgba(255,255,255,.6)', 3.5);
  },
  blanket(c, { parts, filling, done }) {
    const has = p => parts.includes(p); c.save(); c.translate(50, 50); c.rotate(-.18); c.translate(-50, -50);
    solid(c, 'M4 50 C4 24 26 12 50 12 C76 12 96 26 96 50 C96 74 76 88 50 88 C24 88 4 76 4 50Z', '#F0CD93'); dots(c, [[20, 34], [80, 34], [76, 70], [22, 68], [50, 18], [48, 82]], 4, '#B87A3A');
    if (has('gem')) { food.leaf(c, 30, 48, 1, -1.2, '#7DB84A'); food.leaf(c, 70, 48, 1, 1.2, '#A5D367'); food.leaf(c, 50, 40, 1, 0, '#86BD4F'); } if (filling) chunks(c, filling, [[30, 50], [52, 46], [73, 52]], 1.05); if (has('onion')) oni(c, 54, [36, 60]); if (has('mayo')) drip(c, 'M22 44 C30 58 36 40 44 54 C52 62 58 40 66 54 C70 60 76 50 80 48');
    if (done || parts.length === 3 && filling) { solid(c, 'M6 58 C24 74 40 56 58 64 C74 70 86 66 95 56 C94 78 74 89 50 89 C26 89 8 78 6 58Z', '#E3B878'); dots(c, [[30, 76], [54, 78], [74, 74]], 4, '#A9682C'); solid(c, 'M5 40 C22 18 40 28 52 22 C70 16 86 22 94 38 C86 20 70 11 50 11 C26 11 8 22 5 40Z', '#E3B878', { w: 3 }); } c.restore();
  },
  firerice(c, { parts, filling }) {
    food.mound(c, '#F4B64A', 'M10 53 C12 34 32 26 50 27 C70 26 88 36 90 53Z'); food.grains(c, 40, [35, 20], ['#FFE3A0', '#FFF2CF', '#D98A24', '#E3173A'], 5); if (filling) chunks(c, filling, [[32, 40, -.2], [56, 31, .1], [44, 49, .2]], 1.1); if (parts.includes('onionsalad')) { c.save(); c.translate(54, 16); c.scale(.42, .42); food.onionsalad(c); c.restore(); } food.bowl(c, '#E3173A'); fill(c, path('M50 62 C57 70 59 74 55 81 C53 85 47 85 45 81 C41 75 47 72 50 62Z'), '#FFB22E');
  },
  green(c, { parts, filling }) {
    const has = p => parts.includes(p); [[22, 42, 1, -.8, '#5E9A3E'], [42, 32, 1.05, -.2, '#86BD4F'], [64, 32, 1.05, .3, '#A9D46A'], [80, 44, .95, .8, '#5E9A3E'], [52, 46, 1, 0, '#86BD4F']].forEach(a => food.leaf(c, ...a));
    if (has('cucumber')) { food.cuke(c, 24, 46, 9); food.cuke(c, 72, 34, 9); } if (has('tomato')) { solid(c, circ(38, 28, 8), '#E3173A', { w: 3 }); solid(c, circ(78, 48, 8), '#E3173A', { w: 3 }); } if (filling) chunks(c, filling, [[40, 44, -.2], [60, 46, .3], [55, 31]], .95); if (has('onion')) oni(c, 38, [30, 66]); if (has('dressing')) drip(c, 'M28 36 C34 46 42 28 48 40 C54 50 62 28 72 42', '#EDF0A6'); food.bowl(c, '#2E5A34'); fill(c, path('M50 62 C64 64 64 82 50 84 C36 82 36 64 50 62Z'), '#A9D46A'); line(c, path('M50 66 L50 82'), '#2E5A34', 3);
  },
};

// ---- glaze symbols (white shapes, so they read without colour) ----
const SYM = {
  chermoula: c => { solid(c, 'M50 88 C18 76 16 38 50 10 C84 38 82 76 50 88Z', '#D7EBB0', { shade: 0 }); line(c, path('M50 24 L50 94 M50 46 L36 36 M50 46 L64 36 M50 64 L34 54 M50 64 L66 54'), OL, 4); },
  coconut: c => { solid(c, circ(50, 50, 40), '#6A3B1E', { shade: 0 }); solid(c, circ(50, 50, 30), '#FFFDF5', { shade: 0, w: 3 }); fill(c, circ(50, 53, 17), '#E5D6BE'); },
  huli: c => { solid(c, 'M50 32 C30 6 24 12 34 34 M50 32 C44 0 56 0 50 32 M50 32 C70 6 76 12 66 34Z', '#8BC34A', { shade: 0 }); solid(c, circ(50, 62, 25, 32), '#FFC531', { shade: 0 }); line(c, path('M32 48 L62 88 M44 34 L74 72 M68 48 L38 88 M56 34 L26 72'), '#B8720F', 3.4); line(c, circ(50, 62, 25, 32)); },
  carolina: c => { solid(c, 'M50 6 L62 36 L95 38 L69 58 L78 91 L50 72 L22 91 L31 58 L5 38 L38 36Z', '#FFF0B8', { shade: 0 }); },
  peri: c => { solid(c, 'M66 24 C84 40 74 76 22 90 C40 72 38 54 44 38 C48 26 58 18 66 24Z', '#FFD9C9', { shade: 0 }); solid(c, 'M52 30 C56 14 72 14 78 28 C70 34 60 36 52 30Z', '#6FB04A', { shade: 0 }); line(c, path('M66 18 C68 10 74 6 80 6'), OL, 6); },
  jerk: c => { solid(c, 'M50 6 C56 24 84 36 80 64 C78 84 64 94 50 94 C36 94 22 84 20 64 C18 48 30 44 32 28 C40 34 42 38 44 42 C50 32 52 20 50 6Z', '#FF6A1A', { shade: 0 }); solid(c, 'M50 50 C56 60 66 66 62 78 C60 86 40 86 38 78 C35 68 48 64 50 50Z', '#FFE08A', { shade: 0, w: 3 }); },
};
export const glazePot = (c, g) => { const G = GLAZES[g]; solid(c, 'M8 34 L92 34 L84 84 C83 91 79 94 72 94 L28 94 C21 94 17 91 16 84Z', G.bg); line(c, path('M20 48 L25 80'), G.hi, 5); solid(c, circ(50, 32, 43, 19), '#D7DBDD', { shade: 0 }); solid(c, circ(50, 32, 35, 13), G.hi, { shade: 0, w: 3 }); c.save(); c.translate(27, 40); c.scale(.46, .46); SYM[g](c); c.restore(); };
export const glazeIcon = (c, g) => { const G = GLAZES[g]; solid(c, circ(50, 50, 46), G.bg, { shade: 0, w: 5 }); line(c, circ(50, 50, 40), G.hi, 5); c.save(); c.translate(22, 21); c.scale(.56, .56); SYM[g](c); c.restore(); };

export function drawFood(c, id, o = {}) {
  if (id in BUILT) return built[id](c, { parts: o.parts || BUILT[id].parts, filling: o.filling === undefined ? { id: 'f_chicken', look: 1 } : o.filling, done: o.done ?? true });
  food[id](c, { look: 1, glazes: [], ...o });
}
export const star = (c, on = true) => solid(c, 'M50 5 L63 35 L96 38 L71 60 L79 93 L50 75 L21 93 L29 60 L4 38 L37 35Z', on ? '#FFB22E' : '#B9A696', { shade: on ? .12 : 0, w: 5 });
export const coin = c => { solid(c, circ(50, 50, 43), '#FFB22E', { w: 5 }); line(c, circ(50, 50, 31), '#C77A12', 4); fill(c, path('M50 22 C62 38 68 46 63 62 C60 74 40 74 37 62 C33 48 46 42 50 22Z'), '#E3173A'); };
export const bin = c => { solid(c, 'M20 30 L80 30 L73 90 C72 94 70 95 66 95 L34 95 C30 95 28 94 27 90Z', '#8C9498'); line(c, path('M38 44 L41 82 M50 44 L50 82 M62 44 L59 82'), OL, 4); solid(c, rr(12, 18, 76, 13, 5), '#B4BBBE'); solid(c, rr(38, 7, 24, 12, 4), '#B4BBBE', { shade: 0 }); };

// ---- customers: a bust in a 100x100 box, feet of the drawing at y=100 ----
const SKINS = ['#F7D2B4', '#EDB98D', '#D69A66', '#B87343', '#8D5230', '#5F3520'], HAIRC = ['#1f1412', '#3A2016', '#6B3A1C', '#A85A24', '#D9A24A', '#8C8580'], TOPS = ['#E3173A', '#2E5A34', '#D6A13A', '#51203B', '#2F6F8F', '#FF6A1A', '#FBF4EA', '#33475B'];
// ---- special guests, with the same five moods as everyone else ----
function eyes(c, mood, xs, y, r = 5) {
  for (const x of xs) if (mood === 'love') line(c, path(`M${x - 6} ${y + 2} Q${x} ${y - 7} ${x + 6} ${y + 2}`), OL, 3.8); else { fill(c, circ(x, y, r, mood === 'happy' ? r * 1.12 : r), OL); fill(c, circ(x + 1.6, y - 2, 1.7), '#fff'); }
  const [l, r2] = xs; if (mood === 'cross' || mood === 'angry') line(c, path(`M${l - 6} ${y - 12} L${l + 6} ${y - 6} M${r2 + 6} ${y - 12} L${r2 - 6} ${y - 6}`), OL, 3.4);
}
function snout(c, mood, y) { // nose and mouth for the dogs
  if (mood === 'love' || mood === 'happy') { solid(c, `M44 ${y + 9} L56 ${y + 9} C57 ${y + (mood === 'love' ? 23 : 18)} 43 ${y + (mood === 'love' ? 23 : 18)} 44 ${y + 9}Z`, '#FF8A80', { shade: 0, w: 2.8 }); }
  const m = mood === 'cross' || mood === 'angry' ? `M40 ${y + 14} Q45 ${y + 7} 50 ${y + 10} Q55 ${y + 7} 60 ${y + 14}` : `M39 ${y + 8} Q45 ${y + 14} 50 ${y + 8} Q55 ${y + 14} 61 ${y + 8}`; line(c, path(`M50 ${y} L50 ${y + 8}`), OL, 3); line(c, path(m), OL, 3.2);
  if (mood === 'angry') fill(c, path(`M43 ${y + 11} L46 ${y + 17} L48 ${y + 10}Z M57 ${y + 11} L54 ${y + 17} L52 ${y + 10}Z`), '#fff');
  solid(c, `M42 ${y - 4} C44 ${y - 8} 56 ${y - 8} 58 ${y - 4} C58 ${y + 2} 53 ${y + 5} 50 ${y + 5} C47 ${y + 5} 42 ${y + 2} 42 ${y - 4}Z`, '#2A1712', { shade: 0, w: 2.4 }); fill(c, circ(47, y - 3.5, 2, 1.2), 'rgba(255,255,255,.7)');
}
function shihTzu(c, mood) {
  const W = '#FBF4EA', T = '#C98F52', D = '#A56D36';
  solid(c, 'M14 104 C12 84 26 72 50 72 C74 72 88 84 86 104Z', W); line(c, path('M34 84 L31 98 M50 88 L50 102 M66 84 L69 98'), '#DCC7B2', 3);
  solid(c, 'M29 20 C12 20 6 40 8 60 C8 72 6 78 4 84 C12 86 16 82 18 86 C24 86 28 80 32 82 L36 40Z', T); solid(c, 'M71 20 C88 20 94 40 92 60 C92 72 94 78 96 84 C88 86 84 82 82 86 C76 86 72 80 68 82 L64 40Z', T); line(c, path('M16 46 C15 58 16 66 13 76 M24 50 C23 62 24 68 22 76 M84 46 C85 58 84 66 87 76 M76 50 C77 62 76 68 78 76'), D, 2.8);
  solid(c, 'M50 13 C72 13 80 28 78 46 C80 60 76 72 70 80 C64 78 62 84 56 86 C52 83 48 83 44 86 C38 84 36 78 30 80 C24 72 20 60 22 46 C20 28 28 13 50 13Z', W, { shade: .08 });
  c.save(); c.clip(path('M50 13 C72 13 80 28 78 46 C80 60 76 72 70 80 C64 78 62 84 56 86 C52 83 48 83 44 86 C38 84 36 78 30 80 C24 72 20 60 22 46 C20 28 28 13 50 13Z')); fill(c, path('M18 10 L45 10 C46 24 44 36 46 44 C44 56 28 60 18 54Z M82 10 L55 10 C56 24 54 36 54 44 C56 56 72 60 82 54Z'), T); c.restore();
  line(c, path('M50 13 C72 13 80 28 78 46 C80 60 76 72 70 80 C64 78 62 84 56 86 C52 83 48 83 44 86 C38 84 36 78 30 80 C24 72 20 60 22 46 C20 28 28 13 50 13Z'));
  solid(c, 'M50 53 C56 47 74 52 74 64 C72 76 60 82 50 76 C40 82 28 76 26 64 C26 52 44 47 50 53Z', '#FFFDF7', { shade: .06, w: 2.8 }); line(c, path('M33 62 L29 70 M38 68 L35 75 M67 62 L71 70 M62 68 L65 75'), '#DCC7B2', 2.6);
  eyes(c, mood, [36, 64], 43, 5.6); snout(c, mood, 57);
  solid(c, 'M44 15 C37 9 38 0 42 -4 C46 0 48 -2 50 -5 C52 -2 56 -1 60 -4 C62 1 63 9 56 15Z', W, { shade: .1, w: 3 }); solid(c, 'M50 13 L36 6 L36 21Z M50 13 L64 6 L64 21Z', '#E3173A', { shade: 0, w: 3 }); solid(c, circ(50, 13.5, 4), '#E3173A', { shade: 0, w: 3 });
}
function jackRussell(c, mood) {
  const W = '#FFFDF7', T = '#C0713A', D = '#8E4C22';
  solid(c, 'M20 104 C20 86 32 72 50 72 C68 72 80 86 80 104Z', W); solid(c, 'M31 73 C40 81 60 81 69 73 L70 81 C60 90 40 90 30 81Z', '#E3173A', { shade: 0, w: 3 }); solid(c, circ(50, 89, 5.5), '#FFB22E', { shade: 0, w: 3 });
  const head = 'M50 12 C68 12 77 24 76 40 C75 52 68 58 66 68 C64 78 58 82 50 82 C42 82 36 78 34 68 C32 58 25 52 24 40 C23 24 32 12 50 12Z';
  solid(c, head, W, { shade: .08 }); c.save(); c.clip(path(head)); fill(c, path('M20 8 L46 8 C47 24 48 38 44 50 C38 58 26 56 18 50Z M82 8 L57 8 C56 18 60 28 82 32Z'), T); c.restore(); line(c, path(head));
  solid(c, 'M32 15 C22 8 12 12 7 20 C4 30 8 42 14 50 C22 44 32 32 36 20Z', T); solid(c, 'M68 15 C78 8 88 12 93 20 C96 30 92 42 86 50 C78 44 68 32 64 20Z', T); line(c, path('M14 24 C18 26 24 24 28 21 M86 24 C82 26 76 24 72 21'), D, 3);
  eyes(c, mood, [38, 62], 41, 5); fill(c, circ(39, 62, 1.3), '#BFA78F'); fill(c, circ(61, 62, 1.3), '#BFA78F'); snout(c, mood, 60);
}
function baby(c, mood) {
  const skin = '#D69A66', dark = '#A66A3C';
  line(c, path('M12 66 C4 6 96 6 88 66'), OL, 10); line(c, path('M12 66 C4 6 96 6 88 66'), '#B4BBBE', 5); // carry handle
  solid(c, 'M50 14 C78 14 88 36 88 62 C90 84 86 98 80 106 L20 106 C14 98 10 84 12 62 C12 36 22 14 50 14Z', '#33475B'); solid(c, 'M50 22 C72 22 79 40 79 62 C80 82 78 94 74 106 L26 106 C22 94 20 82 21 62 C21 40 28 22 50 22Z', '#F5E8DA', { w: 3 });
  solid(c, 'M27 106 C25 88 34 77 50 77 C66 77 75 88 73 106Z', '#FF8A80'); line(c, path('M37 79 L46 98 M63 79 L54 98'), OL, 7.5); line(c, path('M37 79 L46 98 M63 79 L54 98'), '#E3173A', 4); solid(c, rr(43, 94, 14, 10, 3), '#FFB22E', { shade: 0, w: 3 });
  solid(c, circ(26, 57, 5, 6), skin, { shade: 0 }); solid(c, circ(74, 57, 5, 6), skin, { shade: 0 }); solid(c, 'M50 28 C68 28 75 42 74 56 C74 72 64 80 50 80 C36 80 26 72 26 56 C25 42 32 28 50 28Z', mood === 'cross' || mood === 'angry' ? mix(skin, '#E3173A', .25) : skin, { shade: .08 });
  line(c, path('M50 29 C46 36 54 40 52 33 C51 28 44 28 43 35 M38 33 C36 38 40 40 42 37 M62 33 C64 38 60 40 58 37'), '#1f1412', 3.4); solid(c, 'M50 25 L38 18 L38 32Z M50 25 L62 18 L62 32Z', '#E3173A', { shade: 0, w: 3 }); solid(c, circ(50, 25, 3.6), '#E3173A', { shade: 0, w: 3 });
  eyes(c, mood, [39, 61], 54, 4.8); fill(c, circ(32, 64, 5, 3.4), 'rgba(227,23,58,.35)'); fill(c, circ(68, 64, 5, 3.4), 'rgba(227,23,58,.35)'); line(c, path('M48 61 Q50 63 52 61'), dark, 2.6);
  if (mood === 'happy') line(c, path('M43 67 Q50 74 57 67'), OL, 3.4); if (mood === 'love') { solid(c, 'M41 66 L59 66 C59 78 41 78 41 66Z', '#7E0A1E', { shade: 0, w: 3 }); fill(c, path('M47 66 L53 66 L53 69 L47 69Z'), '#fff'); }
  if (mood === 'ok') line(c, path('M45 69 L55 69'), OL, 3.4); if (mood === 'cross') line(c, path('M43 71 Q50 64 57 71'), OL, 3.4);
  if (mood === 'angry') { solid(c, circ(50, 70, 8, 6.5), '#7E0A1E', { shade: 0, w: 3 }); fill(c, circ(50, 73, 4.5, 2.5), '#FF8A80'); for (const x of [31, 69]) { solid(c, `M${x} 60 C${x + 5} 67 ${x + 4} 72 ${x} 72 C${x - 4} 72 ${x - 5} 67 ${x} 60Z`, '#7EC8E8', { shade: 0, w: 2 }); } }
}
const crownOn = c => { solid(c, 'M28 14 L26 -10 L39 1 L50 -14 L61 1 L74 -10 L72 14Z', '#FFB22E'); dots(c, [[39, 7], [50, 6], [61, 7]], 3, '#E3173A'); };

// Named customers always look the same.
// look(skin, hair, top, style, beard, glasses, collar). Styles: 0 swept, 1 short, 2 long, 3 cap, 4 curls, 5 afro, 6 headscarf, 7 bunches, 8 long curls.
// beard: 'full', 'goatee', 'stubble' or 0
const look = (skin, hair, top, style, beard, specs, collar) => ({ skin, hair, top, style, beard, specs, collar });
const PEOPLE = {
  Zack: look('#C98F5E', '#1f1412', '#33475B', 1, 'full', 0, 2),
  Jacob: look('#B87343', '#1f1412', '#2E5A34', 0, 'full', 1, 0),
  Daniel: look('#B87343', '#1f1412', '#E3173A', 1, 'full', 0, 1),
  Dipak: look('#B87343', '#1f1412', '#FF6A1A', 0, 'full', 1, 2),
  Lina: look('#C98F5E', '#1f1412', '#D6A13A', 8, 0, 0, 0),
  Dilara: look('#F7D2B4', '#1f1412', '#51203B', 2, 0, 0, 2),
  Starzi: look('#F7D2B4', '#1f1412', '#FF6A1A', 1, 'full', 0, 0),
  Moses: look('#C98F5E', '#1f1412', '#2F6F8F', 5, 'goatee', 0, 1),
  Ricky: look('#F7D2B4', '#E3B956', '#2E5A34', 1, 0, 0, 1),
  Jake: look('#F7D2B4', '#1f1412', '#D6A13A', 0, 'stubble', 0, 2),
  Jonah: look('#F7D2B4', '#1f1412', '#51203B', 4, 'goatee', 0, 0),
  Maxime: look('#5F3520', '#1f1412', '#FBF4EA', 1, 'full', 0, 0),
  Griff: { draw: shihTzu }, Zola: { draw: jackRussell }, Anaya: { draw: baby },
  Amara: look('#5F3520', '#1f1412', '#FF6A1A', 5, 0, 0, 0),
  Kofi: look('#5F3520', '#1f1412', '#D6A13A', 1, 0, 0, 1),
  Priya: look('#B87343', '#1f1412', '#E3173A', 2, 0, 0, 2),
  Marcus: look('#8D5230', '#1f1412', '#2F6F8F', 1, 1, 0, 0),
  Yasmin: look('#D69A66', '#1f1412', '#33475B', 6, 0, 0, 2),
  Tom: look('#F7D2B4', '#D9A24A', '#2F6F8F', 3, 0, 0, 1),
  Chloe: look('#F7D2B4', '#D9A24A', '#E3173A', 7, 0, 0, 1),
  Andre: look('#8D5230', '#1f1412', '#FBF4EA', 3, 1, 0, 0),
  Mei: look('#F7D2B4', '#1f1412', '#2E5A34', 7, 0, 1, 2),
  Elif: look('#EDB98D', '#6B3A1C', '#FBF4EA', 6, 0, 0, 1),
  Sofia: look('#EDB98D', '#A85A24', '#2F6F8F', 2, 0, 0, 1),
  Kwame: look('#5F3520', '#1f1412', '#2E5A34', 0, 1, 1, 2),
  Hannah: look('#F7D2B4', '#A85A24', '#D6A13A', 4, 0, 0, 0),
  Omar: look('#D69A66', '#1f1412', '#FBF4EA', 4, 1, 0, 1),
  Grace: look('#8D5230', '#3A2016', '#51203B', 7, 0, 0, 0),
  Luca: look('#EDB98D', '#3A2016', '#FF6A1A', 4, 0, 0, 1),
  Nadia: look('#D69A66', '#1f1412', '#E3173A', 6, 0, 1, 0),
  Theo: look('#F7D2B4', '#A85A24', '#51203B', 3, 0, 1, 2),
  gary: { skin: '#F7D2B4', hair: '#A85A24', top: '#2F6F8F', style: 1, beard: true, specs: false, collar: 2, extra: 'bib' },
  joan: { skin: '#8D5230', hair: '#8C8580', top: '#D6A13A', style: 5, beard: false, specs: false, collar: 0, extra: 'pearls' },
  rita: { skin: '#EDB98D', hair: '#1f1412', top: '#E3173A', style: 0, beard: false, specs: false, collar: 2, extra: 'headset' },
  pete: { skin: '#F7D2B4', hair: '#3A2016', top: '#51203B', style: 1, beard: false, specs: true, collar: 2, extra: 'bowtie' },
  mabel: { skin: '#D69A66', hair: '#8C8580', top: '#2E5A34', style: 4, beard: false, specs: true, collar: 1, extra: 'flower' },
};
export function customer(c, seed, mood = 'happy', { crown = false } = {}) {
  const known = PEOPLE[seed]; if (known && known.draw) { known.draw(c, mood); if (crown) crownOn(c); return; } if (known) seed = 7; else if (typeof seed === 'string') seed = [...seed].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const R = seeded((Math.imul(seed + 11, 2654435761) >>> 0) % 2147483646 + 1); R(); R(); R(); const pk = a => a[Math.floor(R() * a.length)];
  const rnd = { skin: pk(SKINS), hair: pk(HAIRC), top: pk(TOPS), style: Math.floor(R() * 8) }; rnd.beard = rnd.style < 4 && rnd.style !== 2 && R() < .45; rnd.specs = R() < .28; rnd.collar = Math.floor(R() * 3);
  const { skin, hair, top, style, beard, specs, collar, extra } = known || rnd, dark = mix(skin, '#4a1c0c', .35);
  const H = d => solid(c, d, hair, { shade: .14 });
  if (style === 2) H('M22 46 C14 6 86 6 78 46 C84 70 80 86 74 92 L26 92 C20 86 16 70 22 46Z'); // long hair, behind
  if (style === 5) { solid(c, circ(50, 30, 35), hair, { shade: .1 }); solid(c, circ(26, 40, 17), hair, { shade: 0, w: 0 }); solid(c, circ(74, 40, 17), hair, { shade: 0, w: 0 }); line(c, path('M18 26 C4 34 8 58 24 58 M82 26 C96 34 92 58 76 58')); } // afro
  if (style === 8) { for (const [x, y] of [[20, 32], [15, 46], [17, 61], [20, 76], [30, 86], [80, 32], [85, 46], [83, 61], [80, 76], [70, 86]]) H(circ(x, y, 11.5)); } // long curls, behind
  if (style === 7) { H(circ(24, 26, 13)); H(circ(76, 26, 13)); } // bunches
  solid(c, 'M8 104 C8 82 26 76 40 74 L60 74 C74 76 92 82 92 104Z', top);
  if (collar === 0) line(c, path('M36 76 C42 88 58 88 64 76'), 'rgba(255,255,255,.65)', 4); if (collar === 1) { c.save(); c.clip(path('M8 104 C8 82 26 76 40 74 L60 74 C74 76 92 82 92 104Z')); line(c, path('M0 90 L100 90 M0 100 L100 100'), 'rgba(255,255,255,.4)', 4); c.restore(); }
  solid(c, 'M41 60 L59 60 L59 76 C56 83 44 83 41 76Z', dark, { shade: 0 });
  if (style !== 6) { solid(c, circ(25, 47, 6, 8), skin, { shade: 0 }); solid(c, circ(75, 47, 6, 8), skin, { shade: 0 }); }
  solid(c, 'M26 40 C26 20 38 14 50 14 C62 14 74 20 74 40 C74 60 64 71 50 71 C36 71 26 60 26 40Z', mood === 'cross' || mood === 'angry' ? mix(skin, '#E3173A', .22) : skin, { shade: .1 });
  if (beard === 'stubble') { const p = path('M27 48 C31 56 38 52 50 52 C62 52 69 56 73 48 C73 62 64 71 50 71 C36 71 27 62 27 48Z'); fill(c, p, 'rgba(31,20,18,.24)'); c.save(); c.clip(p); const q = seeded(5), d = []; for (let i = 0; i < 46; i++) d.push([28 + q() * 44, 50 + q() * 21]); dots(c, d, .95, 'rgba(31,20,18,.6)'); c.restore(); }
  else if (beard === 'goatee') solid(c, 'M37 57 C41 51 47 53 50 53 C53 53 59 51 63 57 C64 68 58 77 50 77 C42 77 36 68 37 57Z', hair, { shade: 0, w: 3 });
  else if (beard) solid(c, 'M27 46 C30 56 38 50 50 50 C62 50 70 56 73 46 C74 64 64 74 50 74 C36 74 26 64 27 46Z', hair, { shade: 0, w: 3 });
  if (beard && beard !== 'stubble') fill(c, circ(50, 61, beard === 'goatee' ? 9 : 11, 5), mix(skin, '#C4102E', .18)); // lips, so a smile shows through a dark beard
  // hair on top
  if (style === 0) H('M24 38 C20 12 40 6 54 8 C74 8 80 22 76 38 C72 30 66 26 60 26 C48 28 34 24 30 28 C27 31 26 34 24 38Z');
  if (style === 1) H('M25 34 C24 14 38 9 50 9 C62 9 76 14 75 34 C72 26 64 22 50 22 C36 22 28 26 25 34Z');
  if (style === 2) H('M24 44 C20 14 42 8 52 10 C74 8 80 24 76 44 C72 34 66 28 54 22 C46 30 32 32 24 44Z');
  if (style === 3) { solid(c, 'M22 32 C22 10 78 10 78 32Z', top === '#E3173A' ? '#33475B' : '#E3173A'); solid(c, 'M20 30 L80 30 C92 30 96 36 92 40 L22 36Z', top === '#E3173A' ? '#22303f' : '#C4102E', { shade: 0 }); }
  if (style === 8) { for (const [x, y] of [[26, 30], [31, 18], [42, 10], [54, 9], [66, 14], [74, 28]]) H(circ(x, y, 11)); }
  if (style === 4) { for (const [x, y] of [[30, 26], [40, 15], [53, 11], [66, 16], [73, 28]]) H(circ(x, y, 10)); }
  if (style === 5) H('M27 34 C28 20 40 18 50 18 C60 18 72 20 73 34 C64 26 36 26 27 34Z');
  if (style === 6) { solid(c, 'M50 4 C78 4 84 28 82 52 C82 70 74 84 50 86 C26 84 18 70 18 52 C16 28 22 4 50 4Z M50 19 C36 19 29 30 29 43 C29 59 38 68 50 68 C62 68 71 59 71 43 C71 30 64 19 50 19Z', pk(['#51203B', '#2E5A34', '#2F6F8F', '#C4102E']), { shade: 0, w: 0 }); const p = path('M50 4 C78 4 84 28 82 52 C82 70 74 84 50 86 C26 84 18 70 18 52 C16 28 22 4 50 4Z M50 19 C36 19 29 30 29 43 C29 59 38 68 50 68 C62 68 71 59 71 43 C71 30 64 19 50 19Z'); line(c, p); }
  if (style === 7) H('M25 38 C24 14 40 9 50 9 C62 9 76 14 75 38 C68 34 60 28 50 20 C42 28 32 34 25 38Z');
  if (crown) crownOn(c);
  // face
  const ex = [40, 60];
  if (mood === 'love') ex.forEach(x => line(c, path(`M${x - 5} 45 Q${x} 38 ${x + 5} 45`), OL, 3.6));
  else ex.forEach(x => { fill(c, circ(x, 44, 3.6, mood === 'happy' ? 4.6 : 4), OL); fill(c, circ(x + 1.2, 42.4, 1.2), '#fff'); });
  const brow = { happy: ['M35 36 Q40 32 45 35', 'M55 35 Q60 32 65 36'], ok: ['M35 36 L45 36', 'M55 36 L65 36'], cross: ['M34 33 L45 38', 'M66 33 L55 38'], angry: ['M33 31 L46 39', 'M67 31 L54 39'], love: ['M34 34 Q40 29 46 33', 'M54 33 Q60 29 66 34'] }[mood];
  brow.forEach(b => line(c, path(b), beard || style !== 6 ? mix(hair, '#1b0f0c', .5) : OL, 3.2));
  if (specs) { line(c, path('M31 44 a8 8 0 1 0 17 0 a8 8 0 1 0 -17 0 M52 44 a8 8 0 1 0 17 0 a8 8 0 1 0 -17 0 M48 43 L52 43'), OL, 2.6); }
  line(c, path('M50 46 Q53 51 49 52'), dark, 2.6);
  if (extra === 'bib') { solid(c, 'M36 73 L64 73 C70 82 70 94 66 104 L34 104 C30 94 30 82 36 73Z', '#FBF4EA', { shade: .08 }); line(c, path('M42 84 L42 97 M39 84 L39 88 Q42 92 45 88 L45 84'), '#E3173A', 2.6); line(c, path('M58 84 L58 97 M58 84 Q63 87 58 92'), '#E3173A', 2.6); }
  if (extra === 'pearls') { for (let i = 0; i < 7; i++) { const a = Math.PI * (.12 + i * .127), p = circ(50 + Math.cos(a) * 17, 71 + Math.sin(a) * 13, 3.4); fill(c, p, '#FFF6EA'); line(c, p, OL, 2); } for (const x of [25, 75]) { const p = circ(x, 57, 3.6); fill(c, p, '#FFB22E'); line(c, p, OL, 2); } }
  if (extra === 'headset') { line(c, path('M22 44 C18 4 82 4 78 44'), OL, 7); line(c, path('M22 44 C18 4 82 4 78 44'), '#D7DBDD', 3); solid(c, rr(17, 40, 10, 17, 4), '#33475B', { shade: 0, w: 3 }); solid(c, rr(73, 40, 10, 17, 4), '#33475B', { shade: 0, w: 3 }); line(c, path('M22 57 C24 68 34 68 39 65'), OL, 3); fill(c, circ(40, 64, 3), OL); }
  if (extra === 'bowtie') { solid(c, 'M50 79 L34 71 L34 89 Z M50 79 L66 71 L66 89Z', '#FFB22E', { shade: 0, w: 3 }); solid(c, circ(50, 80, 4), '#FFB22E', { shade: 0, w: 3 }); line(c, path('M39 55 C43 50 48 52 50 54 C52 52 57 50 61 55'), hair, 4.5); }
  if (extra === 'flower') { for (let i = 0; i < 5; i++) { const a = i * 1.257, p = circ(74 + Math.cos(a) * 6, 18 + Math.sin(a) * 6, 4.6); fill(c, p, '#FF8A80'); line(c, p, OL, 2); } fill(c, circ(74, 18, 4), '#FFB22E'); }
  if (mood === 'happy') line(c, path('M42 58 Q50 65 58 58'), OL, 3.4);
  if (mood === 'love') { solid(c, 'M40 56 L60 56 C60 68 40 68 40 56Z', '#7E0A1E', { shade: 0, w: 3 }); fill(c, path('M44 63 C46 60 54 60 56 63 C54 66 46 66 44 63Z'), '#FF8A80'); fill(c, circ(33, 54, 4.5, 3), 'rgba(227,23,58,.4)'); fill(c, circ(67, 54, 4.5, 3), 'rgba(227,23,58,.4)'); }
  if (mood === 'ok') line(c, path('M43 60 L57 60'), OL, 3.4); if (mood === 'cross') line(c, path('M42 62 Q50 55 58 62'), OL, 3.4);
  if (mood === 'angry') { solid(c, 'M41 64 C42 55 58 55 59 64Z', '#fff', { shade: 0, w: 3 }); line(c, path('M47 58 L47 64 M53 58 L53 64'), OL, 2); }
}

// ---- sprite cache ----
const sprites = new Map(); let dpr = 1;
export const setDpr = d => { if (d !== dpr) { dpr = d; sprites.clear(); } };
export function sprite(key, size, draw, pad = 0.12) {
  size = Math.round(size); const k = key + '@' + size; let s = sprites.get(k);
  if (!s) {
    if (sprites.size > 700) sprites.clear();
    const full = Math.ceil(size * (1 + pad * 2) * dpr); s = document.createElement('canvas'); s.width = s.height = full;
    const c = s.getContext('2d'); c.scale(size * dpr / 100, size * dpr / 100); c.translate(pad * 100, pad * 100); draw(c); sprites.set(k, s);
  }
  return s;
}
export function put(ctx, key, x, y, size, draw, pad = 0.12) { const s = sprite(key, size, draw, pad), f = size * (1 + pad * 2); ctx.drawImage(s, x - f / 2, y - f / 2, f, f); }
export function putFood(ctx, id, x, y, size, o = {}) {
  const look = Math.round((o.look ?? 1) * 8) / 8, f = o.filling ? { id: o.filling.id, look: Math.round((o.filling.look ?? 1) * 4) / 4 } : o.filling;
  const key = `${id}|${look}|${(o.glazes || []).join('+')}|${o.n || ''}|${o.parts ? o.parts.join('') : '*'}|${f === undefined ? '*' : f ? f.id + f.look : '-'}|${o.done ?? ''}`;
  put(ctx, key, x, y, size, c => drawFood(c, id, { ...o, look, filling: f }));
}
export const putGlaze = (ctx, g, x, y, s) => put(ctx, 'gi' + g, x, y, s, c => glazeIcon(c, g));
export const putPot = (ctx, g, x, y, s) => put(ctx, 'gp' + g, x, y, s, c => glazePot(c, g));
export const putCustomer = (ctx, seed, mood, x, y, s, o = {}) => put(ctx, `cu${seed}${mood}${o.crown ? 'c' : ''}`, x, y, s, c => customer(c, seed, mood, o), 0.18);
// For DOM screens
export function icon(size, draw) { const c = document.createElement('canvas'), k = Math.min(3, devicePixelRatio || 1) , f = size * 1.2; c.width = c.height = Math.round(f * k); c.style.width = c.style.height = f + 'px'; const x = c.getContext('2d'); x.scale(size * k / 100, size * k / 100); x.translate(10, 10); draw(x); c.setAttribute('aria-hidden', 'true'); return c; }
