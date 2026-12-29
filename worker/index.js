// play.firepitt.co.uk: serves the game from dist/ and runs the rewards API.
import * as R from './rewards.js';
import * as S from './staff.js';
import { json, fail, body, now, DAY } from './util.js';

const PLAYER = { '/api/shift/start': R.startShift, '/api/shift/finish': R.finishShift, '/api/claim': R.issueReward, '/api/test/clear': R.clearTest };
const STAFF = { '/api/staff/check': S.check, '/api/staff/redeem': S.redeem };

async function api(request, env, url) {
  const p = url.pathname;
  if (request.method === 'GET') {
    if (p === '/api/config') return R.config(env); if (p === '/api/reward') return R.myReward(env, request);
    if (p === '/api/staff/totals') return await S.loggedIn(env, request) ? S.totals(env) : fail('Please log in', 401);
    return fail('Not found', 404);
  }
  if (request.method !== 'POST') return fail('Not allowed', 405);
  if (request.headers.get('origin') !== url.origin) return fail('Not allowed', 403); // only our own pages may post
  const data = await body(request); if (!data) return fail('Bad request');
  if (Object.hasOwn(PLAYER, p)) return PLAYER[p](env, request, data);
  if (p === '/api/staff/login') return S.login(env, request, data); if (p === '/api/staff/logout') return S.logout(env, request);
  if (Object.hasOwn(STAFF, p)) return await S.loggedIn(env, request) ? STAFF[p](env, data) : fail('Please log in', 401);
  return fail('Not found', 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url); if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try { return await api(request, env, url); } catch (e) { console.error(url.pathname, e.message); return json({ error: 'Something went wrong. Please try again' }, 500); }
  },
  // Keeps only what's needed. The privacy notice quotes these times.
  async scheduled(_event, env) {
    const t = now(); await env.DB.batch([
      env.DB.prepare('DELETE FROM shift_passes WHERE started_at < ?').bind(t - 7 * DAY),
      env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(t - 2 * DAY),
      env.DB.prepare('DELETE FROM staff_sessions WHERE expires_at < ?').bind(t),
      env.DB.prepare('DELETE FROM rewards WHERE expires_at < ?').bind(t - 365 * DAY)]);
  },
};
