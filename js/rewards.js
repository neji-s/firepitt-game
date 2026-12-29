// In-store rewards, player side. The server decides everything that matters: this file only asks and shows.
// If the server can't be reached, or this is the old github.io address, the game simply plays without rewards.
import { REWARDS } from './data.js';
import * as A from './art.js';

const HERE = !/github\.io$/.test(location.hostname), KEY = 'firepitt_reward', $ = s => document.querySelector(s);
// the staff test link, ?test. The server only honours it while rewards are off
const asked = new URLSearchParams(location.search).has('test'), quick = () => asked && !!cfg && !cfg.live;
let cfg = null, pass = null, starting = null, won = null, onChange = () => {};
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
// Redrawing the title screen would close an open card, so wait until it's closed
let redraw = false; const changed = () => { if ($('#sheet')) redraw = true; else onChange(); };
const keep = r => { if (JSON.stringify(r) === JSON.stringify(saved())) return; try { r ? localStorage.setItem(KEY, JSON.stringify(r)) : localStorage.removeItem(KEY); } catch { /* private mode */ } changed(); };
async function call(path, data) {
  const r = await fetch(path, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {}); const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong. Please try again'), { status: r.status }); return j;
}
export async function init(redrawTitle) {
  onChange = redrawTitle; if (!HERE) return;
  try { cfg = await call('/api/config'); changed(); sync(); } catch { cfg = null; }
}
// Picks up a redemption, or a card this phone has lost
async function sync() { try { const j = await call('/api/reward'), old = saved(); if (j.reward) { keep(j.reward); if (old && old.status !== j.reward.status && $('#sheet .reward')) show(); } else if (old && old.test !== !j.live) keep(null); else if (old && old.test && !j.live) keep(null); } catch { /* offline: show the saved card */ } }
export const active = () => !!cfg;
export const reward = () => HERE ? saved() : null;
export const teaser = () => cfg && !saved() ? quick() ? 'Test link: score 500 on any shift to win' : `Score ${REWARDS.target.toLocaleString('en-GB')} on shift ${REWARDS.fromShift} or later to win a free drink, side or meal upgrade` : '';
// a big score on an early shift deserves an explanation
export const tooEarly = (idx, score) => cfg && !saved() && idx !== 'endless' && idx + 1 < REWARDS.fromShift && score >= REWARDS.target ? ` Great score! Rewards count from shift ${REWARDS.fromShift}.` : '';

export function begin(idx) { pass = null; won = null; if (!cfg || saved()) return; const me = starting = call('/api/shift/start', { shift: idx === 'endless' ? 'endless' : String(idx + 1) }).then(j => { if (starting === me) pass = j.pass; }).catch(() => {}); }
// Tells the server the score. Resolves to true if this game won a reward.
export async function finish(idx, score) {
  if (!cfg || saved() || (quick() ? score < 500 : score < REWARDS.target || (idx !== 'endless' && idx + 1 < REWARDS.fromShift))) return false;
  await starting; if (!pass) return false; const p = pass; pass = null;
  for (let i = 0; i < 3; i++) try { const j = await call('/api/shift/finish', { pass: p, score, quick: quick() }); if (j.reward) keep(j.reward); if (j.won) won = p; return j.won; } catch (e) { if (e.status) return false; await new Promise(r => setTimeout(r, 1200)); }
  return false;
}

// ---------- pop-ups ----------
function el(tag, props = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k === 'class' ? e.className = v : k.startsWith('on') ? e[k] = v : v !== undefined && v !== false && e.setAttribute(k, v === true ? '' : v); e.append(...kids.flat(9).filter(k => k !== null && k !== undefined && k !== false && k !== '')); return e; }
function sheet(...kids) { const o = $('#sheet'); if (o) o.remove(); const s = el('div', { id: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Reward' }, el('div', { class: 'card stack' }, kids)); $('#app').append(s); s.onclick = e => { if (e.target === s) close(); }; const f = s.querySelector('button'); if (f) f.focus({ preventScroll: true }); return s; }
export function close() { const s = $('#sheet'); if (s) s.remove(); if (redraw) { redraw = false; onChange(); } }
const icon = (id, size) => A.icon(size, c => A.drawFood(c, id));
const day = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Europe/London' });
let turnstileReady = null;
function loadTurnstile() { return turnstileReady ||= new Promise((ok, no) => { const s = el('script', { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', async: true }); s.onload = () => window.turnstile ? ok(window.turnstile) : no(); s.onerror = no; document.head.append(s); }).catch(e => { turnstileReady = null; throw e; }); }

export function choose() {
  if (saved()) return show(); if (!won) return;
  let picked = null, token = null, box; const msg = el('p', { class: 'note', role: 'status' }, 'One quick check that you\'re human. Tick the box if it asks.'), go = el('button', { class: 'btn', disabled: true, onclick: claim }, 'Get my code');
  const ready = () => { go.disabled = !(picked && token); };
  const opts = Object.entries(REWARDS.options).map(([id, o]) => { const b = el('button', { class: 'pick', 'aria-pressed': 'false', onclick: () => { picked = id; opts.forEach(x => x.setAttribute('aria-pressed', String(x === b))); ready(); } }, icon(o.icon, 40), el('span', {}, el('b', {}, o.name), o.text)); return b; });
  const s = sheet(el('h2', { class: 'big' }, 'You won!'), !cfg.live && el('p', { class: 'testbar' }, 'TEST - not valid'), el('p', {}, 'Choose one reward to use in store. You can\'t swap it later.'), opts, box = el('div', { class: 'ts' }), msg, go,
    el('p', { class: 'note' }, 'By getting a code you agree to the ', el('a', { href: '/terms', target: '_blank' }, 'reward terms'), '. See our ', el('a', { href: '/privacy', target: '_blank' }, 'privacy notice'), '.'), el('button', { class: 'plain', onclick: close }, 'Not now'));
  let widget; const human = () => loadTurnstile().then(t => { if (!s.isConnected) return; widget = t.render(box, { sitekey: cfg.siteKey, action: 'claim', theme: 'light', size: 'flexible', callback: x => { token = x; msg.textContent = ''; ready(); }, 'expired-callback': () => { token = null; ready(); }, 'error-callback': () => { msg.textContent = 'The human check didn\'t load. Check your connection and try again.'; return true; } }); }).catch(() => { msg.textContent = 'The human check didn\'t load. Check your connection, then close this and try again.'; }); human();
  async function claim() {
    go.disabled = true; go.textContent = 'Getting your code...';
    try { const j = await call('/api/claim', { pass: won, reward: picked, turnstile: token, quick: quick() }); won = null; keep(j.reward); show(); }
    catch (e) { msg.textContent = e.status ? e.message : 'No connection. Please try again.'; go.textContent = 'Get my code'; token = null; if (widget !== undefined) window.turnstile.reset(widget); ready(); }
  }
}
export const canChoose = () => !!won;

export async function show() {
  const r = saved(); if (!r) return; const o = REWARDS.options[r.reward] || { name: r.reward, text: '' }, state = r.status === 'active' && r.expires <= Date.now() ? 'expired' : r.status, qr = el('div', { class: 'qr' });
  const s = sheet(el('div', { class: 'reward' + (r.test ? ' istest' : '') + (state !== 'active' ? ' done' : '') }, r.test && el('p', { class: 'testbar' }, 'TEST - not valid'), el('img', { src: 'assets/logo.png', width: 1432, height: 321, alt: 'Firepitt' }), el('h2', {}, o.name), el('p', {}, o.text), qr, el('p', { class: 'code' }, r.code),
    el('p', { class: 'when' }, state === 'redeemed' ? `Used ${day(r.redeemed)}` : state === 'expired' ? `Expired ${day(r.expires)}` : `Use by ${day(r.expires)}`), el('p', { class: 'store' }, 'In store only')), el('p', { class: 'note' }, state === 'active' ? 'Show this at the counter. It\'s saved on this phone under My reward. One per visit. ' : '', el('a', { href: '/terms', target: '_blank' }, 'Terms')),
    el('button', { class: 'btn', onclick: close }, 'Done'), r.test && cfg && !cfg.live && el('button', { class: 'plain', onclick: async () => { try { await call('/api/test/clear', {}); keep(null); close(); } catch (e) { alert(e.message); } } }, 'Testing: clear this and win again'));
  try { const { default: make } = await import('../vendor/qrcode.mjs'); if (!s.isConnected) return; const q = make(0, 'M'); q.addData(`${location.origin}/staff#${r.code}`); q.make(); const n = q.getModuleCount(), k = 6, c = el('canvas', { width: (n + 8) * k, height: (n + 8) * k, role: 'img', 'aria-label': 'QR code for staff to scan' }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#1B0F0C'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + 4) * k, (i + 4) * k, k, k); qr.append(c); } catch { qr.remove(); }
  if (state === 'active') sync();
}
