// Original music, written for this game and played live with Web Audio. No samples or recordings.
// A one-drop groove in D minor. Layers join as the Heat combo climbs.
const BPM = 100, STEP = 60 / BPM / 4, hz = m => 440 * Math.pow(2, (m - 69) / 12);
const ROOTS = [38, 38, 41, 43, 38, 38, 34, 33];               // one bass root per bar
const CHORDS = [[62, 65, 69], [62, 65, 69], [60, 65, 69], [62, 67, 71], [62, 65, 69], [62, 65, 69], [62, 65, 70], [61, 64, 69]];
const BASS = [[0, 0, 3], [3, 0, 1], [6, 7, 2], [10, 0, 2], [13, 12, 1], [14, 7, 2]], BASS_B = [[0, 0, 2], [4, 12, 1], [6, 7, 2], [8, 0, 2], [12, 3, 2], [14, 5, 2]];
const SCALE = [74, 77, 79, 81, 84, 86];
let ac, bus, filter, noise, timer = null, step = 0, next = 0, riff = [], swing = STEP * .14;
export const state = { on: true, mode: 'menu', heat: 1, hurry: false };

export function wire(ctx, out) {
  ac = ctx; bus = ac.createGain(); bus.gain.value = 0; filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 9000; bus.connect(filter); filter.connect(out);
  noise = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function env(g, t, vol, len, attack = .004) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); }
function osc(type, f, t, len, vol, { to = f, cut = 0, attack } = {}) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len * .6); env(g, t, vol, len, attack); if (cut) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(cut * 2.4, t); l.frequency.exponentialRampToValueAtTime(cut, t + len * .7); o.connect(l); l.connect(g); } else o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .03); }
function hiss(t, len, freq, vol, type = 'highpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; env(g, t, vol, len, .002); s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * .3); s.stop(t + len + .02); }
// a fresh little melody every eight bars, always from the same scale
function newRiff() { let p = 2; const a = []; for (const s of [0, 3, 6, 10, 12]) if (Math.random() < .8) { p = Math.max(0, Math.min(5, p + Math.floor(Math.random() * 5) - 2)); a.push([s, SCALE[p]]); } return a; }
export function schedule(n, t) {
  const s = n % 16, bar = Math.floor(n / 16) % 8, menu = state.mode === 'menu', h = menu ? 0 : state.heat; if (s % 2) t += swing; if (n % 128 === 0 || !riff.length) riff = newRiff();
  for (const [at, up, len] of (bar % 4 === 3 ? BASS_B : BASS)) if (at === s) osc('triangle', hz(ROOTS[bar] + up), t, STEP * len + .07, menu ? .34 : .46, { cut: 420, attack: .008 });
  if (s % 4 === 2) for (const m of CHORDS[bar]) osc('square', hz(m), t, .1, menu ? .06 : .075, { cut: 1700 });          // off-beat chop
  if (s % 2 === 0) hiss(t, .035, 7500, s % 4 === 2 ? .07 : .035);                                                        // shaker
  if (menu) return;
  if (s === 0 || s === 8 || (h >= 3 && s % 4 === 0)) osc('sine', 130, t, .2, .6, { to: 44 });                            // kick
  if (s === 8 || (h >= 2 && s === 15 && bar % 2)) { hiss(t, .13, 1700, .2, 'bandpass'); osc('triangle', 210, t, .09, .14, { to: 140 }); } // snare
  if (h >= 2 && s % 4 === 2) hiss(t, .09, 9000, .07);                                                                    // open hat
  if (h >= 3 && s % 4 === 3) osc('square', hz(CHORDS[bar][s % 3] + 12), t, .06, .05, { cut: 2400 });
  if (h >= 4) for (const [at, m] of riff) if (at === s) { osc('sine', hz(m), t, .32, .2); osc('sine', hz(m) * 4, t, .06, .06); }  // marimba riff
  if (h >= 5 && s % 2 === 0) { const c = CHORDS[bar]; osc('sawtooth', hz(c[(n / 2) % 3] + 12), t, .11, .055, { cut: 2600 }); }     // full heat
  if (h >= 5 && s === 0 && bar === 0) hiss(t, .9, 5000, .1);
}
function tick() { if (!ac || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + .06; while (next < ac.currentTime + .18) { schedule(step++, next); next += STEP / (state.hurry ? 1.12 : 1); } }
export function refresh() { // call after changing `state`
  if (!ac) return; const go = state.on; bus.gain.setTargetAtTime(go ? (state.mode === 'pause' ? .4 : .85) : 0, ac.currentTime, .15); filter.frequency.setTargetAtTime(state.mode === 'pause' ? 420 : 9000, ac.currentTime, .1);
  if (go && !timer) { next = 0; timer = setInterval(tick, 50); } if (!go && timer) { clearInterval(timer); timer = null; }
}
export const STEP_SECONDS = STEP;
