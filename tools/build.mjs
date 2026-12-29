// Builds the site for Cloudflare: copies the public files into dist/ and works out the highest believable scores.
import { cpSync, rmSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as D from '../js/data.js';
import { play } from './balance.mjs';
import { playAhead } from './bulkbot.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

rmSync('dist', { recursive: true, force: true }); mkdirSync('dist');
for (const f of ['index.html', 'manifest.webmanifest', 'css', 'js', 'assets', 'vendor']) cpSync(f, 'dist/' + f, { recursive: true });
cpSync('pages', 'dist', { recursive: true });

// Superhumanly fast bots with every upgrade set the ceiling. It follows js/data.js, so editing a shift updates it too.
const ups = Object.fromEntries(Object.entries(D.UPGRADES).map(([k, u]) => [k, u.values.length])), seeds = Array.from({ length: 24 }, (_, i) => i * 17 + 3);
const best = L => Math.max(...seeds.map(k => playAhead(L, .2, ups, k).score), ...seeds.map(k => play(L, { tap: .25, slip: 0 }, ups, k).score));
const shifts = Object.fromEntries(D.LEVELS.map((L, i) => [i + 1, { max: Math.ceil(best(L) * 1.25), time: L.time }]));
const rate = Math.max(...seeds.slice(0, 8).map(k => { const r = playAhead(D.ENDLESS, .2, ups, k, 400); return r.score / r.time; }), ...seeds.slice(0, 8).map(k => { const r = play(D.ENDLESS, { tap: .25, slip: 0 }, ups, k); return r.score / r.time; }));
const out = `// Made by tools/build.mjs. Do not edit.\nexport const LIMITS = ${JSON.stringify({ shifts, endlessPerSecond: Math.ceil(rate * 1.4) })};\n`;
if (!existsSync('worker/limits.gen.js') || readFileSync('worker/limits.gen.js', 'utf8') !== out) writeFileSync('worker/limits.gen.js', out);
console.log('Built dist/. Score limits:', Object.values(shifts).map(s => s.max).join(', '), '| Endless per second:', Math.ceil(rate * 1.4));
