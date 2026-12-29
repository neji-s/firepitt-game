// Tests the rewards API against a local server. In one window: npm run dev. In another: npm test
import { execFileSync } from 'node:child_process';
const U = process.env.URL || 'http://localhost:8787', PIN = process.env.PIN || '246810'; let bad = 0;
const ok = (name, v, extra = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', name, v ? '' : extra); };
const sql = q => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'firepitt-rewards', '--local', '--json', '--command', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))[0].results;
class Phone {
  jar = {};
  async go(path, data, headers = {}) {
    const r = await fetch(U + path, { method: data ? 'POST' : 'GET', headers: { ...(data ? { 'content-type': 'application/json', origin: U } : {}), cookie: Object.entries(this.jar).map(([k, v]) => k + '=' + v).join('; '), ...headers }, body: data && JSON.stringify(data) });
    for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); this.jar[k] = v; } return { status: r.status, ...(await r.json().catch(() => ({}))) };
  }
  // plays a shift, pretending `seconds` have gone by
  async play(shift, score, seconds = 150) { const s = await this.go('/api/shift/start', { shift }); sql(`UPDATE shift_passes SET started_at = started_at - ${seconds * 1000} WHERE id = '${s.pass}'`); return { pass: s.pass, r: await this.go('/api/shift/finish', { pass: s.pass, score }) }; }
  claim(pass, reward = 'drink', turnstile = 'XXXX.DUMMY.TOKEN.XXXX') { return this.go('/api/claim', { pass, reward, turnstile }); }
}
sql('DELETE FROM login_attempts');
const a = new Phone(), staff = new Phone();
ok('config is in test mode', (await a.go('/api/config')).live === false);
ok('impossible score refused', (await a.play('6', 999999)).r.status === 422);
ok('too fast refused', (await a.play('6', 6000, 5)).r.status === 422);
ok('negative or fractional score refused', (await a.play('6', -1)).r.status === 422 && (await a.play('6', 5000.5)).r.status === 422);
ok('early shift doesn\'t count', (await a.play('1', 6000)).r.won === false);
const low = await a.play('8', 4999); ok('4,999 doesn\'t win', low.r.won === false); ok('and can\'t be claimed', (await a.claim(low.pass)).status === 403);
const again = await a.go('/api/shift/finish', { pass: low.pass, score: 7000 }); ok('score can\'t be sent twice', again.won === false);
const q = new Phone(), qw = await q.play('1', 600, 70); ok('600 on shift 1 doesn\'t normally win', qw.r.won === false); ok('the test link can win it in test mode', (await q.go('/api/claim', { pass: qw.pass, reward: 'side', turnstile: 'XXXX.DUMMY.TOKEN.XXXX', quick: true })).reward?.test === true);
const w = await a.play('6', 5000); ok('5,000 on shift 6 wins', w.r.won === true, JSON.stringify(w.r));
ok('another phone can\'t use the win', (await new Phone().claim(w.pass)).status === 403);
ok('no human check, no code', (await a.claim(w.pass, 'drink', '')).status === 403);
ok('removed rewards refused', (await a.claim(w.pass, 'wings')).status === 400 && (await a.claim(w.pass, 'constructor')).status === 400);
ok('other websites can\'t post', (await a.go('/api/claim', { pass: w.pass, reward: 'drink', turnstile: 'x' }, { origin: 'https://evil.example' })).status === 403);
const many = await Promise.all(Array.from({ length: 6 }, () => a.claim(w.pass))), codes = new Set(many.map(m => m.reward?.code)); ok('six claims at once give one code', codes.size === 1 && !codes.has(undefined), JSON.stringify(many[0]));
const code = [...codes][0]; ok('code is marked TEST', /^TEST-/.test(code) && many[0].reward.test === true); ok('expires in 14 days', many[0].reward.expires - many[0].reward.created === 14 * 864e5);
const w2 = await a.play('8', 6000); ok('one per device', w2.r.won === false && (await a.claim(w2.pass)).reward.code === code);
ok('staff API needs login', (await staff.go('/api/staff/check', { code })).status === 401 && (await staff.go('/api/staff/redeem', { code })).status === 401 && (await staff.go('/api/staff/totals')).status === 401);
ok('wrong PIN refused', (await staff.go('/api/staff/login', { pin: '000000' })).status === 401);
ok('right PIN works', (await staff.go('/api/staff/login', { pin: PIN })).ok === true);
ok('valid', (await staff.go('/api/staff/check', { code: code.toLowerCase().replaceAll('-', ' ') })).state === 'valid'); ok('QR link works', (await staff.go('/api/staff/check', { code: U + '/staff#' + code })).state === 'valid');
ok('not found', (await staff.go('/api/staff/check', { code: 'FIRE-22222-22222' })).state === 'not_found' && (await staff.go('/api/staff/check', { code: "' OR 1=1 --" })).state === 'not_found');
const live = 'FIRE' + code.slice(4); ok('swapping TEST for FIRE fails', (await staff.go('/api/staff/redeem', { code: live })).state === 'not_found');
const r = await Promise.all(Array.from({ length: 8 }, () => staff.go('/api/staff/redeem', { code }))); ok('eight redeems at once: exactly one works', r.filter(x => x.state === 'redeemed_now').length === 1 && r.filter(x => x.state === 'used').length === 7, JSON.stringify(r.map(x => x.state)));
const u = await staff.go('/api/staff/redeem', { code }); ok('used code refused, with time', u.state === 'used' && u.redeemed > 0 && u.status === 409); ok('player sees it\'s used', (await a.go('/api/reward')).reward.status === 'redeemed');
const b = new Phone(), wb = await b.play('endless', 9000, 300); ok('Endless wins', wb.r.won === true); const cb = (await b.claim(wb.pass, 'meal')).reward.code; sql(`UPDATE rewards SET expires_at = ${Date.now() - 1000} WHERE code = '${cb.replaceAll('-', '')}'`);
ok('expired', (await staff.go('/api/staff/check', { code: cb })).state === 'expired' && (await staff.go('/api/staff/redeem', { code: cb })).state === 'expired');
let blocked = ''; try { sql(`UPDATE rewards SET mode = 'live' WHERE code = '${code.replaceAll('-', '')}'`); } catch { blocked = 'yes'; } ok('database won\'t turn a test code live', blocked === 'yes');
const t = (await staff.go('/api/staff/totals')).totals.test; ok('totals add up', t.drink.redeemed >= 1 && t.meal.issued >= 1);
await a.go('/api/test/clear', {}); ok('test reward can be cleared', (await a.go('/api/reward')).reward === null);
const thief = new Phone(); const tries = []; for (let i = 0; i < 7; i++) tries.push((await thief.go('/api/staff/login', { pin: String(i) })).status); ok('PIN guessing is locked out', tries.slice(0, 5).every(s => s === 401) && tries[5] === 429 && (await thief.go('/api/staff/login', { pin: PIN })).status === 429, tries.join()); ok('logged-in staff still work', (await staff.go('/api/staff/totals')).status === 200);
sql('DELETE FROM login_attempts'); console.log(JSON.stringify({ code, wb: wb.pass })); console.log(bad ? `${bad} FAILED` : 'All passed'); process.exit(bad ? 1 : 0);
