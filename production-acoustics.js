/* Voice production lab, Assessment: acoustics. The same five numbers for a patient, for your own voice, and for a voice you build. Mounted by production.js.
   F0, HNR and CPPS come from the analysis code of the Measure page. Jitter and shimmer come from production-signals.js, checked against Praat. */
window.AcousticsLab = (() => {
const $ = i => document.getElementById(i), A = window.AssessKit, S = window.VoiceSignals, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let L, root, src = 'real', who = 'LA1002', row = 'f0', cur = null, ref = null, rec = null, mine = null, job = 0; const bad = { noise: 0, room: 0, clip: 0 }, B = { f0: 120, jitter: .4, shimmer: 2, noise: 0 }, raw = {}, done = {};
/* recordings of the Perceptual Voice Qualities Database. sev: experts' mean CAPE-V severity, 0 to 100 */
const PEOPLE = {
 LA1002: ['Healthy voice', 'Woman, 33. No voice complaint.', 10, 'This is the reference for the others.'],
 NYU1011: ['Nodules', 'Woman, 25. Vocal fold nodules.', 20, 'Jitter and shimmer look healthy, and so does the HNR. CPPS is a little lower. A lesion does not always show in a held vowel.'],
 NYU1029: ['Paralysis', 'Woman, 55. Vocal fold paralysis.', 58, 'The pitch breaks in the middle of the vowel. Open F0 to see it. HNR and CPPS are both lower than in the healthy voice.'],
 PT076: ['Muscle tension', 'Woman, 42. Muscle tension dysphonia.', 54, 'Rough and strained. The pitch line has gaps where the voice breaks up, and CPPS falls clearly.'],
 PT060: ['Parkinson’s disease', 'Man, 75. Parkinson’s disease.', 36, 'The experts heard mainly breathiness. HNR is still above 20 dB, but CPPS is far below the healthy voice.'],
 NYU1017: ['Vocal tremor', 'Man, 68. Vocal tremor.', 20, 'Open F0 and look for slow waves in the pitch line. Jitter compares only neighbouring cycles, so it says little about a slow tremor.'],
 PT136: ['Severe hoarseness', 'Man, 65. Vocal fold paralysis.', 82, 'There is no regular cycle to measure. Report CPPS and your rating, and leave jitter and shimmer out.']
};
const f1 = (v, n = 1) => v == null || !isFinite(v) ? '–' : v.toFixed(n);
const ROWS = [
 ['f0', 'F0', 'Cycles per second, heard as pitch', m => f1(m.f0, 0) + ' Hz', 'The pitch from moment to moment. A steady vowel gives a nearly flat line. Breaks and tremor show here first. F0 stays reliable even when the voice is hoarse.'],
 ['jitter', 'Jitter', 'How much the length changes from one cycle to the next', m => f1(m.p && m.p.jitter, 2) + '%', 'Each bar is one cycle, drawn as its difference from the cycle before it. Jitter is the average height of the bars, as a share of the cycle length.'],
 ['shimmer', 'Shimmer', 'How much the strength changes from one cycle to the next', m => f1(m.p && m.p.shimmer, 1) + '%', 'The same idea for strength. Each bar shows how much louder or softer a cycle is than the one before it. Shimmer is the average height.'],
 ['hnr', 'HNR', 'Harmonics compared with noise', m => f1(m.hnr) + ' dB', 'Thirty neighbouring cycles, placed on top of each other. In a clear voice they fall on one line. The spread between them is the noise.'],
 ['cpps', 'CPPS', 'How far the voice stands out from the noise', m => f1(m.cpps) + ' dB', 'The cepstrum shows how strongly one repeating pattern organises the sound. The tall peak sits at the length of one cycle. CPPS is its height above the sloping line. It does not need single cycles, so it also works for rough voices and for speech.']
];
/* everything we show about one recording */
function measure(x, sr) {
  const AN = window.VLabMeasure.AN, v = AN.vowel(x, sr); if (!v.val || v.val < .5) return { none: true, x, sr };
  let a = v.seg.s * .01, b = v.seg.e * .01; const cut = Math.min(.35, (b - a) * .12); a += cut; b -= cut; if (b - a > 3) { const m = (a + b) / 2; a = m - 1.5; b = m + 1.5; }
  const y = x.subarray(Math.floor(a * sr), Math.ceil(b * sr)), w = AN.vowel(y, sr), g = S.guide(y, sr, w.track, .01), p = g && S.perturb(y, sr, g), c = window.VLabMeasure.cpps(y, sr), hv = window.VLabMeasure.hnrOf(w.F, w.track);
  const m = { x, sr, y, a, b, track: w.track, act: w.F.act, f0: p ? 1 / S.avg(p.T) : w.f0, p, hnr: hv, cpps: c && c.cpps, cep: S.cepstrum(y, sr), peak: v.F.peak, snr: v.F.snr };
  let flat = 0, n = 0; for (let i = 1; i < y.length; i++) if (Math.abs(y[i]) > .93 * m.peak) { n++; if (Math.abs(y[i] - y[i - 1]) < 1e-5) flat++; } m.clipped = n > 40 && flat / n > .5;
  m.rough = !p || p.cover < .8 || p.skipped > .1 || p.jitter > 5 || hv < 8; return m;
}
const spoiled = x => bad.noise || bad.room || bad.clip ? S.spoil(x.x, x.sr, bad) : x.x;
async function load(id) { if (raw[id]) return raw[id]; const d = await L.decode(`audio/${id}.mp3`), v = window.VLabMeasure.AN.vowel(d.x, d.sr), a = Math.max(0, v.seg.s * .01 - .25), b = v.seg.e * .01 + .3; /* the held vowel is the longest voiced stretch; the sentences come after it */ return raw[id] = { x: d.x.slice(Math.floor(a * d.sr), Math.ceil(b * d.sr)), sr: d.sr, all: d }; }
async function work() {
  const me = ++job; if (L.clipAt('ac') >= 0) L.clip(); if (!src || src === 'own' && !mine) { cur = null; fill(); return; } $('ac-play').disabled = true;
  try {
    const key = src === 'real' ? who : src; let x = src === 'real' ? await load(who) : src === 'own' ? mine : { x: S.build({ ...B, jitter: B.jitter * 2.2, shimmer: B.shimmer * .9 }), sr: 44100 }; if (me !== job) return;
    await new Promise(r => setTimeout(r, 20)); if (me !== job) return; const q = key + JSON.stringify(bad); cur = src === 'real' && done[q] || measure(spoiled(x), x.sr); if (src === 'real') done[q] = cur; if (!ref) { const r = await load('LA1002'); if (me !== job) return; ref = measure(r.x, r.sr); } fill();
  } catch (e) { console.error(e); if (me === job) { cur = null; fill('The recording could not be loaded. Check the connection and choose it again.'); } }
}
function fill(err) {
  A.press(root, 'as', src); A.press(root, 'aw', who); A.press(root, 'ar', row); for (const k in bad) $('ac-b-' + k).setAttribute('aria-pressed', !!bad[k]);
  for (const k of ['real', 'own', 'make']) $('ac-' + k).hidden = src !== k; const m = cur && !cur.none ? cur : null; $('ac-play').disabled = !cur;
  for (const [k, , , f] of ROWS) { const o = $('ac-v-' + k), off = m && m.rough && (k === 'jitter' || k === 'shimmer'); o.textContent = !m ? '–' : off ? 'do not use' : f(m); o.className = off ? 'no' : ''; if (off) o.style.textDecoration = 'none'; }
  const R = ROWS.find(r => r[0] === row); $('ac-say').textContent = R[4];
  $('ac-info').textContent = src === 'real' ? `${PEOPLE[who][1]} Expert severity rating: ${PEOPLE[who][2]} out of 100. ${PEOPLE[who][3]}` : '';
  const W = []; if (err) W.push(err); if (cur && cur.none) W.push('No steady vowel was found. Hold /a/ for at least three seconds and record again.');
  if (m) { if (m.rough) W.push('The cycles are too irregular to match one with the next. Jitter and shimmer would mislead you, so they are switched off. Use CPPS, the spectrogram and your ears.'); if (m.clipped) W.push('The tops of the waveform are cut off (clipping). Lower the input level and record again.'); if (bad.noise) W.push('Background noise lowers HNR and CPPS although the voice has not changed.'); if (bad.room) W.push('Echo smears each cycle into the next.'); if (m.snr < 20 && src === 'own') W.push('The room is noisy compared with your voice. Move closer or find a quieter room.'); }
  $('ac-warn').hidden = !W.length; $('ac-warn').textContent = W.join(' ');
}
/* ---------- pictures ---------- */
function wave(g, w, h) {
  if (!cur) { L.text(g, src === 'own' ? 'Your recording will appear here' : 'Loading the recording', w / 2, h / 2 + 5, { a: 'center', c: L.C.quiet }); return; } const x0 = 18, W = w - 36, D = cur.x.length / cur.sr, pk = cur.peak || .5, X = t => x0 + t / D * W;
  if (!cur.none) { g.fillStyle = '#ffd16624'; g.fillRect(X(cur.a), 0, X(cur.b) - X(cur.a), h); L.text(g, 'measured part', X((cur.a + cur.b) / 2), 20, { a: 'center', s: 13, c: C_ }); }
  A.dense(g, cur.x, x0, W, h / 2 + 8, (h / 2 - 22) / pk, '#e8f1f3'); const t = L.clipAt('ac'); if (t >= 0) A.vline(g, X(t), 6, h - 6);
}
const C_ = '#ffe3a1';
function shape(m, k, g, w, h, col, small) { // one picture, for the voice or for the small healthy reference
  const x0 = small ? 0 : 52, W = w - x0 - (small ? 0 : 20), y0 = small ? 0 : 46, H = h - y0 - (small ? 0 : 38), T = (s, x, y, o) => small || L.text(g, s, x, y, { s: 13, c: L.C.quiet, ...o });
  if (k === 'f0') {
    const v = m.track.filter(x => x), mid = m.f0, lo = mid / 1.35, hi = mid * 1.35, Y = f => y0 + H - (Math.log(f / lo) / Math.log(hi / lo)) * H; if (!small) for (const f of [lo * 1.06, mid, hi / 1.06]) { A.hline(g, x0, x0 + W, Y(f)); T(Math.round(f) + '', x0 - 8, Y(f) + 5, { a: 'right' }); }
    g.fillStyle = col; m.track.forEach((f, i) => { if (f) { g.beginPath(); g.arc(x0 + i / m.track.length * W, clamp(Y(f), y0, y0 + H), small ? 1.3 : 2.4, 0, 7); g.fill(); } });  T('0 s', x0, h - 10); T((m.track.length * .01).toFixed(1) + ' s', x0 + W, h - 10, { a: 'right' });
  } else if (k === 'jitter' || k === 'shimmer') {
    if (!m.p) return; const a = (k === 'jitter' ? m.p.T : m.p.A.filter(x => x > 0)), mean = S.avg(a), n = Math.min(60, a.length - 1), o = Math.max(1, (a.length - n) >> 1), top = k === 'jitter' ? 4 : 20, mid = y0 + H / 2, bw = W / n; A.hline(g, x0, x0 + W, mid, '#ffffff66');
    if (!small) for (const s of [1, -1]) { A.hline(g, x0, x0 + W, mid - s * H / 2 * .75); T((s > 0 ? '+' : '−') + top * .75 + '%', x0 - 6, mid - s * H / 2 * .75 + 5, { a: 'right' }); }
    g.fillStyle = col; for (let i = 0; i < n; i++) { const d = clamp((a[o + i] - a[o + i - 1]) / mean * 100 / top, -1, 1) * H / 2; g.fillRect(x0 + i * bw + bw * .15, d > 0 ? mid - d : mid, bw * .7, Math.max(1, Math.abs(d))); } T(k === 'jitter' ? 'Change in length, one bar for each cycle' : 'Change in strength, one bar for each cycle', x0, h - 10); if (w > 460) T(n + ' cycles', x0 + W, h - 10, { a: 'right' });
  } else if (k === 'hnr') {
    if (!m.p) return; const t = m.p.t, i0 = Math.max(1, (t.length >> 1) - 15), n = Math.min(30, t.length - i0 - 2), sets = []; let mx = 1e-9; for (let i = 0; i < n; i++) { const a = t[i0 + i], P = t[i0 + i + 1] - a, r = []; let e = 0; for (let j = 0; j <= 160; j++) { const x = a - P * .5 + j / 160 * P * 2, q = Math.floor(x), v = (m.y[q] || 0) + ((m.y[q + 1] || 0) - (m.y[q] || 0)) * (x - q); r.push(v); e += v * v; } e = Math.sqrt(e / 161) || 1; sets.push(r.map(v => { mx = Math.max(mx, Math.abs(v / e)); return v / e; })); }
    g.globalAlpha = small ? .3 : .34; for (const r of sets) A.curve(g, r, x0, W, v => y0 + H / 2 - v / mx * H / 2, col, small ? 1 : 1.6); g.globalAlpha = 1; T('Two cycles in time', x0, h - 10); T(n + (w > 460 ? ' cycles on top of each other' : ' cycles'), x0 + W, h - 10, { a: 'right' });
  } else {
    const c = m.cep; if (!c) return; const n = c.db.length, i0 = Math.round(.0012 * c.fs), lo = c.slope * n + c.base - 14, hi = lo + 48, X = i => x0 + (i - i0) / (n - i0) * W, Y = v => y0 + H - clamp((v - lo) / (hi - lo), 0, 1.02) * H; g.beginPath(); for (let i = i0; i < n; i++) i > i0 ? g.lineTo(X(i), Y(c.db[i])) : g.moveTo(X(i), Y(c.db[i])); g.strokeStyle = col; g.lineWidth = small ? 1.5 : 2.4; g.lineJoin = 'round'; g.stroke();
    if (!small) { g.strokeStyle = '#ffffffaa'; g.setLineDash([6, 5]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(i0), Y(c.slope * i0 + c.base)); g.lineTo(X(n), Y(c.slope * n + c.base)); g.stroke(); g.setLineDash([]); const x = X(c.peak), a = Y(c.db[c.peak]), b = Y(c.slope * c.peak + c.base); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, a); g.lineTo(x, b); g.moveTo(x - 7, a); g.lineTo(x + 7, a); g.moveTo(x - 7, b); g.lineTo(x + 7, b); g.stroke(); const r = x > w - 190; L.text(g, 'CPPS is this height', x + (r ? -14 : 14), clamp((a + b) / 2 + 5, y0 + 8, y0 + H), { w: 600, a: r ? 'right' : 'left' }); for (const ms of [2.5, 5, 10, 15]) if (ms / 1000 * c.fs < n) T(ms + ' ms', X(ms / 1000 * c.fs), h - 10, { a: 'center' }); }
  }
}
function pic(g, w, h) {
  const R = ROWS.find(r => r[0] === row), m = cur && !cur.none ? cur : null; L.text(g, { f0: 'Pitch over time, Hz', jitter: 'Cycle length', shimmer: 'Cycle strength', hnr: 'Do the cycles match?', cpps: 'Cepstrum' }[row], 20, 26, { w: 600, s: 16 }); if (!m) return;
  if ((row === 'jitter' || row === 'shimmer') && m.rough) { L.text(g, 'No regular cycles to compare', w / 2, h / 2, { a: 'center', s: 17, w: 600 }); L.text(g, 'Choose F0, HNR or CPPS', w / 2, h / 2 + 26, { a: 'center', c: L.C.quiet }); return; }
  shape(m, row, g, w, h, L.C.filter); if (ref && ref !== m && w > 420) { const bw = 132, bh = 62, x = w - bw - 18, y = 12; g.fillStyle = '#0a181ce8'; g.beginPath(); g.roundRect(x - 8, y - 4, bw + 16, bh + 28, 8); g.fill(); g.save(); g.translate(x, y); shape(ref, row, g, bw, bh, '#ffffff', true); g.restore(); L.text(g, 'Healthy: ' + R[3](ref), x + bw / 2, y + bh + 17, { a: 'center', s: 13 }); }
}
/* ---------- your own voice ---------- */
async function record() {
  if (rec) return stop(); $('ac-mic').textContent = 'Asking for the microphone…'; let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }); } catch (e) { $('ac-mic').textContent = e && e.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it for this page in the browser, then press Record again.' : 'No microphone could be opened. Connect one, or use a phone or laptop.'; return; }
  const r = rec = await A.mic(L, st, 6, t => { $('ac-mic').textContent = `Recording, ${t.toFixed(1)} s. Hold /a/ at a comfortable pitch and loudness.`; }, d => { rec = null; $('ac-rec').textContent = 'Record again'; $('ac-rec').classList.remove('mic-on'); $('ac-mic').textContent = 'Your recording stays on this device. It is gone when you leave the page.'; mine = d; work(); });
  if (r) { $('ac-rec').textContent = 'Stop'; $('ac-rec').classList.add('mic-on'); }
}
function stop() { if (rec) rec.stop(); }
/* ---------- questions with a listening task ---------- */
const QUIZ = [
 ['A patient’s jitter was 0.4% before therapy. After therapy it is 0.9%, but you hear a clearer voice. What do you check first?', ['Whether pitch, loudness and microphone distance were the same both times', 'Whether the folds have a new lesion', 'Whether the patient needs surgery'], 0, 'Jitter changes with pitch, loudness and recording conditions. Repeat the task at a matched pitch and loudness before you read anything into the number.'],
 ['The waveform is so irregular that you cannot count cycles by eye. Which number can you still report?', ['Jitter', 'Shimmer', 'CPPS'], 2, 'Jitter and shimmer need clear cycles. CPPS looks at the whole pattern, so it still works.'],
 ['HNR falls by 10 dB between two recordings made on the same morning. The voice sounds the same to you. What is the most likely reason?', ['Nodules', 'A noisier room or a more distant microphone', 'Parkinson’s disease'], 1, 'HNR counts every noise, from the voice or from the room. Try “Noisy room” above to see it.']
];
const html = () => `<section class="pl-sec first"><h2>Acoustics: the voice as numbers</h2><p>Choose a voice and press a measure to see what is behind the number.</p>
 <div class="pl-stage"><div class="pl-bar im-top"><span class="pl-seg" role="group" aria-label="Where the voice comes from"><button data-as="real">Real patients</button><button data-as="own">Your voice</button><button data-as="make">Build a voice</button></span><button class="pl-hear" id="ac-play" aria-pressed="false">Listen</button><span class="sp"></span><span class="im-lb">Spoil the recording</span><span class="pl-chips" style="margin:0" role="group" aria-label="Recording faults"><button id="ac-b-noise" data-ab="noise">Noisy room</button><button id="ac-b-room" data-ab="room">Echo</button><button id="ac-b-clip" data-ab="clip">Input too high</button></span></div>
  <div class="ac-src"><div id="ac-real"><div class="pl-chips" role="group" aria-label="Patients">${Object.keys(PEOPLE).map(k => `<button data-aw="${k}">${PEOPLE[k][0]}</button>`).join('')}</div><p id="ac-info" style="margin-top:12px" aria-live="polite"></p></div>
   <div id="ac-own" hidden><div class="lab-row"><button id="ac-rec" style="background:#fff;color:#10242a">Record</button><p id="ac-mic" aria-live="polite">Put the microphone 4 to 10 cm from your mouth, a little to the side. Say /a/ for about five seconds.</p></div></div>
   <div id="ac-make" hidden><div class="sl">${[['f0', 'Pitch', 80, 300, 1], ['jitter', 'Uneven length (jitter)', 0, 4, .1], ['shimmer', 'Uneven strength (shimmer)', 0, 14, .5], ['noise', 'Breath noise', 0, .5, .01]].map(([k, n, a, b, s]) => `<label>${n} <output id="ac-o-${k}"></output><input type="range" data-am="${k}" min="${a}" max="${b}" step="${s}" value="${B[k]}"></label>`).join('')}</div><p style="margin-top:8px">Change one thing at a time. Notice that breath noise also raises jitter and shimmer: the numbers are not independent.</p></div></div>
  <canvas id="ac-wave" role="img" aria-label="Waveform of the recording, with the measured part marked"></canvas>
  <p id="ac-warn" class="at-warn" role="status" hidden></p>
  <div class="ac-main"><div class="ac-rows" role="group" aria-label="Measures">${ROWS.map(([k, n, d]) => `<button data-ar="${k}"><b>${n}</b><output id="ac-v-${k}">–</output><span>${d}</span></button>`).join('')}</div><div class="ac-pic"><canvas id="ac-pic" role="img" aria-label="What is behind the chosen measure"></canvas><p id="ac-say" aria-live="polite"></p></div></div></div>
 <p class="im-note">The patients are real recordings from the Perceptual Voice Qualities Database (Walden, 2020, <a href="https://doi.org/10.17632/9dz247gnyb" target="_blank" rel="noopener">CC BY 4.0</a>). Built voices and spoiled recordings are simulated. We compared this page’s jitter and shimmer with Praat on 125 recordings from that database. The two agreed closely (correlation .98 or higher). Your own voice is analysed on this device and never uploaded.</p></section>
 <section class="pl-sec"><h2>How to read the numbers</h2>
  <div class="im-scroll"><table class="im-tab lab-exam"><thead><tr><th>Measure</th><th>Published guide</th><th>Rises or falls with</th><th>Do not use it when</th></tr></thead><tbody>
  <tr><th>F0</th><td>Typical speech: about 85 to 155 Hz in men and 165 to 255 Hz in women.</td><td>Fold length, tension and mass, and also loudness and mood.</td><td>The pitch track jumps by an octave. Check it by ear.</td></tr>
  <tr><th>Jitter</th><td>1.04% in the MDVP program. Praat’s authors say that the right limit is probably lower, because noise raised the MDVP values.</td><td>Falls when the voice gets louder.</td><td>The cycles are irregular or there are two pitches at once.</td></tr>
  <tr><th>Shimmer</th><td>3.81% in the MDVP program, with the same caution.</td><td>Falls when the voice gets louder.</td><td>As for jitter.</td></tr>
  <tr><th>HNR</th><td>Around 20 dB or higher for a healthy held vowel.</td><td>Falls with breath noise, room noise and irregular cycles.</td><td>The room or the microphone changed between recordings.</td></tr>
  <tr><th>CPPS</th><td>Praat method: about 14.5 dB for /a/ and 9.3 dB for a read passage separated patients from healthy speakers (Murton et al., 2020).</td><td>Rises with loudness. It depends on the vowel and the text.</td><td>The program or the settings changed. Values from different programs cannot be compared.</td></tr></tbody></table></div>
  <p class="im-note">No single cut-off proves a disorder. One large review of clinical recordings found no valid limits for jitter and shimmer unless pitch and loudness are controlled, and about one patient in five has a voice too irregular for them.</p></section>
 <section class="pl-sec"><h2>How you do the test</h2>
 <div id="ac-exam"></div>
 <p class="im-note">${'<span id="ac-link"></span>'}Sources: Patel, R. R., et al. (2018), <a href="https://doi.org/10.1044/2018_AJSLP-17-0009" target="_blank" rel="noopener">Recommended protocols for instrumental assessment of voice</a>, <i>Am J Speech Lang Pathol, 27</i>, 887–905. Murton, O., et al. (2020), Cepstral peak prominence values for clinical voice evaluation, <i>Am J Speech Lang Pathol, 29</i>, 1596–1607. <a href="https://doi.org/10.3390/app13020941" target="_blank" rel="noopener">Do we get what we need from clinical acoustic voice measurements?</a> (2023), <i>Appl Sci, 13</i>, 941. Titze, I. R. (1995), <i>Workshop on acoustic voice analysis: Summary statement</i>. <a href="https://www.fon.hum.uva.nl/praat/manual/Voice_2__Jitter.html" target="_blank" rel="noopener">Praat manual, jitter</a> and <a href="https://www.fon.hum.uva.nl/praat/manual/Voice_3__Shimmer.html" target="_blank" rel="noopener">shimmer</a>.</p></section>
 <section class="pl-sec"><h2>Check yourself</h2>${A.quiz(QUIZ, 'ac')}</section>`;
return {
  build(el, lab) {
    root = el; L = lab; el.innerHTML = html();
    $('ac-exam').innerHTML = L.exam([['Prepare', 'Use a quiet room. Fix the microphone 4 to 10 cm from the mouth and a little to the side. Record a few seconds of silence.', 'The level meter. The voice should sit well above the room noise and never reach the top.', 'Whether the recording is good enough to measure.'],
      ['Held /a/', 'Ask for a comfortable pitch and loudness for 3 to 5 seconds, three times. Measure the steady middle part.', 'A waveform with cycles that you can match by eye.', 'F0, HNR and CPPS. Jitter and shimmer only if the cycles are regular.'],
      ['Read passage', 'Ask for a standard text, such as the Rainbow Passage, in the patient’s everyday voice.', 'A pitch line with natural rises and falls.', 'Speaking F0, its variation, and CPPS in speech.'],
      ['Pitch and loudness range', 'Ask for the highest and lowest note, and the loudest and softest /a/. Hold each for at least two seconds, three times.', 'The limits of the pitch and level traces.', 'What the voice can still do, which matters for singers and teachers.'],
      ['Compare', 'Repeat the same tasks, distance and settings after treatment.', 'Two sets of numbers side by side.', 'Change in this patient. This is the best use of acoustic measures.']]);
    if (document.getElementById('v-measure')) $('ac-link').innerHTML = 'Students can record these tasks on their own <a href="#measure">Measure page</a>. ';
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (A.answer(b)) return;
      if (d.as) { stop(); src = d.as; work(); } else if (d.aw) { who = d.aw; work(); } else if (d.ar) { row = d.ar; fill(); } else if (d.ab) { bad[d.ab] = bad[d.ab] ? 0 : 1; work(); } else if (b.id === 'ac-rec') record();
      else if (b.id === 'ac-play' && cur) { const on = L.clipAt('ac') >= 0; if (on) L.clip(); else { b.textContent = 'Stop'; b.setAttribute('aria-pressed', true); L.clip('ac', cur.x, cur.sr, { onend() { b.textContent = 'Listen'; b.setAttribute('aria-pressed', false); } }); } } });
    let wait = 0; const lab_ = () => { $('ac-o-f0').textContent = B.f0 + ' Hz'; $('ac-o-jitter').textContent = B.jitter.toFixed(1) + '%'; $('ac-o-shimmer').textContent = B.shimmer.toFixed(1) + '%'; $('ac-o-noise').textContent = B.noise ? Math.round(B.noise * 200) + '%' : 'none'; };
    el.querySelectorAll('[data-am]').forEach(i => i.addEventListener('input', () => { B[i.dataset.am] = +i.value; lab_(); clearTimeout(wait); wait = setTimeout(work, 160); })); lab_();
    L.board('ac-wave', wave); L.board('ac-pic', pic); fill();
  }, enter() { if (!cur && src === 'real') work(); }, leave() { stop(); }, peek: () => cur, set(o) { Object.assign(B, o); src = 'make'; return work(); }
};
})();
