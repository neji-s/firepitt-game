const $ = id => document.getElementById(id), show = (id, on) => { $(id).hidden = !on; };
const when = t => new Date(t).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Europe/London' });
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
async function call(path, data) {
  const r = await fetch(path, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {}), j = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== '/api/staff/login') { stop(); show('desk', false); show('login', true); } if (!r.ok && !j.state) throw new Error(j.error || 'Something went wrong. Please try again'); return j;
}
async function open() { // shows the desk if this phone is logged in
  try { await totals(); } catch { show('login', true); return; } show('login', false); show('desk', true); const c = decodeURIComponent(location.hash.slice(1)); if (c) { history.replaceState(null, '', '/staff'); check(c); }
}
async function totals() {
  const { live, totals: t } = await call('/api/staff/totals'), box = $('totals'); show('mode', !live); box.replaceChildren();
  for (const m of live ? ['live', 'test'] : ['test', 'live']) {
    const rows = Object.values(t[m]), sum = k => rows.reduce((a, r) => a + r[k], 0); if (m !== (live ? 'live' : 'test') && !sum('issued')) continue;
    const tb = el('table'), line = (a, b, c, tag = 'td') => { const r = el('tr'); r.append(el(tag, '', a), el(tag, '', b), el(tag, '', c)); return r; }, head = el('thead'), bd = el('tbody'), ft = el('tfoot'); head.append(line(m === 'live' ? 'Real codes' : 'Test codes', 'Issued', 'Used', 'th')); rows.forEach(r => bd.append(line(r.name, r.issued, r.redeemed))); ft.append(line('Total', sum('issued'), sum('redeemed'))); tb.append(head, bd, ft); box.append(tb);
  }
}
const SAY = { valid: ['Valid', 'good'], redeemed_now: ['Redeemed', 'good'], used: ['Already used', 'bad'], expired: ['Expired', 'bad'], not_found: ['Not found', 'bad'], test_code: ['Test code: not valid', 'bad'] };
function result(j) {
  const box = $('result'), [title, cls] = SAY[j.state] || SAY.not_found; box.className = 'box ' + cls; box.replaceChildren(); if (j.test) box.append(el('p', 'testbar', 'TEST - not valid. Give no food'));
  box.append(el('h2', '', title)); if (j.name) box.append(el('p', 'what', j.name));
  if (j.state === 'valid' || j.state === 'redeemed_now') box.append(el('p', '', j.give)); if (j.state === 'used') box.append(el('p', '', 'Used ' + when(j.redeemed))); if (j.state === 'expired') box.append(el('p', '', 'Ran out ' + when(j.expires))); if (j.state === 'valid') box.append(el('p', '', 'Use by ' + when(j.expires))); if (j.state === 'not_found') box.append(el('p', '', 'Check the letters and numbers, then try again.')); if (j.code) box.append(el('p', 'code', j.code));
  if (j.state === 'valid') { const b = el('button', 'btn go', j.test ? 'Redeem test code' : 'Redeem now'); b.type = 'button'; b.onclick = async () => { b.disabled = true; b.textContent = 'Redeeming...'; try { result(await call('/api/staff/redeem', { code: j.code })); totals().catch(() => {}); } catch (e) { b.disabled = false; b.textContent = 'Try again'; $('desk-err').textContent = e.message; } }; box.append(b); }
  box.hidden = false; box.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
async function check(code) { $('desk-err').textContent = ''; show('result', false); try { result(await call('/api/staff/check', { code })); $('code').value = ''; } catch (e) { $('desk-err').textContent = e.message; } }

let stream = null, busy = false;
const loadQR = () => window.jsQR ? Promise.resolve() : new Promise((ok, no) => { const s = el('script'); s.src = '/vendor/jsQR.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
function stop() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; $('video').srcObject = null; show('cam', false); show('scan', true); }
async function scan() {
  $('desk-err').textContent = ''; show('result', false);
  try { await loadQR(); stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); } catch (e) { stop(); $('desk-err').textContent = e && e.name === 'NotAllowedError' ? 'The camera is blocked. Allow it in your browser settings, or type the code.' : 'The camera didn\'t start. Type the code instead.'; return; }
  const v = $('video'), c = el('canvas'), x = c.getContext('2d', { willReadFrequently: true }); v.srcObject = stream; show('cam', true); show('scan', false); await v.play().catch(() => {}); const mine = stream;
  const look = () => { if (stream !== mine) return; if (v.videoWidth && !busy) { const n = Math.min(v.videoWidth, v.videoHeight), z = Math.min(640, n); c.width = c.height = z; x.drawImage(v, (v.videoWidth - n) / 2, (v.videoHeight - n) / 2, n, n, 0, 0, z, z); const hit = window.jsQR(x.getImageData(0, 0, z, z).data, z, z, { inversionAttempts: 'dontInvert' }); if (hit && hit.data) { stop(); if (navigator.vibrate) navigator.vibrate(60); check(hit.data); return; } } setTimeout(look, 120); }; look();
}
$('scan').onclick = scan; $('stop').onclick = stop; document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
$('typed').onsubmit = e => { e.preventDefault(); $('code').blur(); check($('code').value); };
$('login').onsubmit = async e => { e.preventDefault(); $('login-err').textContent = ''; try { await call('/api/staff/login', { pin: $('pin').value }); $('pin').value = ''; open(); } catch (x) { $('login-err').textContent = x.message; } };
$('logout').onclick = async () => { await call('/api/staff/logout', {}).catch(() => {}); location.reload(); };
addEventListener('hashchange', () => { if (!$('desk').hidden) open(); }); open();
