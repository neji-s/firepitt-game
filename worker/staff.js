// Staff side: PIN login, checking and redeeming codes, totals.
import { REWARDS } from '../js/data.js';
import { isLive } from './rewards.js';
import { now, MIN, DAY, json, fail, randomId, hmac, sameText, cookie, setCookie, readCode, showCode } from './util.js';

const COOKIE = '__Host-fp_staff', DAYS = 30;
const PER_PLACE = 5, WINDOW = 15 * MIN;  // wrong PINs allowed from one connection, then wait
const PER_DAY = 100;                      // wrong PINs allowed in total each day, to stop slow guessing

// Sessions are stored as hmac(PIN, token). Change the PIN and no old session matches: everyone is logged out.
const sessionId = (env, token) => hmac(env.STAFF_PIN, 'session:' + token);
export async function loggedIn(env, request) {
  const t = cookie(request, COOKIE); if (!t || !env.STAFF_PIN) return false;
  return !!await env.DB.prepare('SELECT 1 FROM staff_sessions WHERE id = ? AND expires_at > ?').bind(await sessionId(env, t), now()).first();
}
export async function login(env, request, data) {
  if (!env.STAFF_PIN) return fail('STAFF_PIN isn\'t set up', 503); const t = now(), who = await hmac(env.TURNSTILE_SECRET_KEY || env.STAFF_PIN, 'ip:' + (request.headers.get('cf-connecting-ip') || 'local'));
  // count this try first, so many tries at once can't slip past the limit
  const [ins, near, all] = await env.DB.batch([
    env.DB.prepare('INSERT INTO login_attempts (who, at) VALUES (?, ?)').bind(who, t),
    env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE who = ? AND at > ?').bind(who, t - WINDOW),
    env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE at > ?').bind(t - DAY)]);
  if (near.results[0].n > PER_PLACE || all.results[0].n > PER_DAY) { await env.DB.prepare('DELETE FROM login_attempts WHERE id = ?').bind(ins.meta.last_row_id).run(); return fail(near.results[0].n > PER_PLACE ? 'Too many wrong PINs. Try again in 15 minutes' : 'Too many wrong PINs today. Phones already logged in still work', 429); }
  if (!await sameText(String(data.pin ?? ''), env.STAFF_PIN)) return fail('Wrong PIN', 401);
  const token = randomId(32); await env.DB.batch([env.DB.prepare('DELETE FROM login_attempts WHERE who = ?').bind(who), env.DB.prepare('INSERT INTO staff_sessions (id, created_at, expires_at) VALUES (?, ?, ?)').bind(await sessionId(env, token), t, t + DAYS * DAY)]);
  return json({ ok: true }, 200, { 'set-cookie': setCookie(COOKIE, token, DAYS * 86400, 'Strict') });
}
export async function logout(env, request) { const t = cookie(request, COOKIE); if (t) await env.DB.prepare('DELETE FROM staff_sessions WHERE id = ?').bind(await sessionId(env, t)).run(); return json({ ok: true }, 200, { 'set-cookie': setCookie(COOKIE, '', 0, 'Strict') }); }

const about = r => ({ code: showCode(r.code), reward: r.reward, name: REWARDS.options[r.reward]?.name || r.reward, give: REWARDS.options[r.reward]?.staff || '', test: r.mode !== 'live', created: r.created_at, expires: r.expires_at, redeemed: r.redeemed_at });
function state(env, r) { return !r ? 'not_found' : r.mode === 'test' && isLive(env) ? 'test_code' : r.status === 'redeemed' ? 'used' : r.expires_at <= now() ? 'expired' : 'valid'; }
const find = (env, code) => code ? env.DB.prepare('SELECT * FROM rewards WHERE code = ?').bind(code).first() : null;

export async function check(env, data) { const r = await find(env, readCode(data.code)); return json({ state: state(env, r), ...(r ? about(r) : {}) }); }
export async function redeem(env, data) {
  const code = readCode(data.code), t = now();
  // One UPDATE does the check and the change together, so of any number of tries at once only one can win.
  // Test codes can only be redeemed while rewards are off.
  const r = code && await env.DB.prepare(`UPDATE rewards SET status = 'redeemed', redeemed_at = ?1 WHERE code = ?2 AND status = 'active' AND expires_at > ?1 AND (mode = 'live' OR ?3 = 0) RETURNING *`).bind(t, code, isLive(env) ? 1 : 0).first();
  if (r) return json({ state: 'redeemed_now', ...about(r) });
  const old = await find(env, code); return json({ state: state(env, old), ...(old ? about(old) : {}) }, 409);
}
export async function totals(env) {
  const { results } = await env.DB.prepare("SELECT mode, reward, COUNT(*) AS issued, SUM(status = 'redeemed') AS redeemed FROM rewards GROUP BY mode, reward").all(), t = { live: {}, test: {} };
  for (const m of ['live', 'test']) for (const k of Object.keys(REWARDS.options)) t[m][k] = { name: REWARDS.options[k].name, issued: 0, redeemed: 0 };
  for (const r of results) t[r.mode][r.reward] = { name: REWARDS.options[r.reward]?.name || r.reward, issued: r.issued, redeemed: r.redeemed };
  return json({ live: isLive(env), totals: t });
}
