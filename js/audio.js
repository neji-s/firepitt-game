// All sounds are made with Web Audio. Nothing starts until the first tap.
import * as music from './music.js';
let ac, master, sizzle, noiseBuf, on = true;
export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC();
    master = ac.createGain(); master.gain.value = on ? .7 : 0; const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .004 ? 1 : .35);
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3200; sizzle = ac.createGain(); sizzle.gain.value = 0; src.connect(hp); hp.connect(sizzle); sizzle.connect(master); src.start(); music.wire(ac, master); music.refresh();
  }
  if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {});
}
export const mute = m => { on = !m; if (ac) master.gain.setTargetAtTime(on ? .7 : 0, ac.currentTime, .02); };
export const sleep = s => { if (ac) (s ? ac.suspend() : ac.resume()).catch(() => {}); };
export const setSizzle = n => { if (ac) sizzle.gain.setTargetAtTime(fx ? Math.min(.3, n * .06) : 0, ac.currentTime, .12); };
function tone(f, t = 0, len = .15, { type = 'triangle', vol = .25, to = f } = {}) { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + len); g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + len); o.connect(g); g.connect(master); o.start(s); o.stop(s + len + .02); }
function noise(t, len, freq, vol = .3, to = freq, type = 'bandpass') { const b = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), s = ac.currentTime + t; b.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, s); f.frequency.exponentialRampToValueAtTime(to, s + len); g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.0001, s + len); b.connect(f); f.connect(g); g.connect(master); b.start(s, Math.random()); b.stop(s + len + .02); }
const S = {
  tap: () => tone(520, 0, .06, { vol: .12 }),
  grill: () => { noise(0, .45, 5200, .8, 2400); tone(130, 0, .1, { vol: .2, to: 70 }); },
  perfect: () => { tone(880, 0, .12, { type: 'sine', vol: .2 }); tone(1320, .08, .2, { type: 'sine', vol: .2 }); },
  char: () => noise(0, .3, 1200, .5, 500),
  burnt: () => { noise(0, .6, 900, .9, 200); tone(180, 0, .4, { type: 'sawtooth', vol: .1, to: 70 }); },
  lift: () => tone(300, 0, .1, { vol: .2, to: 520 }),
  glaze: () => { noise(0, .22, 700, .9, 2600); tone(420, .05, .14, { type: 'sine', vol: .16, to: 640 }); },
  add: () => { tone(620, 0, .07, { vol: .18 }); tone(240, 0, .06, { type: 'square', vol: .05 }); },
  done: () => { tone(660, 0, .09, { vol: .2 }); tone(990, .07, .14, { vol: .2 }); },
  bin: () => { tone(200, 0, .14, { type: 'square', vol: .1, to: 80 }); noise(.03, .15, 400, .6); },
  nope: () => { tone(200, 0, .09, { type: 'square', vol: .07 }); tone(160, .1, .12, { type: 'square', vol: .07 }); },
  arrive: () => { tone(1320, 0, .25, { type: 'sine', vol: .14 }); tone(1760, .12, .35, { type: 'sine', vol: .12 }); },
  serve: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .06, .18, { vol: .2 })); for (let i = 0; i < 4; i++) tone(1900 + i * 180, .25 + i * .05, .09, { type: 'sine', vol: .12 }); },
  heat: () => { noise(0, .5, 300, 1, 2200); tone(220, 0, .4, { type: 'sawtooth', vol: .07, to: 660 }); },
  mistake: () => { tone(330, 0, .2, { type: 'sawtooth', vol: .12, to: 220 }); tone(220, .18, .35, { type: 'sawtooth', vol: .12, to: 110 }); },
  feast: () => { [196, 196, 262, 392].forEach((f, i) => tone(f, i * .14, .3, { type: 'sawtooth', vol: .13 })); noise(.4, .7, 400, .8, 2600); },
  win: () => [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .22, { vol: .22 })),
  lose: () => [392, 349, 311, 262].forEach((f, i) => tone(f, i * .18, .3, { vol: .2 })),
  star: () => { tone(988, 0, .1, { vol: .2 }); tone(1480, .07, .25, { vol: .2 }); },
  buy: () => { tone(784, 0, .08, { vol: .2 }); tone(1175, .08, .2, { vol: .2 }); },
};
let fx = true; export const effects = v => { fx = v; };
export const play = n => { if (ac && on && fx && ac.state === 'running') S[n](); };
