// Everything saved on this device. Keys start with "firepitt_" because other games share this domain.
const PRE = 'firepitt_', mem = {};
const get = (k, d) => { try { const v = localStorage.getItem(PRE + k); return v === null ? d : JSON.parse(v); } catch { return k in mem ? mem[k] : d; } };
const set = (k, v) => { mem[k] = v; try { localStorage.setItem(PRE + k, JSON.stringify(v)); } catch { /* private mode: progress lasts until the tab closes */ } };
const num = (v, max = 1e9) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const load = () => ({ coins: num(get('coins', 0)), stars: obj(get('stars', {})), best: obj(get('best', {})), endless: num(get('endless', 0)), upgrades: obj(get('upgrades', {})), sound: get('sound', true) !== false, music: get('music', true) !== false, calm: get('calm', null) });
export const save = load();
export const store = (...keys) => keys.forEach(k => set(k, save[k]));
export function reset() { Object.assign(save, { coins: 0, stars: {}, best: {}, endless: 0, upgrades: {} }); store('coins', 'stars', 'best', 'endless', 'upgrades'); }
