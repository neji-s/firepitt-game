const enc = new TextEncoder();
export const now = () => Date.now();
export const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
export const fail = (error, status = 400) => json({ error }, status);
export const randomId = (bytes = 24) => [...crypto.getRandomValues(new Uint8Array(bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
export async function hmac(key, text) { const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(text)))].map(b => b.toString(16).padStart(2, '0')).join(''); }
export async function sameText(a, b) { const k = randomId(16); return await hmac(k, a) === await hmac(k, b); } // comparing one-time hashes leaks nothing through timing
export const cookie = (request, name) => { for (const c of (request.headers.get('cookie') || '').split(';')) { const i = c.indexOf('='); if (c.slice(0, i).trim() === name) return c.slice(i + 1).trim(); } return null; };
export const setCookie = (name, value, seconds, site = 'Lax') => `${name}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=${site}`;
export async function body(request) { if (!(request.headers.get('content-type') || '').startsWith('application/json')) return null; const t = await request.text(); if (t.length > 8000) return null; try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; } catch { return null; } }

// ---- codes ---- 30 letters and numbers with no lookalikes, 10 of them: about 590 trillion combinations
const ABC = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
export function newCode(mode) { let s = ''; while (s.length < 10) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 240 && s.length < 10) s += ABC[b % 30]; return (mode === 'live' ? 'FIRE' : 'TEST') + s; }
export const showCode = c => `${c.slice(0, 4)}-${c.slice(4, 9)}-${c.slice(9)}`;
export function readCode(text) { // accepts a typed code, with or without dashes, or the scanned QR link
  let t = String(text || ''); if (t.length > 200) return null; if (t.includes('#')) t = t.slice(t.lastIndexOf('#') + 1); t = t.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^(FIRE|TEST)[2-9A-Z]{10}$/.test(t) ? t : null;
}
