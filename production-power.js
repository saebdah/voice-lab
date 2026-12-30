/* Voice production lab: power. One breath of speech, and how the clinic estimates lung pressure. Mounted by production.js. */
window.PowerLab = (() => {
const $ = i => document.getElementById(i);
let L, M, C, root, clamp, lerp, live = false;
/* lung volumes are % of vital capacity. 38% is where the chest rests after a quiet breath out. */
const REST = 38, S = { ps: 7, from: 55, len: 4, vc: 100, mus: 100, leak: 0 };
const EX = {
 talk: ['Comfortable sentence', {}, 'A small breath is enough. The chest springs back by itself and gives most of the pressure, and the sentence ends near the resting level.'],
 max: ['Longest /a/', { from: 98, len: 99 }, 'After a full breath the chest springs back too hard. The inspiratory muscles must hold it back at first. At the end, the expiratory muscles squeeze out the last air.'],
 loud: ['Call across a room', { ps: 15, from: 80, len: 4 }, 'A loud voice needs about twice the pressure. The speaker takes a deeper breath and pushes with the abdomen and rib cage sooner.'],
 small: ['Small lungs', { vc: 35, from: 90, len: 99 }, 'The vital capacity is about a third of normal, as in severe restrictive lung disease. The pressure is fine, but the air soon runs out, so phrases are short.'],
 weak: ['Weak breathing muscles', { mus: 7, from: 75, len: 99 }, 'The chest still springs back, so the voice starts well. When recoil runs out, the weak muscles cannot keep up the pressure. The voice fades and stops with air still in the lungs.'],
 leak: ['Healthy lungs, leaking folds', { leak: 1, from: 98, len: 99 }, 'The power is normal. The folds do not close, so air escapes about twice as fast and phonation is short. The patient says “I run out of breath”, but the problem is the source.']
};
/* passive recoil of chest and lungs in cmH2O. Shape after Rahn et al. (1946); values are rounded for teaching */
const REC = [[0, -34], [10, -20], [20, -11], [38, 0], [55, 7], [70, 13], [80, 18], [90, 24], [100, 33]];
const recoil = v => { v = clamp(v, 0, 100); let i = 0; while (i < REC.length - 2 && REC[i + 1][0] < v) i++; const a = REC[i], b = REC[i + 1]; return lerp(a[1], b[1], (v - a[0]) / (b[0] - a[0])); };
const memo = {};
/* a louder voice also presses the folds together more firmly */
const gapAt = ps => S.leak ? .125 : Math.max(-.02, .05 - .006 * Math.max(0, ps - 7));
function atPressure(ps) { const k = Math.round(ps * 2) / 2, id = k + '|' + S.leak; return memo[id] || (memo[id] = M.settle({ ps: k, q: 1, gap: gapAt(k), asym: 1 }, 300)); }
let plan = null, play = -1, startAt = 0;
function think() { // the whole breath, worked out before it is played
  const sp = L.SPK[L.speaker()], vc = sp.vc * S.vc / 100, dt = .05, out = []; let v = REST, t = 0;
  const up = (S.from - REST) / (S.from > 80 ? 62 : 50) + .35, rows = (kind, ps) => out.push({ t, v, kind, ps, rec: recoil(v) });
  for (; t < .6; t += dt) rows('in', 0);
  for (const t0 = t; t < t0 + up; t += dt) { const u = (t - t0) / up; v = lerp(REST, S.from, u * u * (3 - 2 * u)); rows('in', -2 * Math.sin(Math.PI * u)); }
  const on = t; let used = 0, why = 'end', flowSum = 0, n = 0;
  for (; t < on + 60; t += dt) {
    const push = S.mus / 100 * (30 + 90 * v / 100), hold = S.mus / 100 * (30 + 70 * (1 - v / 100)), rec = recoil(v), ps = Math.max(Math.min(S.ps, rec + push), rec - hold), f = atPressure(ps);
    if (!f.vib || ps < 2.6) { why = v < 10 ? 'air' : 'fade'; break; }
    rows('voice', ps); const q = f.mean * sp.vol; flowSum += q; n++; used += q * dt / 1000; v -= q * dt / 1000 / vc * 100;
    if (t - on >= S.len) { why = 'done'; break; } if (v <= 3) { why = 'air'; break; }
  }
  const off = t, a = out.find(r => r.kind === 'voice'), z = [...out].reverse().find(r => r.kind === 'voice'); const back = v;
  for (; t < off + 1.2; t += dt) { const u = (t - off) / 1.2; v = lerp(back, REST, u * u * (3 - 2 * u)); rows('out', 0); }
  plan = { out, on, off, dur: t, used, why, flow: n ? flowSum / n : 0, a, z, vc };
  const mus = r => r ? r.ps - r.rec : 0, word = m => m < -1 ? 'Holding back' : m > 1 ? 'Pushing' : 'Almost none';
  $('pw-t').textContent = (off - on).toFixed(1) + ' s'; $('pw-u').textContent = used.toFixed(2) + ' L'; $('pw-f').textContent = Math.round(plan.flow / 10) * 10 + ' mL/s';
  $('pw-e').textContent = why === 'done' ? 'Speaker stopped' : why === 'air' ? 'Air ran out' : 'Pressure too low';
  $('pw-a').textContent = word(mus(a)); $('pw-z').textContent = word(mus(z));
  for (const k of ['ps', 'from', 'vc', 'mus']) $('pw-' + k).value = S[k];
  $('pw-ps-o').textContent = S.ps + ' cmH₂O'; $('pw-from-o').textContent = S.from + '% of vital capacity'; $('pw-vc-o').textContent = `${vc.toFixed(1)} L (${S.vc}%)`; $('pw-mus-o').textContent = S.mus + '% of normal';
  const cur = Object.keys(EX).find(k => { const e = { ps: 7, from: 55, len: 4, vc: 100, mus: 100, leak: 0, ...EX[k][1] }; return Object.keys(e).every(x => e[x] === S[x]); });
  mark('ex', cur || ''); mark('len', S.len > 9 ? '99' : '4'); mark('leak', S.leak);
  $('pw-say').textContent = cur ? EX[cur][2] : why === 'fade' ? 'The pressure fell below what the folds need, so the voice stopped before the air ran out.' : why === 'air' ? 'The voice stopped because the lungs were empty.' : 'The speaker finished with air to spare.';
}
const mark = (k, v) => root.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === String(v)));
const nowRow = () => play < 0 || !plan ? null : plan.out[Math.min(plan.out.length - 1, Math.round(play / .05))];
function chest(g, w, h) {
  const r = nowRow(), v = r ? r.v : REST, s = Math.min(w / 760, h / 1000), x = w / 2 - 520 * s, y = h - 1490 * s, voiced = r && r.kind === 'voice', inn = r && r.kind === 'in' && r.v > REST + .5;
  L.body(g, x, y, s, clamp((v - 5) / 95) * 1.25, { filter: .3 });
  const X = p => [x + p[0] * s, y + p[1] * s], t = performance.now() / 1000;
  if (r && (voiced || inn)) for (let i = 0; i < 34; i++) { const u = ((i / 34 + t * (inn ? -.55 : .16)) % 1 + 1) % 1, p = X(L.track(L.LOW, u)); g.fillStyle = '#fff'; g.strokeStyle = '#1c6f8c'; g.lineWidth = 1.2; g.beginPath(); g.arc(p[0] + Math.sin(i * 9) * 10 * s, p[1], Math.max(1.8, 5 * s), 0, 7); g.fill(); g.stroke(); }
  const st = !r ? 'At rest' : inn ? 'Breathing in' : voiced ? (r.ps - r.rec < -1 ? 'Inspiratory muscles hold back' : r.ps - r.rec > 1 ? 'Expiratory muscles push' : 'Recoil does the work') : 'Back to rest';
  g.font = '600 16px Inter, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#17333b'; g.strokeText(st, 20, 30);
  L.text(g, st, 20, 30, { w: 600, s: 16 }); L.text(g, `${Math.round(v)}% of vital capacity`, 20, 52, { c: C.quiet });
  if (voiced) { const m = r.ps - r.rec, len = clamp(Math.abs(m) / 25, 0, 1) * 90 * s + 16; if (Math.abs(m) > 1) for (const [px, dir] of [[185, 1], [855, -1]]) { const p = X([px, 1120]); L.arrow(g, p[0] - (m < 0 ? 0 : dir * len), p[1], (m > 0 ? 1 : -1) * dir * len, '#fff', 8 * s + 2); } }
}
function graph(g, w, h) {
  if (!plan) return; const P = plan, x0 = 46, W = w - x0 - 18, X = t => x0 + t / P.dur * W, small = w < 520;
  const y1 = 44, h1 = h * .3, y2 = y1 + h1 + 66, h2 = h - y2 - 34, V = v => y1 + h1 - v / 100 * h1, sp = P.out.filter(r => r.kind === 'voice'), top = Math.max(12, ...sp.map(r => Math.max(r.ps, r.rec) + 4)), bot = Math.min(-4, ...sp.map(r => r.rec - 3)), Q = p => y2 + (top - clamp(p, bot, top)) / (top - bot) * h2;
  L.text(g, 'Air in the lungs', x0, 24, { w: 600, s: 15 }); L.text(g, small ? '% of capacity' : '% of vital capacity', w - 18, 24, { a: 'right', s: 13, c: C.quiet });
  g.fillStyle = '#ffffff0f'; g.fillRect(X(P.on), y1, X(P.off) - X(P.on), h1); g.fillRect(X(P.on), y2, X(P.off) - X(P.on), h2); L.text(g, 'voice', (X(P.on) + X(P.off)) / 2, y1 + 16, { a: 'center', s: 13, c: C.quiet });
  g.lineWidth = 1; for (const v of [0, 100]) { g.strokeStyle = '#ffffff22'; g.beginPath(); g.moveTo(x0, V(v)); g.lineTo(w - 18, V(v)); g.stroke(); L.text(g, v + '', x0 - 8, V(v) + 5, { a: 'right', s: 13, c: C.quiet }); }
  g.setLineDash([5, 5]); g.strokeStyle = '#ffffff77'; g.beginPath(); g.moveTo(x0, V(REST)); g.lineTo(w - 18, V(REST)); g.stroke(); g.setLineDash([]); L.text(g, 'rest', x0 - 8, V(REST) + 5, { a: 'right', s: 13, c: C.quiet });
  const line = (rows, y, col, lw, dash) => { g.beginPath(); rows.forEach((r, i) => i ? g.lineTo(X(r.t), y(r)) : g.moveTo(X(r.t), y(r))); g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.lineJoin = 'round'; g.stroke(); g.setLineDash([]); };
  line(P.out, r => V(r.v), C.power, 3);
  L.text(g, 'Pressure', x0, y2 - 18, { w: 600, s: 15 }); L.text(g, 'cmH₂O', w - 18, y2 - 18, { a: 'right', s: 13, c: C.quiet });
  for (const p of [-20, -10, 0, 10, 20, 30].filter(p => p >= bot && p <= top && (top - bot < 45 || p % 20 === 0))) { g.strokeStyle = '#ffffff22'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, Q(p)); g.lineTo(w - 18, Q(p)); g.stroke(); L.text(g, p + '', x0 - 8, Q(p) + 5, { a: 'right', s: 13, c: C.quiet }); }
  // the gap between recoil and the pressure of the voice is what the muscles supply
  for (const sign of [-1, 1]) { g.fillStyle = sign < 0 ? '#ffffff33' : '#8fd3e84d'; const a = sp.filter(r => (r.ps - r.rec) * sign >= 0); if (a.length < 2) continue; g.beginPath(); a.forEach((r, i) => i ? g.lineTo(X(r.t), Q(r.ps)) : g.moveTo(X(r.t), Q(r.ps))); [...a].reverse().forEach(r => g.lineTo(X(r.t), Q(r.rec))); g.closePath(); g.fill(); }
  line(sp, r => Q(r.rec), '#fff', 2, [6, 5]); line(sp, r => Q(r.ps), C.power, 4);
  const k = h2 / (top - bot), px = W / P.dur * .05; // how far along the line the gap stays tall enough for a name
  const at = side => { const a = sp.filter(r => (r.ps - r.rec) * side * k > 21); return a.length * px > 128 ? { a, long: a.length * px > 200 } : null; };
  const lab = (s, x, y, a, o) => L.text(g, s, a === 'left' ? Math.max(x0 + 4, x) : a === 'right' ? Math.min(w - 20, x) : x, y, { a, s: 13.5, w: 600, ...o });
  if (sp.length > 4) { // each name sits on its own side of the lines
    const brake = Math.abs(sp[0].ps - S.ps) < 1 ? at(-1) : null, push = P.why === 'fade' ? null : at(1), e = sp[sp.length - 1], f = sp[0], up = f.rec > f.ps + 2;
    if (up) { lab('Recoil of the chest', X(f.t) + 26, Q(f.rec) + 4, 'left'); } else { const m = sp[Math.floor(sp.length * .5)]; lab(small ? 'Recoil' : 'Recoil of the chest', X(m.t) - 12, Q(m.rec) + 20, 'right'); }
    if (brake) { const r = brake.a[0]; lab(brake.long ? 'Inspiratory muscles hold back' : 'Muscles hold back', X(r.t) + 10, Q(r.ps) - 8, 'left'); }
    if (push) { const r = push.a[push.a.length - 1]; lab(push.long ? 'Expiratory muscles push' : 'Muscles push', X(r.t) - 6, Q(r.ps) + 19, 'right'); }
    lab('Pressure under the folds', X(e.t), Q(Math.max(...sp.slice(-Math.floor(sp.length / 3)).map(r => r.ps))) - 11, 'right', { c: C.power });
  }
  L.text(g, '0 s', x0, h - 8, { s: 13, c: C.quiet }); L.text(g, P.dur.toFixed(0) + ' s', w - 18, h - 8, { s: 13, c: C.quiet, a: 'right' });
  if (play >= 0) { const r = nowRow(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(r.t), y1 - 4); g.lineTo(X(r.t), h - 26); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(r.t), V(r.v), 6, 0, 7); g.fill(); if (r.kind === 'voice') { g.beginPath(); g.arc(X(r.t), Q(r.ps), 6, 0, 7); g.fill(); } }
}
let raf = 0, quiet = true;
function tick() {
  raf = 0; if (!live || play < 0) return; play = (performance.now() - startAt) / 1000;
  const r = nowRow(), v = r.kind === 'voice'; if (v || !quiet) { quiet = !v; if (L.playing() === 'breath') L.send(); }
  if (play >= plan.dur) return stop(); raf = requestAnimationFrame(tick);
}
function stop() { play = -1; quiet = true; if (L.playing() === 'breath') L.sound('breath'); $('pw-go').textContent = 'Breathe in and speak'; $('pw-go').setAttribute('aria-pressed', false); }
function start() { think(); startAt = performance.now(); play = 0; quiet = true; if (L.playing() !== 'breath') L.sound('breath'); $('pw-go').textContent = 'Stop'; $('pw-go').setAttribute('aria-pressed', true); if (!raf) raf = requestAnimationFrame(tick); }

/* ---------- /pi pi pi/: pressure behind the lips stands in for pressure under the folds ---------- */
const V = { ok: ['Typical voice', 7, 1], tight: ['Pressed voice', 13, .55], leak: ['Leaking folds', 8, 2.3] }, Q = { ok: ['Good technique', 'The lips close fully and the rate is steady. The tops are flat, so the reading can be trusted.'], lips: ['Air leaks at the lips', 'Air escapes during /p/, so the peaks are too low. You would underestimate the pressure. Ask for firm lips and repeat.'], fast: ['Too fast', 'The lips open before the pressure has settled. The peaks are pointed and too low. Slow the patient to about one and a half syllables a second.'] };
let voice = 'ok', tech = 'ok', cur = .5;
const airflow = () => 190 * L.SPK[L.speaker()].vol * V[voice][2];
function pi(t) { // one syllable is 1 unit: lips closed for the first third
  const u = ((t % 1) + 1) % 1, ps = V[voice][1], shut = tech === 'fast' ? .26 : .34, tau = tech === 'fast' ? .17 : .045, top = tech === 'lips' ? .68 : 1;
  const build = x => ps * top * (1 - Math.exp(-x / tau)), p = u < shut ? build(u) : build(shut) * Math.exp(-(u - shut) / .018), f = u < shut ? (tech === 'lips' ? 60 : 0) : airflow() * (1 - Math.exp(-(u - shut) / .02)) + 420 * Math.exp(-(((u - shut - .03) / .018) ** 2)) + airflow() * .05 * Math.sin(u * 400);
  return [p, Math.max(0, f)];
}
const peakP = () => pi(tech === 'fast' ? .2599 : .3399)[0];
function trace(g, w, h) {
  const n = 5, x0 = 46, W = w - x0 - 18, X = t => x0 + t / n * W, y1 = 44, h1 = h * .4 - 24, y2 = h * .4 + 72, h2 = h - y2 - 30, A = p => y1 + h1 - p / 16 * h1, B = f => y2 + h2 - clamp(f / 800) * h2, pk = peakP(), true_ = V[voice][1];
  L.text(g, 'Pressure behind the lips', x0, 24, { w: 600, s: 15 }); L.text(g, 'cmH₂O', w - 18, 24, { a: 'right', s: 13, c: C.quiet }); L.text(g, 'Airflow through the mask', x0, y2 - 18, { w: 600, s: 15 }); L.text(g, 'mL/s', w - 18, y2 - 18, { a: 'right', s: 13, c: C.quiet });
  for (const [y, s] of [[A(0), '0'], [A(10), '10'], [B(0), '0'], [B(400), '400']]) { g.strokeStyle = '#ffffff22'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(w - 18, y); g.stroke(); L.text(g, s, x0 - 8, y + 5, { a: 'right', s: 13, c: C.quiet }); }
  for (let i = 0; i < n; i++) { const s = tech === 'fast' ? .26 : .34; g.fillStyle = '#ffffff12'; g.fillRect(X(i), y1, X(i + s) - X(i), h - y1 - 30); L.text(g, 'p', X(i + s / 2), h - 8, { a: 'center', s: 14, w: 600 }); L.text(g, 'i', X(i + s + (1 - s) / 2), h - 8, { a: 'center', s: 14, c: C.quiet }); }
  for (const k of [0, 1]) { g.beginPath(); for (let i = 0; i <= W; i++) { const v = pi(i / W * n)[k], y = k ? B(v) : A(v); i ? g.lineTo(x0 + i, y) : g.moveTo(x0, y); } g.strokeStyle = k ? '#fff' : C.power; g.lineWidth = 2.6; g.stroke(); }
  g.setLineDash([6, 5]); g.strokeStyle = C.power; g.beginPath(); g.moveTo(X(.3), A(pk)); g.lineTo(X(4.3), A(pk)); g.stroke(); if (true_ - pk > .6) { g.strokeStyle = '#ffffffaa'; g.beginPath(); g.moveTo(x0, A(true_)); g.lineTo(w - 18, A(true_)); g.stroke(); L.text(g, 'Real pressure under the folds', w - 20, A(true_) - 8, { a: 'right', s: 13.5, w: 600 }); } g.setLineDash([]);
  const t = lerp(.05, 4.3, cur), x = X(t), q = pi(t); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y1 - 6); g.lineTo(x, h - 28); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, A(q[0]), 6, 0, 7); g.arc(x, B(q[1]), 6, 0, 7); g.fill();
}
function read() {
  const pk = peakP(), f = airflow(), t = lerp(.05, 4.3, cur), u = t % 1, q = pi(t), s = tech === 'fast' ? .26 : .34; mark('pv', voice); mark('pt', tech);
  $('pw-now').textContent = u < s ? `Lips closed. Air is trapped, so the pressure behind the lips rises to match the pressure under the folds. Now ${q[0].toFixed(1)} cmH₂O.` : `Lips open for the vowel. The mouth pressure drops and the mask reads the airflow. Now ${Math.round(q[1] / 10) * 10} mL/s.`;
  $('pw-ep').textContent = pk.toFixed(1) + ' cmH₂O'; $('pw-ef').textContent = Math.round(f / 5) * 5 + ' mL/s'; $('pw-er').textContent = Math.round(pk / (f / 1000)) + ' cmH₂O per L/s';
  $('pw-note').textContent = Q[tech][1] + (tech === 'ok' ? { ok: ' Both values are in a common range.', tight: ' The pressure is high and the airflow low: the folds resist the air. This is a source sign.', leak: ' The pressure is near normal but the airflow is high: the folds do not close. This is a source sign.' }[voice] : '');
}
const html = () => `
 <section class="pl-sec first"><h2>Power: one breath of speech</h2>
  <p>To speak, the pressure under the folds must stay almost steady while the lungs empty. The chest springs back by itself, and the muscles add or hold back the difference.</p>
  <div class="pl-stage">
   <div class="pl-bar im-top">${L.speakers()}<button class="pl-hear" id="pw-go" aria-pressed="false">Breathe in and speak</button></div>
   <div class="lab-breath"><canvas id="pw-chest" role="img" aria-label="Chest, lungs and diaphragm changing size with the breath"></canvas><canvas id="pw-graph" role="img" aria-label="Lung volume and pressures during one breath"></canvas></div>
  </div>
  <div class="pl-chips lab-ex" role="group" aria-label="Examples">${Object.keys(EX).map(k => `<button data-ex="${k}">${EX[k][0]}</button>`).join('')}</div>
  <div class="pl-ctl">
   <div><h3>Change the breath</h3>
    <div class="pl-k k-power"><label for="pw-ps">Pressure the speaker aims for <output id="pw-ps-o"></output></label><input type="range" id="pw-ps" min="3" max="20" step="1"><small><span>Soft</span><span>Loud</span></small></div>
    <div class="pl-k k-power"><label for="pw-from">Breath taken before speaking <output id="pw-from-o"></output></label><input type="range" id="pw-from" min="42" max="98" step="1"><small><span>Small</span><span>Full</span></small></div>
    <div class="pl-k k-power"><label for="pw-vc">Vital capacity <output id="pw-vc-o"></output></label><input type="range" id="pw-vc" min="20" max="110" step="5"><small><span>Small lungs</span><span>Large lungs</span></small></div>
    <div class="pl-k k-power"><label for="pw-mus">Strength of the breathing muscles <output id="pw-mus-o"></output></label><input type="range" id="pw-mus" min="3" max="100" step="1"><small><span>Very weak</span><span>Normal</span></small></div>
    <div class="lab-row"><span class="pl-chips" role="group" aria-label="How long"><button data-len="4">One sentence, 4 s</button><button data-len="99">As long as possible</button></span><span class="pl-chips" role="group" aria-label="Folds"><button data-leak="0">Folds close</button><button data-leak="1">Folds leak</button></span></div>
   </div>
   <div><h3>What happens</h3><p class="pl-say" id="pw-say" aria-live="polite"></p>
    <dl class="pl-num"><div><dt>Voice lasts</dt><dd id="pw-t"></dd></div><div><dt>Why it ends</dt><dd id="pw-e" class="word"></dd></div><div><dt>Air used</dt><dd id="pw-u"></dd></div><div><dt>Average airflow</dt><dd id="pw-f"></dd></div><div><dt>Muscles at the start</dt><dd id="pw-a" class="word"></dd></div><div><dt>Muscles at the end</dt><dd id="pw-z" class="word"></dd></div></dl><p class="small mut">Simulated. The recoil curve follows the shape measured by Rahn et al. (1946), with rounded values.</p></div>
  </div>
 </section>
 <section class="pl-sec"><h2>The muscles behind the pressure</h2>
  <div class="lab-plates">
   ${L.plate('diaphragm', 'Labelled view of the diaphragm from below', '<b>Diaphragm.</b> Flattens to draw air in. It is the main muscle of the breath before speech.')}
   ${L.plate('ribs', 'Labelled view of the rib cage and intercostal muscles', '<b>Intercostals.</b> The external ones lift the ribs and can hold back the recoil. The internal ones lower the ribs and push.')}
   ${L.plate('abdomen', 'Labelled view of the abdominal muscles', '<b>Abdominal muscles.</b> Push the diaphragm up. Loud voice and long phrases depend on them.')}
  </div>
 </section>
 <section class="pl-sec"><h2>How the clinic measures it without a needle</h2>
  <p>The patient says /pi pi pi/ into a mask with a small tube between the lips. While the lips are closed for /p/, the pressure in the mouth equals the pressure under the folds. Move along the recording to see why.</p>
  <div class="pl-stage">
   <div class="pl-bar im-top"><span class="pl-seg" role="group" aria-label="Voice">${Object.keys(V).map(k => `<button data-pv="${k}">${V[k][0]}</button>`).join('')}</span><span class="pl-seg" role="group" aria-label="Technique">${Object.keys(Q).map(k => `<button data-pt="${k}">${Q[k][0]}</button>`).join('')}</span></div>
   <canvas id="pw-pi" role="img" aria-label="Simulated pressure and airflow during five syllables"></canvas>
   <div class="pl-bar"><label class="im-sl">Move along the recording <input type="range" id="pw-cur" min="0" max="1" step=".002" value=".5"></label></div>
  </div>
  <div class="pl-ctl"><div><p class="pl-say" id="pw-now" aria-live="polite" style="min-height:4.6em"></p><p id="pw-note" class="im-note"></p></div>
   <dl class="pl-num"><div><dt>Estimated subglottal pressure</dt><dd id="pw-ep"></dd></div><div><dt>Average airflow in the vowel</dt><dd id="pw-ef"></dd></div><div><dt>Laryngeal resistance</dt><dd id="pw-er"></dd></div></dl></div>
  <p class="im-note">Simulated recording. As a rough guide, comfortable voice needs about 5 to 10 cmH₂O. In 101 healthy speakers aged 4 to 24, average pressure with this method was about 7 cmH₂O, and airflow rose with age (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8608227" target="_blank" rel="noopener">University of Wisconsin study</a>). Use the norms of your own equipment.</p>
 </section>
 <section class="pl-sec"><h2>How you examine the power</h2>
 ${L.exam([['Watch the breathing', 'Observe rest, reading aloud and conversation. Do not tell the patient what you are watching.', 'Chest, shoulder and abdominal movement, and where breaths fall in the sentence.', 'Phrase length, breaths in the middle of a phrase, effort, and speech that goes on after the air is used up.'],
  ['Maximum phonation time', 'Show the task. Ask for a full breath and the longest steady /a/. Take the best of three.', 'Seconds on a timer, and how the sound ends.', 'Breath supply and fold closure together. A short time does not tell you which one fails.'],
  ['s/z ratio', 'Time the longest /s/, then the longest /z/, two or three times each.', 'Two times and their ratio.', 'Both short and equal suggests power. A normal /s/ with a short /z/, a ratio above about 1.4, suggests the folds.'],
  ['/pi/ pressure and flow', 'Seal the mask, place the tube behind the lips, and ask for even syllables at comfortable loudness. <button class="lab-link" data-tab="aero">Do the full test in Aerodynamics</button>', 'Flat pressure peaks and airflow between them.', 'Subglottal pressure, airflow and laryngeal resistance.'],
  ['Spirometry', 'Nose clip on, full breath in, then blow out hard and long. Often done by the respiratory team.', 'Volume and flow curves.', 'Vital capacity. A low value explains short phrases and calls for a medical referral.']])}
 <p class="im-note">Sources: Hixon, T. J. (1987), <i>Respiratory function in speech and song</i>. Rahn, H., et al. (1946), <a href="https://pubmed.ncbi.nlm.nih.gov/20982947/" target="_blank" rel="noopener">The pressure–volume diagram of the thorax and lung</a>. Eckel, F. C., &amp; Boone, D. R. (1981), The s/z ratio as an indicator of laryngeal pathology, <i>J Speech Hear Disord, 46</i>, 147–149. Patel, R. R., et al. (2018), <a href="https://doi.org/10.1044/2018_AJSLP-17-0009" target="_blank" rel="noopener">Recommended protocols for instrumental assessment of voice</a>, <i>Am J Speech Lang Pathol, 27</i>, 887–905.</p>
 </section>`;
return {
  build(el, lab) {
    root = el; L = lab; ({ M, C, clamp, lerp } = L); el.innerHTML = html();
    L.WORD.breath = 'Breathe in and speak'; L.PLAY.breath = () => { const r = nowRow(), sp = L.SPK[L.speaker()], v = r && r.kind === 'voice'; return { folds: { ps: v ? r.ps : 7, q: 1, gap: gapAt(v ? r.ps : 7), asym: 1, rate: sp.rate, vol: sp.vol }, tract: { ...L.T }, mouth: true, mute: !v }; };
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (b.id === 'pw-go') play >= 0 ? stop() : start();
      else if (d.ex) { Object.assign(S, { ps: 7, from: 55, len: 4, vc: 100, mus: 100, leak: 0 }, EX[d.ex][1]); if (play >= 0) stop(); think(); }
      else if (d.len) { S.len = +d.len; if (play >= 0) stop(); think(); } else if (d.leak) { S.leak = +d.leak; if (play >= 0) stop(); think(); }
      else if (d.pv) { voice = d.pv; read(); } else if (d.pt) { tech = d.pt; read(); }
    });
    for (const k of ['ps', 'from', 'vc', 'mus']) $('pw-' + k).addEventListener('input', e => { S[k] = +e.target.value; if (play >= 0) stop(); think(); });
    $('pw-cur').addEventListener('input', e => { cur = +e.target.value; read(); });
    L.board('pw-chest', chest); L.board('pw-graph', graph); L.board('pw-pi', trace); think(); read();
  },
  speaker() { if (play >= 0) stop(); think(); read(); },
  enter() { live = true; }, leave() { live = false; if (play >= 0) stop(); },
  peek: () => ({ ...S, ...plan, out: null })
};
})();
