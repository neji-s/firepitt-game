// Player side: shift passes, score checks and issuing codes.
import { REWARDS, LEVELS } from '../js/data.js';
import { LIMITS } from './limits.gen.js';
import { checkPerson } from './person.js';
import { now, HOUR, DAY, json, fail, randomId, cookie, setCookie, newCode, showCode } from './util.js';

const DEVICE = '__Host-fp_device', YEAR = 365 * 24 * 3600;
export const isLive = env => env.REWARDS_LIVE === 'on'; // anything else, including a typo, means test mode
const mode = env => isLive(env) ? 'live' : 'test';
const device = request => { const d = cookie(request, DEVICE); return d && /^[0-9a-f]{48}$/.test(d) ? d : null; };
const card = r => r && { code: showCode(r.code), reward: r.reward, test: r.mode !== 'live', status: r.status === 'redeemed' ? 'redeemed' : r.expires_at <= now() ? 'expired' : 'active', created: r.created_at, expires: r.expires_at, redeemed: r.redeemed_at };
const mine = (env, d) => d ? env.DB.prepare('SELECT * FROM rewards WHERE mode = ? AND device = ?').bind(mode(env), d).first() : null;

export async function config(env) { return json({ live: isLive(env), siteKey: env.TURNSTILE_SITE_KEY }); }
export async function myReward(env, request) { return json({ live: isLive(env), reward: card(await mine(env, device(request))) }); }

// Is this score possible on this shift in this much time?
export function believable(shift, score, seconds) {
  if (!Number.isInteger(score) || score < 0) return false;
  if (shift === 'endless') return score <= LIMITS.endlessPerSecond * (seconds + 5);
  const L = LIMITS.shifts[shift]; return !!L && score <= L.max * Math.min(1, (seconds + 5) / L.time);
}
const counts = shift => shift === 'endless' || +shift >= REWARDS.fromShift;
// play.firepitt.co.uk/?test makes winning easy so staff can try it. The server ignores it once rewards are live.
export const QUICK_TARGET = 500;
const qualifies = (env, pass, data) => (counts(pass.shift) && pass.score >= REWARDS.target) || (!isLive(env) && pass.mode === 'test' && data.quick === true && pass.score >= QUICK_TARGET);

export async function startShift(env, request, data) {
  const shift = String(data.shift); if (shift !== 'endless' && !(+shift >= 1 && +shift <= LEVELS.length && String(+shift) === shift)) return fail('Unknown shift');
  let d = device(request); const fresh = !d; if (fresh) d = randomId(24);
  const id = randomId(24); await env.DB.prepare('INSERT INTO shift_passes (id, device, shift, mode, started_at) VALUES (?, ?, ?, ?, ?)').bind(id, d, shift, mode(env), now()).run();
  return json({ pass: id }, 200, fresh ? { 'set-cookie': setCookie(DEVICE, d, YEAR) } : {});
}

export async function finishShift(env, request, data) {
  const d = device(request), pass = d && typeof data.pass === 'string' && await env.DB.prepare('SELECT * FROM shift_passes WHERE id = ? AND device = ?').bind(data.pass, d).first();
  if (!pass) return fail('That shift isn\'t recognised', 404); const t = now();
  if (t - pass.started_at > 6 * HOUR) return fail('That shift was too long ago', 410);
  if (!believable(pass.shift, data.score, (t - pass.started_at) / 1000)) return fail('That score doesn\'t add up', 422);
  // the first score sent is the only one kept
  const r = await env.DB.prepare('UPDATE shift_passes SET finished_at = ?, score = ? WHERE id = ? AND finished_at IS NULL').bind(t, data.score, pass.id).run();
  const score = r.meta.changes ? data.score : pass.score, had = await mine(env, d);
  return json({ won: !had && qualifies(env, { ...pass, score }, data), reward: card(had) });
}

// TURNSTILE_VERIFY_URL is only for local testing behind a proxy. Never set it in Cloudflare.
async function passedTurnstile(env, request, token) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const res = await fetch(env.TURNSTILE_VERIFY_URL || 'https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: token, remoteip: request.headers.get('cf-connecting-ip') || undefined }) });
  const r = await res.json(); if (!r.success) return false;
  if (env.TURNSTILE_SECRET_KEY.startsWith('1x0000')) return true; // Cloudflare's test key, used only on a developer's computer
  return r.hostname === new URL(request.url).hostname && r.action === 'claim';
}

export async function issueReward(env, request, data) {
  const d = device(request), had = await mine(env, d); if (had) return json({ reward: card(had), already: true });
  if (!Object.hasOwn(REWARDS.options, data.reward)) return fail('Pick one of the rewards');
  const pass = d && typeof data.pass === 'string' && await env.DB.prepare('SELECT * FROM shift_passes WHERE id = ? AND device = ?').bind(data.pass, d).first(), t = now();
  // a pass from test mode can't be spent on a live code
  if (!pass || pass.mode !== mode(env) || pass.finished_at === null || !qualifies(env, pass, data)) return fail('This game hasn\'t won a reward', 403);
  if (t - pass.finished_at > DAY) return fail('This win was too long ago. Play again to win', 410);
  if (!await passedTurnstile(env, request, data.turnstile)) return fail('We couldn\'t check you\'re human. Please try again', 403);

  const person = await checkPerson(env, request, data); if (!person.ok) return fail(person.error, 403);

  const code = newCode(mode(env));
  // The unique rules on pass and device make the database refuse a second code, even if two requests race
  await env.DB.prepare('INSERT INTO rewards (code, reward, mode, created_at, expires_at, device, pass_id, shift, score) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING')
    .bind(code, data.reward, mode(env), t, t + REWARDS.days * DAY, d, pass.id, pass.shift, pass.score).run();
  const r = await mine(env, d); return r ? json({ reward: card(r), already: r.code !== code }) : fail('This win has already been claimed', 409);
}

// Test mode only: forget this device's test reward so it can win another. The code itself stays on record.
export async function clearTest(env, request) {
  if (isLive(env)) return fail('Not available', 404); const d = device(request);
  if (d) await env.DB.prepare("UPDATE rewards SET device = NULL WHERE mode = 'test' AND device = ?").bind(d).run(); return json({ ok: true });
}
