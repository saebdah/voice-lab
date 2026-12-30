/* Voice production lab, Assessment: one voice on every instrument, and small drawing helpers shared by the test tabs. Mounted by production.js. */
window.AssessKit = { // colours say which part of the voice a signal belongs to: air, folds, sound, nerve
  AIR: '#8fd3e8', FOLD: '#ff6a4d', SOUND: '#ffd166', NERVE: '#a6e3a1', INK: '#fff', SOFT: '#b9cdd2', GRID: '#ffffff22',
  curve(g, y, x0, w, Y, c, lw = 2.6, from = 0, to = y.length) { g.beginPath(); const n = to - from, k = Math.max(1, Math.floor(n / w / 3)); for (let i = 0; i < n; i += k) { const X = x0 + i / (n - 1) * w, V = Y(y[from + i]); i ? g.lineTo(X, V) : g.moveTo(X, V); } g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); },
  /* dense signals: one upright line for each pixel column, from the lowest to the highest value */
  dense(g, y, x0, w, mid, k, c, from = 0, to = y.length) { const n = to - from; if (n / w < 3) return this.curve(g, y, x0, w, v => mid - v * k, c, 1.6, from, to); g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); for (let p = 0; p < w; p++) { const a = from + Math.floor(p / w * n), b = Math.min(to, from + Math.ceil((p + 1) / w * n) + 1); let lo = 1e9, hi = -1e9; for (let i = a; i < b; i++) { if (y[i] < lo) lo = y[i]; if (y[i] > hi) hi = y[i]; } g.moveTo(x0 + p + .5, mid - hi * k - .5); g.lineTo(x0 + p + .5, mid - lo * k + .5); } g.stroke(); },
  hline(g, x0, x1, y, c = '#ffffff22', dash) { g.strokeStyle = c; g.lineWidth = 1; g.setLineDash(dash || []); g.beginPath(); g.moveTo(x0, Math.round(y) + .5); g.lineTo(x1, Math.round(y) + .5); g.stroke(); g.setLineDash([]); },
  vline(g, x, y0, y1, c = '#fff', lw = 1.5, dash) { g.strokeStyle = c; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); g.setLineDash([]); },
  /* the larynx through the scope, from one row of VoiceSignals.cycle().s */
  eye(gl, c, s, gap, ph) { if (!gl || !gl.ready() || !c.clientWidth) return; const K = 333, k = Math.max(-.01, gap) / 2.8; gl.draw({ tex: 'b', Z: 285, C: [666, 345], size: Math.round(Math.max(280, Math.min(760, c.clientWidth * Math.min(2, devicePixelRatio || 1))) / 20) * 20, ab: [0, 0], bow: [0, 0], amp: [1, 1], wav: [1, 1], mem: 1, pg: 1, gain: 1.05, dark: 0, soft: -.4, time: 3, fv: 0, ap: 0, red: 0, cover: 0, lesions: [], samples: [[(k + s[0]) * K, (k + s[1]) * K, (k + s[2]) * K, (k + s[3]) * K, ph]] }); },
  scope(id) { const c = document.getElementById(id); let gl = null; try { gl = window.ImagingScope && ImagingScope.make(c, 'imaging/'); } catch (e) { console.error(e); } if (!gl) c.parentElement.innerHTML = '<img src="imaging/voicing.jpg" alt="Vocal folds during voice">'; return gl; },
  press(root, k, v) { root.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === String(v))); },
  /* short questions: the first answer counts, and the reason is always shown */
  quiz: (Q, id) => Q.map(([q, a, r, why], i) => `<div class="at-ask"><p><b>${q}</b></p><div class="pl-chips" role="group" aria-label="Answers">${a.map((t, k) => `<button data-qz="${id}-${i}" data-ok="${+(k === r)}">${t}</button>`).join('')}</div><p class="res" id="qz-${id}-${i}" data-why="${why}" aria-live="polite"></p></div>`).join(''),
  answer(b) { if (!b.dataset.qz) return false; const g = b.parentElement, o = document.getElementById('qz-' + b.dataset.qz); for (const x of g.children) { x.classList.remove('wrong'); if (x.dataset.ok === '1') x.classList.add('right'); } if (b.dataset.ok !== '1') b.classList.add('wrong'); o.textContent = (b.dataset.ok === '1' ? 'Correct. ' : 'Not this one. ') + o.dataset.why; return true; },
  /* microphone: collects samples until stop() or max seconds, then hands them over */
  async mic(L, stream, max, tick, end) {
    const ac = L.audio(); await ac.resume(); const src = ac.createMediaStreamSource(stream), p = ac.createScriptProcessor(4096, 1, 1), z = ac.createGain(), C = []; z.gain.value = 0; let over = false;
    const me = { stop(drop) { if (over) return; over = true; try { p.disconnect(); src.disconnect(); z.disconnect(); } catch (e) {} stream.getTracks().forEach(t => t.stop()); const x = new Float32Array(C.length * 4096); C.forEach((c, i) => x.set(c, i * 4096)); if (!drop) end({ x, sr: ac.sampleRate }); } };
    p.onaudioprocess = e => { if (over) return; C.push(new Float32Array(e.inputBuffer.getChannelData(0))); const t = C.length * 4096 / ac.sampleRate; tick(t, C); if (t >= max) me.stop(); }; src.connect(p).connect(z).connect(ac.destination); return me;
  },
  goto: (k, t) => `<button class="lab-link" data-tab="${k}">${t}</button>`
};
window.AssessLab = (() => {
const $ = i => document.getElementById(i), A = window.AssessKit, S = window.VoiceSignals;
let L, M, root, gl = null, now = 'ok', t = 0, run = true; const memo = {};
/* fold settings as elsewhere in the lab. emg: how many motor units of the thyroarytenoid answer, and how hard they are asked */
const VOICES = {
 ok: { n: 'Healthy voice', f: { ps: 8, q: 1, gap: .05, asym: 1 }, e: { units: 60, drive: .5 },
  r: ['The folds meet in every cycle and open evenly.', 'A steady pattern that repeats itself.', 'Air comes in separate pulses and stops while the folds are closed.', 'A clear rise when the folds touch and a slower fall as they peel apart.', 'Many units fire together and fill the trace.'],
  sum: 'All five agree: the folds close, the air is cut into pulses, and the muscle has its nerve. This is your reference for the other voices.' },
 para: { n: 'One fold paralysed', f: { ps: 8, q: .95, gap: .125, asym: .8 }, e: { units: 3, drive: .6, spont: 5 },
  r: ['One fold rests to the side, so the folds never meet.', 'Weak, with little energy in the high harmonics.', 'Air leaks through the whole cycle. The flow never returns to zero.', 'Almost no contact, so the curve is tiny. Do not calculate anything from it.', 'Only a few units answer on the affected side.'],
  sum: 'Endoscopy shows a fold that does not move. Airflow shows how much the gap costs. EMG helps the team tell a nerve injury from a stuck joint, and it helps them judge the chance of recovery.' },
 tight: { n: 'Muscle tension', f: { ps: 14, q: 1.1, gap: -.02, asym: 1 }, e: { units: 60, drive: .9 },
  r: ['The folds are pressed and stay closed for longer.', 'Loud and sharp for the effort. The strain is heard, not measured here.', 'Short, narrow pulses of air.', 'Contact lasts longer in each cycle.', 'Strong activity, but healthy units. The nerve is fine.'],
  sum: 'Nothing is broken, but everything works too hard. High pressure with a long closed phase points to how the voice is used. Endoscopy is needed first, to rule out a lesion under the tension.' },
 nod: { n: 'Nodules', f: { ps: 9, q: 1, gap: .1, asym: .93 }, e: { units: 60, drive: .6 },
  r: ['The edges meet late and leave gaps in front of and behind the swellings.', 'Breathy, with small differences from cycle to cycle.', 'High airflow, with a leak that is still there while the folds close.', 'Shorter and lower contact than the healthy voice.', 'Normal. Nodules do not affect the nerve.'],
  sum: 'Only endoscopy can show the nodules. The other tests show what the nodules do to the voice, so they are the ones to repeat after therapy.' },
 weak: { n: 'Too little breath', f: { ps: 4.5, q: 1, gap: .05, asym: 1 }, e: { units: 60, drive: .35 },
  r: ['The folds move less, but they are straight and still meet.', 'Quiet. The pattern is regular.', 'Small pulses, because the pressure is low.', 'Normal shape.', 'Normal units, asked for less.'],
  sum: 'The folds look and work normally. The low lung pressure explains the soft voice, so look at the power: watch the breathing, and estimate the pressure in Aerodynamics.' },
 high: { n: 'High pitch', f: { ps: 12, q: 1.9, gap: .04, asym: 1 }, e: { units: 60, drive: .45 },
  r: ['Longer, tenser folds with small, fast movements.', 'More cycles in the same time.', 'Many small pulses.', 'More frequent, narrower waves.', 'The cricothyroid does most of this work. It has its own nerve and its own needle position.'],
  sum: 'A healthy voice at a higher pitch. Every number has changed, although nothing is wrong. This is why you must record pitch and loudness together with every other measure.' }
};
const LANES = [['area', 'Endoscopy', 'Do the folds move and close?', 'examine', A.FOLD], ['snd', 'Acoustics', 'What reaches the listener?', 'acoustics', A.SOUND], ['flow', 'Aerodynamics', 'How much air does it cost?', 'aero', A.AIR], ['egg', 'EGG', 'How long do the folds touch?', 'egg', '#ff9d86'], ['emg', 'EMG', 'Does the nerve reach the muscle?', 'emg', A.NERVE]];
const MS = 40, PRE = 30;
function data(k = now) {
  if (memo[k]) return memo[k]; const v = VOICES[k], f = { ...v.f, rate: .88, vol: 1 }, c = S.cycle(M, f, MS + PRE), o = Math.round(PRE / c.dt), cut = a => a.slice(o), l = S.lips(M, c, { place: 4.51, rise: .87, lips: 1, scale: 1 }, PRE), s = M.settle(f), T = 1000 / s.f0;
  const d = { dt: c.dt, area: cut(c.area), flow: cut(c.flow), egg: cut(c.egg), s: cut(c.s), snd: l.x, peak: l.peak, T, loop: Math.floor(MS / T) * T, set: s, q: S.quotient(cut(c.egg), c.dt), span: Math.max(...c.egg) - Math.min(...c.egg), emg: S.emg({ sec: 1, units: v.e.units, spont: v.e.spont || 0, poly: v.e.units < 9 ? .2 : 0, drive: () => v.e.drive, seed: 21 }) };
  d.turn = S.turns(d.emg); return memo[k] = d;
}
const X0 = 14;
function lane(k, col) {
  return (g, w, h) => {
    const d = data(), ref = data('ok'), W = w - X0 * 2, Y0 = 12, H = h - 24;
    if (k === 'emg') { const m = Y0 + H / 2; A.hline(g, X0, X0 + W, m); A.dense(g, d.emg, X0, W, m, H / 2 / 900, col); return; }
    const y = d[k], top = { area: .28, flow: 900, egg: 1, snd: Math.max(ref.peak * 1.5, .012) }[k], Y = k === 'snd' ? v => Y0 + H / 2 - v / top * H / 2 : v => Y0 + H - v / top * H;
    A.hline(g, X0, X0 + W, Y(0)); g.fillStyle = '#ffffff10'; let a = -1; for (let i = 0; i <= d.area.length; i++) { const shut = i < d.area.length && d.area[i] <= 1e-4; if (shut && a < 0) a = i; if (!shut && a >= 0) { g.fillRect(X0 + a / d.area.length * W, 0, (i - a) / d.area.length * W, h); a = -1; } }
    A.curve(g, y, X0, W, Y, col, 2.6); const i = Math.min(y.length - 1, Math.round(t / d.dt)), x = X0 + i / (y.length - 1) * W; A.vline(g, x, 0, h, '#ffffffaa'); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, Y(y[i]), 5, 0, 7); g.fill();
  };
}
function clock(g, w, h, dt) { // the first lane keeps the time for all of them, including the endoscope
  const d = data(); if (run && dt) t = (t + dt * 3.2) % d.loop; lane('area', A.FOLD)(g, w, h); const i = Math.min(d.s.length - 1, Math.round(t / d.dt)); A.eye(gl, $('as-eye'), d.s[i], VOICES[now].f.gap, (t % d.T) / d.T);
}
function show() {
  const d = data(), ref = data('ok'), v = VOICES[now], db = 20 * Math.log10(d.peak / ref.peak), rel = S.avg(d.flow) / S.avg(ref.flow), good = d.span > .15 && d.q; A.press(root, 'av', now);
  const N = { area: d.set.closed > .02 ? `Closed ${Math.round(d.set.closed * 100)}% of the cycle` : 'Never closed', snd: `${Math.round(d.set.f0)} Hz${now === 'ok' ? '' : `, ${db > 0 ? '+' : '−'}${Math.abs(db).toFixed(0)} dB`}`, flow: now === 'ok' ? 'Reference airflow' : `${rel.toFixed(1)} × healthy airflow`, egg: good ? `In contact ${Math.round(d.q.cq * 100)}%` : 'Too weak to read', emg: `${Math.round(d.turn / 10) * 10} turns per second` };
  LANES.forEach(([k], i) => { $('as-n-' + k).textContent = N[k]; $('as-r-' + k).textContent = v.r[i]; }); $('as-sum').textContent = v.sum;
}
return {
  VOICES,
  build(el, lab) {
    root = el; L = lab; M = L.M; L.WORD.assess = 'Hear this voice';
    L.PLAY.assess = () => ({ folds: { ...VOICES[now].f, rate: .88, vol: 1 }, tract: { place: 4.51, rise: .87, lips: 1, scale: 1 }, mouth: true });
    el.innerHTML = `<section class="pl-sec first"><h2>One voice on every instrument</h2><p>Each test looks at the same vibration from a different side. Change the voice and see which tests notice.</p>
     <div class="pl-stage"><div class="pl-bar im-top"><span class="pl-seg as-voices" role="group" aria-label="Voice">${Object.keys(VOICES).map(k => `<button data-av="${k}">${VOICES[k].n}</button>`).join('')}</span></div>
      <div class="as-main"><div class="as-eye"><div><canvas id="as-eye" role="img" aria-label="Endoscopic view of the vocal folds, moving in time with the graphs"></canvas></div><p>Slowed about 300 times. The line on each graph marks this moment.</p><div class="as-go"><button class="pl-hear" data-hear="assess" aria-pressed="false">Hear this voice</button><button id="as-run">Pause</button></div></div>
      <div class="as-lanes">${LANES.map(([k, n, q, tab, c]) => `<div class="as-lane"><div class="as-what"><b style="color:${c}">${n}</b><span>${q}</span><button data-tab="${tab}" aria-label="Open ${n}">Open</button></div><canvas id="as-${k}" role="img" aria-label="${n} signal for this voice"></canvas><div class="as-read"><b id="as-n-${k}"></b><span id="as-r-${k}"></span></div></div>`).join('')}</div></div>
      <p class="as-key">Pale bands: the folds are closed. The first four graphs share the same 40 ms. EMG is slower to read, so it shows one full second.</p></div>
     <p class="pl-say as-sum" id="as-sum" aria-live="polite"></p><p class="im-note">All signals are simulated by the lab’s fold model. Use them to compare voices, not as patient norms. The larynx is a real picture (James P. Thomas, CC BY 3.0), moved by the model.</p></section>
     <section class="pl-sec"><h2>Which test answers which question?</h2><p>Start with the patient’s story and your ears. Then choose the test that answers the question you still have.</p>
      <div class="im-scroll"><table class="im-tab lab-exam as-which"><thead><tr><th>Test</th><th>What you do</th><th>What it tells you</th><th>What it cannot tell you</th></tr></thead><tbody>
      ${[['Listen and ask', 'Take the history, rate the voice with CAPE-V or GRBAS, and ask about its effect on daily life, for example with the VHI-10.', 'What the patient hears, needs and does with the voice.', 'The cause.'],
       [A.goto('examine', 'Endoscopy'), 'Look with a mirror, a rigid telescope through the mouth, or a flexible scope through the nose. Add stroboscopy to see the vibration.', 'Movement, closure, lesions and the mucosal wave. A diagnosis starts here.', 'How much air or pressure the voice needs.'],
       [A.goto('acoustics', 'Acoustics'), 'Record a held vowel and a read passage in a quiet room.', 'Pitch, regularity and noise, as numbers you can repeat after treatment.', 'The cause. Very different larynges can give the same number.'],
       [A.goto('aero', 'Aerodynamics'), 'Seal a mask on the face, place a tube behind the lips, and ask for /pi pi pi/.', 'The pressure and airflow that the voice needs, and how efficient it is.', 'Where the leak or the tension is.'],
       [A.goto('egg', 'EGG'), 'Place two electrodes on the neck, one on each side of the thyroid cartilage.', 'When the folds touch and part, without entering the body.', 'Which part of the folds touches, or how wide they open.'],
       [A.goto('emg', 'EMG'), 'A trained physician puts a thin needle into a laryngeal muscle while the patient makes a voice and sniffs.', 'Whether the nerve reaches the muscle, and whether it is recovering.', 'What the voice sounds like, or how the cover vibrates.']].map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table></div>
      <p class="im-note">Follows the recommended protocol of the American Speech-Language-Hearing Association for laryngeal imaging, acoustics and aerodynamics (Patel et al., 2018, <a href="https://doi.org/10.1044/2018_AJSLP-17-0009" target="_blank" rel="noopener">doi 10.1044/2018_AJSLP-17-0009</a>). EGG and EMG are added tests for selected patients.</p></section>`;
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.av) { now = b.dataset.av; t = 0; show(); if (L.playing() === 'assess') L.send(); } else if (b.id === 'as-run') { run = !run; b.textContent = run ? 'Pause' : 'Play'; } });
    gl = A.scope('as-eye'); L.board('as-area', clock); for (const [k, , , , c] of LANES.slice(1)) L.board('as-' + k, lane(k, c)); show();
  }, enter() {}, leave() {}, peek: data
};
})();
