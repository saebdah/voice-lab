/* Voice production lab. Opened only through the instructor sign-in (see route() in app.js). */
window.ProductionLab = (() => {
const M = window.VoiceModel, $ = i => document.getElementById(i);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const INK = { deep: '#24123a', air: '#b7b0ff', cover: '#ffc4b0', lig: '#f7e3d4', mus: '#d8492f', musd: '#a93221', recoil: '#ffd166', white: '#fff' };

const PHASES = [
 ['Closed', 'Lung pressure builds under the closed folds.', 'The folds are pressed against each other. The squeezed tissue begins to spring back.'],
 ['Lower edges part', 'Pressure pushes the lower edges apart first.', 'The soft cover lets the opening travel upward, like a wave.'],
 ['Upper edges open', 'A puff of air escapes. The gap is narrower at the top, so pressure keeps pushing outward.', 'The folds stretch and store elastic energy.'],
 ['Lower edges return', 'The gap is now wider at the top, so the pressure between the folds falls.', 'Elastic recoil pulls the folds back, lower edges first.'],
 ['Closing', 'The airflow is cut off. This sharp stop is what excites the vocal tract.', 'The lower edges meet, and the upper edges follow.']
];
const PRE = {
 easy: ['Comfortable', { ps: 8, q: 1, gap: .05, asym: 1 }, 'Pressure, tension and closure are in balance. The folds close fully in every cycle and the voice is clear and steady.'],
 low: ['Too little air', { ps: 2, q: 1, gap: .05, asym: 1 }, 'The lung pressure is below the phonation threshold. Air passes, but the folds only move aside. There is no voice.'],
 breathy: ['Folds apart', { ps: 8, q: 1, gap: .14, asym: 1 }, 'The folds start too far apart and never close fully. Air leaks through the whole cycle, which is heard as breathiness.'],
 pressed: ['Pressed', { ps: 11, q: 1.05, gap: -.02, asym: 1 }, 'The folds are squeezed together, so they stay closed for longer and let less air through. This goes with a tight, strained quality.'],
 high: ['High pitch', { ps: 12, q: 1.9, gap: .04, asym: 1 }, 'Longer, tenser folds recoil faster, so they vibrate more times each second. They also need more lung pressure to start.'],
 uneven: ['Uneven folds', { ps: 12, q: 1, gap: .05, asym: .44 }, 'One fold is much slacker than the other, so the two cannot keep the same rhythm. The full pattern now repeats about half as often, and the cycles differ. This is one source of a low, rough voice.']
};
/* tongue place (cm above the folds), tongue rise, lip opening: fitted to the men's average formants of Peterson & Barney (1952) */
const VOW = {
 i: ['heed', 13.21, .88, .73, 270, 2290], 'ɪ': ['hid', 12.49, .63, .79, 390, 1990], 'ɛ': ['head', 13.14, .25, 1, 530, 1840], 'æ': ['had', 2.37, .26, 1, 660, 1720],
 'ʌ': ['hud', 4.72, .72, .75, 640, 1190], 'ɑ': ['hod', 4.51, .87, 1, 730, 1090], 'ɔ': ['hawed', 5.32, 1, .73, 570, 840], 'ʊ': ['hood', 8.18, .77, .28, 440, 1020], u: ['who’d', 8.85, 1, .2, 300, 870]
};

const HTML = `<div class="wrap">
 <p style="margin:0"><span class="pl-lock"><i></i>Hidden from students. Only instructor accounts can open this page.</span> &nbsp;<a class="small" href="#instructor">Back to the dashboard</a></p>
 <h1>Voice production lab</h1>
 <p class="pl-lead">First see how air and tissue make the vocal folds vibrate. Then shape that sound into vowels with the tongue and lips.</p>

 <section class="pl-sec" aria-labelledby="pl-h1"><h2 id="pl-h1">How the folds vibrate</h2>
  <p>The myoelastic-aerodynamic theory in slow motion. The picture is not a drawn animation: a two-mass model of the folds is being solved as you watch, so it answers to every control.</p>
  <div class="pl-stage">
   <div class="pl-views">
    <figure><canvas id="pl-front" role="img" aria-label="Front view of the two vocal folds vibrating, with air rising from below"></canvas><figcaption>Front view</figcaption></figure>
    <figure><canvas id="pl-above" role="img" aria-label="View of the vocal folds from above"></canvas><figcaption>From above</figcaption></figure>
   </div>
   <canvas id="pl-area" role="img" aria-label="Glottal opening over time"></canvas>
   <div class="pl-bar">
    <button class="pl-hear" data-hear="folds" aria-pressed="false">Hear this voice</button>
    <span class="pl-seg" role="group" aria-label="Where to listen"><button data-mouth="0" aria-pressed="false">At the folds</button><button data-mouth="1" aria-pressed="true">At the lips</button></span>
    <span class="sp"></span>
    <button id="pl-run">Pause</button>
    <span class="pl-seg" role="group" aria-label="Speed of the picture"><button data-speed="1.7" aria-pressed="false">Slower</button><button data-speed="3.4" aria-pressed="true">Slow</button><button data-speed="9" aria-pressed="false">Faster</button></span>
   </div>
   <div class="pl-bar pl-key"><span><i style="background:${INK.air}"></i>Air and its push</span><span><i style="background:${INK.recoil}"></i>Elastic recoil</span><span><i style="background:${INK.cover}"></i>Cover</span><span><i style="background:${INK.lig}"></i>Ligament</span><span><i style="background:${INK.mus}"></i>Muscle</span><span>Sideways movement is enlarged.</span></div>
  </div>
  <ol class="pl-phases">${PHASES.map((p, i) => `<li><button data-phase="${i}"><b>${p[0]}</b><span><em>Air:</em> ${p[1]}</span><span><em>Tissue:</em> ${p[2]}</span></button></li>`).join('')}</ol>
  <p class="small mut" style="margin:8px 0 0">Choose a step to stop the folds there.</p>
  <div class="pl-ctl">
   <div><h3>Change the voice</h3>
    <div class="pl-chips" role="group" aria-label="Examples">${Object.keys(PRE).map(k => `<button data-pre="${k}" aria-pressed="${k === 'easy'}">${PRE[k][0]}</button>`).join('')}</div>
    <div class="pl-k"><label for="pl-ps">Lung pressure <output id="pl-ps-o"></output></label><input type="range" id="pl-ps" min="1" max="20" step=".25"><small><span>Gentle breath</span><span>Strong breath</span></small></div>
    <div class="pl-k"><label for="pl-q">Fold tension <output id="pl-q-o"></output></label><input type="range" id="pl-q" min=".6" max="2.2" step=".02"><small><span>Slack, low pitch</span><span>Tense, high pitch</span></small></div>
    <div class="pl-k"><label for="pl-gap">Closure at rest <output id="pl-gap-o"></output></label><input type="range" id="pl-gap" min="-.03" max=".2" step=".005"><small><span>Pressed together</span><span>Held apart</span></small></div>
    <div class="pl-k"><label for="pl-asym">Right fold tension <output id="pl-asym-o"></output></label><input type="range" id="pl-asym" min=".4" max="1" step=".01"><small><span>Much slacker than the left</span><span>Same as the left</span></small></div>
   </div>
   <div><h3>What happens</h3><p class="pl-say" id="pl-say" aria-live="polite"></p>
    <dl class="pl-num"><div><dt>Fundamental frequency</dt><dd id="pl-f0"></dd></div><div><dt>Closed part of the cycle</dt><dd id="pl-cq"></dd></div><div><dt>Average airflow</dt><dd id="pl-flow"></dd></div><div><dt>Pressure needed to vibrate</dt><dd id="pl-ptp"></dd></div></dl></div>
  </div>
  <h3 style="margin-top:34px">Try it</h3>
  <ul class="pl-try">
   <li data-try="ptp"><b>Find the threshold</b><span>From Comfortable, lower the lung pressure until the voice just stops.</span><span class="why">Below this pressure the air gives the folds less energy than they lose, so the vibration dies.</span></li>
   <li data-try="tense"><b>Raise the pitch by an octave</b><span>Reach at least 260 Hz while the folds still vibrate.</span><span class="why">Tension raises the pitch, and the pressure needed to vibrate rises with it.</span></li>
   <li data-try="leak"><b>Make it breathy</b><span>Keep the folds vibrating, but never let them close.</span><span class="why">With no closed phase, air leaks all the time and the average airflow goes up.</span></li>
  </ul>
  <details class="pl-more"><summary>Why does the vibration keep going?</summary>
   <p>Suction from the Bernoulli effect is not enough on its own. A force that is the same on the way out and on the way in gives the folds nothing on balance. The folds must receive more push while they open than pull while they close.</p>
   <p>The delay between the lower and upper edges does this. While the folds open, the gap is convergent and the pressure on the tissue is high. While they close, it is divergent and the pressure is low. Each cycle therefore gains a little energy from the air, enough to replace what the tissue loses. The inertia of the air column above the folds helps in the same way, but it is not included in this model.</p></details>
 </section>

 <section class="pl-sec" aria-labelledby="pl-h2"><h2 id="pl-h2">How the voice becomes a vowel</h2>
  <p>The folds make a buzz. The space above them decides which vowel you hear. Drag the tongue, change the lips, and listen to the same buzz turn into different vowels.</p>
  <div class="pl-stage">
   <div class="pl-two">
    <canvas id="pl-tract" role="img" aria-label="Side view of the vocal tract. Drag the tongue to change the vowel, or use the sliders below."></canvas>
    <div class="pl-side">
     <figure><figcaption>Where this vowel sits <span id="pl-near"></span></figcaption><canvas id="pl-chart" role="img" aria-label="Vowel chart of the first and second formants"></canvas></figure>
     <figure><figcaption>The sound that comes out <span>Lines are harmonics from the folds. The curve is the filter of the vocal tract.</span></figcaption><canvas id="pl-spec" role="img" aria-label="Spectrum with formant peaks"></canvas></figure>
    </div>
   </div>
   <div class="pl-bar"><button class="pl-hear" data-hear="vowel" aria-pressed="false">Hear this vowel</button><button id="pl-glide">Glide from /i/ to /u/ to /ɑ/</button></div>
  </div>
  <div class="pl-vow" role="group" aria-label="Vowels">${Object.keys(VOW).map(v => `<button data-vow="${v}" aria-pressed="false"><b>${v}</b><span>${VOW[v][0]}</span></button>`).join('')}</div>
  <div class="pl-ctl" style="margin-top:0">
   <div><h3>Shape the tract</h3>
    <div class="pl-k"><label for="pl-place">Tongue position <output id="pl-place-o"></output></label><input type="range" id="pl-place" min="2" max="13.6" step=".05"><small><span>Low in the throat</span><span>Front of the mouth</span></small></div>
    <div class="pl-k"><label for="pl-rise">Tongue closeness <output id="pl-rise-o"></output></label><input type="range" id="pl-rise" min="0" max="1" step=".01"><small><span>Relaxed</span><span>Close to the wall</span></small></div>
    <div class="pl-k"><label for="pl-lips">Lips <output id="pl-lips-o"></output></label><input type="range" id="pl-lips" min=".04" max="1" step=".01"><small><span>Rounded, forward</span><span>Open, spread</span></small></div>
    <div class="pl-k"><label for="pl-q2">Fold tension <output id="pl-q2-o"></output></label><input type="range" id="pl-q2" min=".6" max="2.2" step=".02"><small><span>Low pitch</span><span>High pitch</span></small></div>
   </div>
   <div><h3>What to notice</h3><ul class="pl-rules">
     <li><b>Tongue forward raises F2.</b>Compare /i/ with /u/.</li>
     <li><b>A lower tongue and a wider mouth raise F1.</b>Compare /i/ with /æ/.</li>
     <li><b>Rounding the lips lowers the formants.</b>Choose /i/ and move only the lips.</li>
     <li><b>Pitch does not change the vowel.</b>Move the tension: the lines spread out, but the peaks stay in place.</li></ul></div>
  </div>
 </section>

 <section class="pl-sec" id="pl-imaging" aria-labelledby="pl-h3"></section>

 <details class="pl-more" style="margin-top:44px"><summary>About these models and their limits</summary>
  <ul><li>Folds: the simplified two-mass model of Steinecke and Herzel (1995), with their standard values. Tension scales stiffness up and mass down. The numbers describe the model, not a patient.</li>
  <li>Phonation is explained after van den Berg (1958) and Titze (1980).</li>
  <li>Vocal tract: a 17 cm tube in 43 sections whose width follows the tongue and lips you see. Vowel targets are the men’s averages of Peterson and Barney (1952). The low front vowels /ɛ/ and /æ/ come out slightly lower than those averages.</li>
  <li>The vocal tract does not push back on the folds here. The nose, the teeth and speaker differences are left out.</li></ul>
  <p class="small mut">van den Berg, J. (1958). Myoelastic-aerodynamic theory of voice production. <i>J Speech Hear Res, 1</i>, 227–244. Titze, I. R. (1980). Comments on the myoelastic-aerodynamic theory of phonation. <i>J Speech Hear Res, 23</i>, 495–510. Steinecke, I., &amp; Herzel, H. (1995). Bifurcations in an asymmetric vocal-fold model. <i>J Acoust Soc Am, 97</i>, 1874–1884. Peterson, G. E., &amp; Barney, H. L. (1952). Control methods used in a study of the vowels. <i>J Acoust Soc Am, 24</i>, 175–184.</p></details>
</div>`;

let host, ready = false, live = false, raf = 0;
const P = { ps: 8, q: 1, gap: .05, asym: 1 }, T = { place: 4.51, rise: .87, lips: 1 }, aim = { ...T };
let info = null, running = true, speed = 3.4, stopAt = -1, hist = [], simT = 0, phase = 0, seen = new Set(), glide = 0;
const F = new M.Folds();

/* ---------- sound ---------- */
let ac = null, node = null, playing = null, mouth = true;
async function sound(which) {
  if (playing === which) which = null;
  playing = which;
  if (which && !node) try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    await ac.resume();
    await ac.audioWorklet.addModule('production-model.js?v=1');
    node = new AudioWorkletNode(ac, 'voice-production', { numberOfInputs: 0, outputChannelCount: [1] });
    node.connect(ac.destination);
  } catch (e) { playing = null; node = null; host.querySelectorAll('.pl-hear').forEach(b => { b.textContent = 'Sound is not available in this browser'; b.disabled = true; }); return; }
  if (ac) ac.resume();
  send();
  host.querySelectorAll('.pl-hear').forEach(b => { const on = b.dataset.hear === playing; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Stop the sound' : b.dataset.hear === 'folds' ? 'Hear this voice' : 'Hear this vowel'; });
}
function send() { node && node.port.postMessage({ folds: { ...P }, tract: { ...T }, mouth: playing === 'vowel' || mouth, on: !!playing }); }

/* ---------- folds: numbers and words ---------- */
let later = 0;
function folds(from) {
  F.set(P);
  for (const k of ['ps', 'q', 'gap', 'asym']) if (from !== k) $('pl-' + k).value = P[k];
  if (from !== 'q2') $('pl-q2').value = P.q;
  $('pl-ps-o').textContent = P.ps.toFixed(1) + ' cmH₂O';
  $('pl-gap-o').textContent = P.gap < .015 ? 'pressed' : P.gap < .08 ? 'just touching' : 'apart';
  $('pl-asym-o').textContent = Math.round(P.asym * 100) + '% of the left';
  send(); clearTimeout(later); later = setTimeout(measure, 60);
}
function measure() {
  info = M.settle(P); const ptp = M.threshold(P);
  const hz = info.vib ? Math.round(info.f0) + ' Hz' : 'none';
  $('pl-f0').textContent = hz; $('pl-q-o').textContent = $('pl-q2-o').textContent = info.vib ? hz : 'no voice';
  $('pl-cq').textContent = info.vib ? Math.round(info.closed * 100) + '%' : '–';
  $('pl-flow').textContent = Math.round(info.mean / 10) * 10 + ' mL/s';
  $('pl-ptp').textContent = ptp ? ptp.toFixed(1) + ' cmH₂O' : 'over 30';
  const pre = Object.keys(PRE).find(k => ['ps', 'q', 'gap', 'asym'].every(x => Math.abs(PRE[k][1][x] - P[x]) < 1e-6));
  host.querySelectorAll('[data-pre]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pre === pre));
  let say;
  if (pre && !(pre !== 'low' && !info.vib)) say = PRE[pre][2];
  else if (!info.vib) say = info.max <= .001 ? 'The folds are pressed so tightly that this pressure cannot open them. No air passes and there is no voice.' : 'There is no vibration. ' + (ptp && ptp > P.ps ? `These folds need about ${ptp.toFixed(1)} cmH₂O, more than the lungs are giving.` : 'The folds are too far apart for the air to move them.');
  else say = [`The folds vibrate about ${Math.round(info.f0)} times each second.`, info.jitter > 1.5 ? 'The cycles are not all alike, which can be heard as roughness.' : 'Each cycle is like the last.', info.closed < .02 ? 'They never close fully, so air leaks through the whole cycle.' : info.closed > .42 ? 'They stay closed for a large part of the cycle.' : 'They close fully in every cycle.'].join(' ');
  $('pl-say').textContent = say;
  const did = k => host.querySelector(`[data-try="${k}"]`).classList.add('ok');
  if (!info.vib && ptp && P.ps < ptp && ptp - P.ps < 1 && P.gap < .08) did('ptp');
  if (info.vib && info.f0 >= 260) did('tense');
  if (info.vib && info.closed < .01 && info.min > .003 && P.q < 1.5) did('leak');
  // which steps exist in this voice
  const g = new M.Folds(); g.set(P); seen = new Set();
  for (let i = 0; i < 16000; i++) { g.step(.02); if (i > 11000 && info.vib) seen.add(phaseOf(g)); }
  host.querySelectorAll('[data-phase]').forEach(b => { b.disabled = !seen.has(+b.dataset.phase); });
  if (stopAt >= 0 && !seen.has(stopAt)) { stopAt = -1; }
  if (!running && !info.vib) run(true);
}
const phaseOf = f => f.a1 <= 0 && f.a2 <= 0 ? 0 : f.a2 <= 0 ? 1 : f.a1 <= 0 ? 4 : f.a1 >= f.a2 ? 2 : 3;
function run(on) { running = on; if (on) stopAt = -1; $('pl-run').textContent = on ? 'Pause' : 'Play'; }

/* ---------- canvases ---------- */
const boards = [];
function board(id, draw) {
  const c = $(id), g = c.getContext('2d'), b = { c, g, draw, w: 0, h: 0, on: true };
  new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1); b.w = c.clientWidth; b.h = c.clientHeight; c.width = b.w * d; c.height = b.h * d; g.setTransform(d, 0, 0, d, 0, 0); paint(b, 0); }).observe(c);
  new IntersectionObserver(([e]) => { b.on = e.isIntersecting; }).observe(c);
  boards.push(b); return b;
}
const paint = (b, dt) => { if (b.w && b.h) { b.g.clearRect(0, 0, b.w, b.h); b.g.save(); b.draw(b.g, b.w, b.h, dt); b.g.restore(); } };
const text = (g, s, x, y, o = {}) => { g.font = `${o.w || 500} ${o.s || 14}px Inter, sans-serif`; g.fillStyle = o.c || '#fff'; g.textAlign = o.a || 'left'; g.textBaseline = o.b || 'alphabetic'; g.fillText(s, x, y); };
function curve(g, p, move = true) {
  if (move) g.moveTo(...p[0]);
  for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], d = p[i + 1], e = p[i + 2] || d; g.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, ...d); }
}
function arrow(g, x, y, len, color, th = 5) {
  if (Math.abs(len) < 5) return;
  const s = Math.sign(len), h = Math.min(13, Math.abs(len)); g.fillStyle = g.strokeStyle = color; g.lineWidth = th; g.lineCap = 'butt';
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + len - s * h * .8, y); g.stroke();
  g.beginPath(); g.moveTo(x + len, y); g.lineTo(x + len - s * h, y - h * .72); g.lineTo(x + len - s * h, y + h * .72); g.closePath(); g.fill();
}

/* front view */
const dots = Array.from({ length: 190 }, () => ({ u: Math.random() * 2 - 1, y: Math.random(), z: Math.random() }));
let puff = 0;
function front(g, w, h, dt) {
  const cx = w / 2, S = Math.min(w / 620, h / 440), yL = h * .565, yU = h * .4, H = 1150 * S;
  const half = (i, k) => { const s = F.s, x = k ? s[4 + i] : s[i]; return P.gap / (2 * M_L) + x; };
  const mid1 = Math.max(0, F.a1) > 0 ? 0 : (half(0, 0) - half(0, 1)) / 2, mid2 = F.a2 > 0 ? 0 : (half(2, 0) - half(2, 1)) / 2;
  const edge = (i, k) => { const a = i ? F.a2 : F.a1, m = i ? mid2 : mid1; return a <= 0 ? (k ? -m : m) * H : half(i, k) * H; };
  const wall = 150 * S;
  const inner = k => { // outline of one fold from trachea up to the ventricle; distances from the midline
    const l = edge(0, k), u = edge(2, k), t = clamp(Math.max(l, u) / 60, 0, 1);
    return [[wall, h + 12], [wall, h * .9], [wall * .93, h * .8], [lerp(wall * .55, l, .32), h * .695], [l + 5 * S, yL + 21 * S], [l, yL], [(l + u) / 2 - (F.a1 > 0 && F.a2 > 0 ? 0 : 0), (yL + yU) / 2], [u, yU], [u + 9 * S, yU - 17 * S], [u + 46 * S, yU - 29 * S], [wall * 1.28, yU - 24 * S], [wall * 1.62, yU - 33 * S]];
  };
  const am = Math.max(0, Math.min(F.a1, F.a2)), R = inner(1), Lf = inner(0);
  const widthAt = y => { const a = R; for (let i = 1; i < 8; i++) if (y >= a[i][1]) { const t = (y - a[i][1]) / (a[i - 1][1] - a[i][1]); const f = q => lerp(q[i][0], q[i - 1][0], t); return [f(R), f(Lf)]; } const o = clamp((yU - y) / (h * .3)); return [lerp(R[7][0], wall * .9, o), lerp(Lf[7][0], wall * .9, o)]; };

  // pressure under the folds
  const gr = g.createLinearGradient(0, yL, 0, h), pa = clamp(P.ps / 20);
  gr.addColorStop(0, `rgba(183,176,255,${.1 + .42 * pa})`); gr.addColorStop(1, `rgba(183,176,255,${.04 + .2 * pa})`);
  g.fillStyle = gr; g.beginPath(); g.moveTo(cx - wall, h); for (let y = h; y > yL; y -= 6) g.lineTo(cx - widthAt(y)[0], y); for (let y = yL; y < h; y += 6) g.lineTo(cx + widthAt(y)[1], y); g.lineTo(cx + wall, h); g.fill();

  // air
  const flow = am * Math.sqrt(P.ps); puff += (flow - puff) * .2;
  for (const d of dots) {
    let y = d.y * h; const [a, b] = widthAt(y), below = y > yL + 4;
    let v = below ? 26 + flow * 520 : y < yU ? 34 + 900 * flow * (.4 + y / h) : 1500 * flow + 60;
    if (below && am <= 0) v = 26 * clamp((y - yL - 26 * d.z * 3) / 60);
    y -= v * dt * S * 1.5;
    if (am <= 0 && y < yL + 10 && y > yU) y = y > (yL + yU) / 2 ? yL + 12 + d.z * 26 : yU - 4;
    if (y < -8) { y = h + 6; d.u = Math.random() * 2 - 1; d.z = Math.random(); }
    d.y = y / h;
    const x = cx + (d.u < 0 ? d.u * Math.max(0, a - 4) : d.u * Math.max(0, b - 4)) + (y < yU ? Math.sin(y * .05 + d.z * 9) * 9 * S * clamp((yU - y) / 90) : 0);
    g.globalAlpha = y < yU ? .85 * clamp(y / (h * .25)) : .9; g.fillStyle = INK.air;
    g.beginPath(); g.arc(x, y, (1.7 + d.z * 1.7) * S + .4, 0, 7); g.fill();
  }
  g.globalAlpha = 1;

  // the folds
  for (const k of [1, 0]) {
    const s = k ? -1 : 1, X = p => [cx + s * p[0], p[1]], line = k ? R : Lf, far = w;
    const layer = (inset, col) => {
      const q = line.map(([x, y], i) => [x + inset * [.7, .7, .8, 1, 1.05, 1, 1, 1, .95, .5, .1, 0][i], y + inset * [0, 0, 0, .1, -.12, 0, 0, .25, .75, .95, .8, .7][i]].slice());
      g.beginPath(); curve(g, q.map(X)); g.lineTo(cx + s * far, q[11][1]); g.lineTo(cx + s * far, h + 12); g.closePath(); g.fillStyle = col; g.fill();
    };
    layer(0, INK.cover); layer(13 * S, INK.lig); layer(24 * S, INK.mus);
    // muscle fibres, cut across
    g.save(); g.beginPath(); const q = line.map(([x, y], i) => [x + 34 * S, y + (i > 7 ? 26 * S : 0)]); curve(g, q.map(X)); g.lineTo(cx + s * far, q[11][1]); g.lineTo(cx + s * far, h); g.closePath(); g.clip();
    g.fillStyle = INK.musd; for (let a = 0; a < 15; a++) for (let b = 0; b < 15; b++) { g.beginPath(); g.ellipse(cx + s * (edge(2, k) * .7 + (44 + a * 21 + (b % 2) * 10) * S), yU + (4 + b * 19) * S, 6.4 * S, 5.2 * S, 0, 0, 7); g.fill(); }
    g.restore();
    // false fold above
    g.beginPath(); curve(g, [[cx + s * wall * 1.62, yU - 52 * S], [cx + s * wall * 1.1, yU - 66 * S], [cx + s * wall * .84, yU - 98 * S], [cx + s * wall * .98, yU - 140 * S], [cx + s * wall * 1.3, -10]]); g.lineTo(cx + s * far, -10); g.lineTo(cx + s * far, yU - 45 * S); g.closePath(); g.fillStyle = '#8d4a63'; g.fill();
  }
  // forces on the lower edges
  const f = F.forces(), y = yL + 2 * S, ref = 150 * S / .0046;
  for (const k of [1, 0]) { const s = k ? -1 : 1, x = cx + s * (edge(0, k) + 34 * S); arrow(g, x, y - 13 * S, s * clamp(f.air * ref, 0, 150 * S), INK.air, 7 * S); arrow(g, cx + s * (edge(0, k) + 34 * S + (f.spring < 0 ? clamp(-f.spring * ref, 0, 150 * S) : 0)), y + 15 * S, s * clamp(f.spring * ref, -150 * S, 150 * S), INK.recoil, 7 * S); }
  text(g, 'Right fold', 18, h - 18, { w: 600 }); text(g, 'Left fold', w - 18, h - 18, { w: 600, a: 'right' });
  text(g, 'Air from the lungs', cx, h - 14, { a: 'center', c: '#fff' });
}
const M_L = 1.4;

/* view from above: front of the neck at the top, as in endoscopy */
function above(g, w, h) {
  const cx = w / 2, cy = h * (h < 320 ? .59 : .54), ry = Math.min(h * (h < 320 ? .335 : .37), w * .5), rx = ry * .82, H = ry * 4.6;
  g.beginPath(); g.ellipse(cx, cy, rx * 1.16, ry * 1.1, 0, 0, 7); g.fillStyle = '#8d4a63'; g.fill();
  g.beginPath(); g.ellipse(cx, cy, rx, ry * .97, 0, 0, 7); g.fillStyle = '#5c2a4e'; g.fill();
  const n = 34, y0 = cy - ry * .8, len = ry * 1.52, m1 = F.a1 > 0 ? 0 : (F.s[0] - F.s[4]) / 2, m2 = F.a2 > 0 ? 0 : (F.s[2] - F.s[6]) / 2;
  const side = (i, k) => { const a = i ? F.a2 : F.a1, x = F.s[i + (k ? 4 : 0)], m = (i ? m2 : m1) * (k ? -1 : 1), gap = Math.max(0, P.gap) / 2.8, out = [];
    for (let j = 0; j <= n; j++) { const v = j / n, sh = Math.sin(Math.PI * clamp(v * 1.02)) ** .8; let e = a <= 0 ? m * sh : Math.max(-.004, (x + gap * .35) * sh + gap * (.2 + 1.35 * v) * (P.gap > .06 ? 1 : .45) * sh ** .3); if (a > 0 && P.gap <= .06) e = Math.max(m * sh, e); out.push([cx + (k ? -1 : 1) * e * H, y0 + v * len]); } return out; };
  const up = [side(2, 1), side(2, 0)], lo = [side(0, 1), side(0, 0)];
  // folds as pearly bands
  for (const k of [0, 1]) { const s = k ? 1 : -1, e = up[k]; g.beginPath(); e.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.quadraticCurveTo(cx + s * rx * .66, cy + ry * .52, cx + s * rx * .52, cy); g.quadraticCurveTo(cx + s * rx * .4, cy - ry * .55, cx, y0); const gr = g.createLinearGradient(cx, 0, cx + s * rx * .56, 0); gr.addColorStop(0, '#fff6f0'); gr.addColorStop(.55, '#ffe3d6'); gr.addColorStop(1, '#e9a48f'); g.fillStyle = gr; g.fill(); }
  // opening, with the lower edges showing inside it
  g.beginPath(); up[0].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); [...up[1]].reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = INK.cover; g.fill(); g.save(); g.clip();
  g.beginPath(); lo[0].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); [...lo[1]].reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = '#0e0518'; if (F.a1 > 0) g.fill(); g.restore();
  // arytenoids
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * rx * .27, cy + ry * .86, rx * .25, ry * .17, s * .3, 0, 7); g.fillStyle = '#b9627a'; g.fill(); }
  text(g, 'Front of the neck', cx, cy - ry * 1.1 - 9 < 44 ? 48 : cy - ry * 1.1 - 9, { a: 'center', s: 13.5, c: '#d9cfe6' });
  text(g, 'Right', cx - rx * 1.16 - 8 < 40 ? 12 : cx - rx * 1.16 - 8, h - 18, { a: cx - rx * 1.16 - 8 < 40 ? 'left' : 'right', w: 600 }); text(g, 'Left', Math.min(w - 12, cx + rx * 1.16 + 42), h - 18, { a: 'right', w: 600 });
}

/* opening over time */
function area(g, w, h) {
  const span = 34, x = t => w - 24 - (simT - t) / span * (w - 24), y = a => h - 22 - clamp(a / .28) * (h - 54);
  g.fillStyle = '#ffffff12'; let a = null;
  for (const p of hist) { if (p[1] <= 0 && a === null) a = p[0]; if ((p[1] > 0 || p === hist[hist.length - 1]) && a !== null) { g.fillRect(x(a), 34, x(p[0]) - x(a), h - 56); a = null; } }
  g.beginPath(); hist.forEach((p, i) => i ? g.lineTo(x(p[0]), y(p[1])) : g.moveTo(x(p[0]), y(p[1]))); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.stroke();
  if (hist.length) { const p = hist[hist.length - 1]; g.beginPath(); g.arc(x(p[0]), y(p[1]), 6, 0, 7); g.fillStyle = '#e5462a'; g.fill(); }
  text(g, 'Opening between the folds', 20, 24, { w: 600, s: 15 }); text(g, 'Shaded: closed', w - 20, 24, { a: 'right', s: 13.5, c: '#d9cfe6' });
}

/* ---------- vocal tract ---------- */
const WALL = (() => { // back wall, palate, upper teeth and lip; resampled to one point per section
  const k = [[418, 560], [421, 505], [423, 450], [421, 392], [412, 338], [391, 296], [357, 270], [316, 259], [274, 259], [236, 270], [207, 291], [187, 316], [160, 326]], o = [];
  for (let i = 0; i < k.length - 1; i++) for (let j = 0; j < 40; j++) { const a = k[i - 1] || k[i], b = k[i], c = k[i + 1], d = k[i + 2] || c, u = j / 40; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3))); }
  o.push(k[k.length - 1]); const L = [0]; for (let i = 1; i < o.length; i++) L.push(L[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]));
  const tot = L[L.length - 1], out = []; let j = 0;
  for (let i = 0; i < M.N; i++) { const s = (i + .5) / M.N * tot; while (L[j + 1] < s) j++; const a = o[Math.max(0, j - 6)], b = o[Math.min(o.length - 1, j + 7)], n = Math.hypot(b[0] - a[0], b[1] - a[1]); out.push({ x: o[j][0], y: o[j][1], nx: (b[1] - a[1]) / n, ny: -(b[0] - a[0]) / n }); }
  out.px = tot / (M.N * M.DX); return out;
})();
let view = { s: 1, x: 0, y: 0 }, drag = false, wave = 0, hot = [0, 0];
function shape() { const d = M.widths(T); return WALL.map((p, i) => [p.x + p.nx * d[i] * WALL.px, p.y + p.ny * d[i] * WALL.px]); }
function tract(g, w, h, dt) {
  const s = Math.min(w / 480, h / 640), ox = w / 2 - 292 * s, oy = (h - 640 * s) / 2; view = { s, x: ox, y: oy };
  g.translate(ox, oy); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  const inn = shape(), out = (1 - T.lips) * 15, tip = inn[36], low = inn[41], drop = clamp(low[1] - 344, 0, 60);
  // head
  g.beginPath();
  curve(g, [[470, 40], [400, 8], [318, 6], [250, 30], [206, 74], [186, 124], [183, 168], [186, 196], [162, 238], [140, 268], [144, 286], [166, 292], [167, 304], [156 - out, 316], [152 - out, 328]]);
  const lx = 156 - out, ly = Math.max(336, low[1] + 3);
  g.lineTo(lx + 8, ly); curve(g, [[lx + 8, ly], [lx, ly + 10], [lx + 7, ly + 27], [170, ly + 42], [164, ly + 64], [174, ly + 90], [206, ly + 108], [258, 470 + drop * .3], [298, 494], [316, 520], [310, 548], [318, 580], [322, 645]], false);
  g.lineTo(520, 645); g.bezierCurveTo(505, 520, 560, 420, 560, 260); g.bezierCurveTo(560, 140, 530, 80, 470, 40); g.closePath(); g.fillStyle = '#452a63'; g.fill();
  // nasal cavity, separate from the mouth by a raised velum
  g.beginPath(); curve(g, [[172, 276], [214, 236], [280, 222], [346, 228], [388, 250], [370, 246], [316, 240], [270, 240], [228, 252], [190, 280]]); g.fillStyle = '#2c1746'; g.fill();
  // airway
  g.beginPath(); g.moveTo(WALL[0].x, 645); WALL.forEach(p => g.lineTo(p.x, p.y)); g.lineTo(150 - out, 328); g.lineTo(lx + 6, ly); for (let i = M.N - 1; i >= 0; i--) g.lineTo(...inn[i]); g.lineTo(inn[0][0], 645); g.closePath(); g.fillStyle = '#12071f'; g.fill();
  // sound waves along the airway
  const on = !!playing; wave = (wave + dt * (on ? .42 : .12)) % 1; g.strokeStyle = INK.air;
  g.save(); g.clip();
  for (let k = 0; k < 15; k++) { const u = ((k + wave * 3) / 15 % 1) * (M.N - 1), i = Math.floor(u), a = WALL[i], b = inn[i]; g.globalAlpha = on ? .95 : .4; g.lineWidth = 3; g.beginPath(); g.moveTo(a.x, a.y); const nx = WALL[Math.min(M.N - 1, i + 1)].x - a.x, ny = WALL[Math.min(M.N - 1, i + 1)].y - a.y; g.quadraticCurveTo((a.x + b[0]) / 2 + nx * 1.6, (a.y + b[1]) / 2 + ny * 1.6, ...b); g.stroke(); }
  g.restore();
  for (let k = 0; k < 4; k++) { const u = (k + wave * 4 % 1) / 4; g.globalAlpha = (1 - u) * (on ? .95 : .3); g.lineWidth = 3; g.beginPath(); g.arc(170 - out, 336 + drop * .3, 34 + u * 104, Math.PI - .16 - .42 * T.lips, Math.PI + .16 + .42 * T.lips); g.stroke(); }
  g.globalAlpha = 1;
  // tongue: its surface is the lower side of the airway
  const sur = inn.slice(6, 37).filter((_, i) => i % 2 === 0); 
  g.beginPath(); curve(g, sur); curve(g, [sur[sur.length - 1], [Math.max(206, tip[0] + 14), tip[1] + 24], [226, 420 + drop * .4], [270, 458], [322, 486], sur[0]], false); g.closePath(); g.fillStyle = INK.mus; g.fill();
  g.save(); g.clip(); g.strokeStyle = INK.musd; g.lineWidth = 3; for (let i = 7; i < 37; i += 2) { g.beginPath(); g.moveTo(...inn[i]); g.quadraticCurveTo(lerp(inn[i][0], 236, .55) + 12, lerp(inn[i][1], 440, .5) - 6, 236, 436 + drop * .3); g.stroke(); }
  g.strokeStyle = INK.cover; g.lineWidth = 13; g.beginPath(); curve(g, sur); g.stroke(); g.restore();
  // teeth and lips
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(180, 308); g.lineTo(191, 306); g.lineTo(183, 331); g.lineTo(177, 330); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(181, low[1] + 32); g.lineTo(193, low[1] + 34); g.lineTo(185, low[1] + 5); g.lineTo(179, low[1] + 6); g.closePath(); g.fill();
  g.fillStyle = INK.cover; g.beginPath(); curve(g, [[166, 304], [153 - out, 312], [150 - out, 326], [164 - out * .6, 331], [174, 322]]); g.closePath(); g.fill();
  g.beginPath(); curve(g, [[172, ly + 4], [160 - out * .8, ly - 3], [151 - out, ly + 7], [157 - out * .7, ly + 23], [172, ly + 30]]); g.closePath(); g.fill();
  // palate line, epiglottis, folds
  g.strokeStyle = '#f1e6ff'; g.lineWidth = 4; g.beginPath(); curve(g, WALL.slice(22, 39).map(p => [p.x, p.y])); g.stroke();
  const e = inn[6]; g.strokeStyle = INK.cover; g.lineWidth = 8; g.beginPath(); curve(g, [[e[0] - 5, e[1] + 26], [e[0] + 1, e[1]], [e[0] + 15, e[1] - 30]]); g.stroke();
  const b = on ? Math.abs(Math.sin(performance.now() / 45)) * 3.5 : 1; g.lineWidth = 8; g.strokeStyle = '#fff'; const m = (inn[0][0] + WALL[0].x) / 2; g.beginPath(); g.moveTo(inn[0][0] - 4, 562); g.lineTo(m - b, 562); g.moveTo(m + b, 562); g.lineTo(WALL[0].x + 4, 562); g.stroke();
  // handle
  const i = Math.round(clamp(T.place / M.DX - .5, 6, 35)), q = [lerp(inn[i][0], inn[i][0] + WALL[i].nx * 17, 1), inn[i][1] + WALL[i].ny * 17]; hot = q;
  const pu = drag || still ? 0 : (performance.now() / 1700) % 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(...q, 11, 0, 7); g.fill(); g.globalAlpha = 1 - pu; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(...q, 12 + pu * 17, 0, 7); g.stroke(); g.globalAlpha = 1;
  const z = Math.max(15, 13.5 / s); text(g, 'Lips', 92, ly + 52, { w: 600, s: z }); text(g, 'Tongue', 232, 416 + drop * .2, { w: 600, s: z }); text(g, 'Vocal folds', inn[0][0] - 14, 567, { w: 600, s: z, a: 'right' });
}
const fx = (f, w) => 34 + (Math.log(2600) - Math.log(f)) / (Math.log(2600) - Math.log(680)) * (w - 68), fy = (f, h) => 22 + (Math.log(f) - Math.log(235)) / (Math.log(860) - Math.log(235)) * (h - 62);
let FM = [711, 1090, 2579], curveG = [], trail = [];
function chart(g, w, h) {
  const pt = v => [fx(VOW[v][5], w), fy(VOW[v][4], h)];
  g.beginPath(); ['i', 'æ', 'ɑ', 'ɔ', 'u'].forEach((v, i) => i ? g.lineTo(...pt(v)) : g.moveTo(...pt(v))); g.closePath(); g.fillStyle = '#ffffff12'; g.fill();
  const near = nearest();
  for (const v in VOW) { const [x, y] = pt(v); g.beginPath(); g.arc(x, y, 17, 0, 7); g.fillStyle = v === near ? '#fff' : '#ffffff26'; g.fill(); text(g, v, x, y + 1, { a: 'center', b: 'middle', s: 19, w: 600, c: v === near ? INK.deep : '#fff' }); }
  g.strokeStyle = '#ff8a70'; g.lineWidth = 2; g.beginPath(); trail.forEach((p, i) => { const q = [fx(p[1], w), fy(p[0], h)]; i ? g.lineTo(...q) : g.moveTo(...q); }); g.stroke();
  g.beginPath(); g.arc(clamp(fx(FM[1], w), 8, w - 8), clamp(fy(FM[0], h), 8, h - 30), 22, 0, 7); g.strokeStyle = '#ff6a4d'; g.lineWidth = 4.5; g.stroke();
  text(g, 'Left: higher F2', 4, h - 8, { s: 13.5, c: '#d9cfe6' }); text(g, 'Down: higher F1', w - 4, h - 8, { s: 13.5, c: '#d9cfe6', a: 'right' });
}
function nearest() { let b = null, m = .055; for (const v in VOW) { const d = Math.log(FM[0] / VOW[v][4]) ** 2 + Math.log(FM[1] / VOW[v][5]) ** 2; if (d < m) { m = d; b = v; } } return b; }
function spec(g, w, h) {
  const top = 30, base = h - 26, x = f => 6 + f / 4000 * (w - 12), db = v => clamp((20 * Math.log10(v) + 34) / 62), y = v => base - v * (base - top);
  const at = f => { const i = clamp(f / 20, 0, curveG.length - 1.01), k = Math.floor(i); return lerp(curveG[k], curveG[k + 1], i - k); };
  if (!curveG.length) return;
  g.beginPath(); g.moveTo(x(0), base); for (let f = 0; f <= 4000; f += 20) g.lineTo(x(f), y(db(at(f)))); g.lineTo(x(4000), base); g.closePath(); g.fillStyle = '#b7b0ff30'; g.fill();
  if (info && info.vib) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; for (let n = 1; n * info.f0 < 4000; n++) { const f = n * info.f0, v = db(at(f) * Math.pow(n, -.45)); g.beginPath(); g.moveTo(x(f), base); g.lineTo(x(f), y(v)); g.stroke(); } }
  g.beginPath(); for (let f = 0; f <= 4000; f += 20) g.lineTo(x(f), y(db(at(f)))); g.strokeStyle = INK.air; g.lineWidth = 2.5; g.stroke();
  let last = -99; FM.slice(0, 3).forEach((f, i) => { const X = Math.max(x(f), last + 74); last = X; text(g, `F${i + 1} ${Math.round(f / 10) * 10}`, clamp(X, 34, w - 36), Math.max(18, y(db(at(f))) - 9), { a: 'center', w: 600, s: 13.5 }); });
  text(g, '0 Hz', 4, h - 6, { s: 13, c: '#d9cfe6' }); text(g, '4000 Hz', w - 4, h - 6, { s: 13, c: '#d9cfe6', a: 'right' });
}
let key = '';
function tune() {
  const k = [T.place, T.rise, T.lips].map(v => v.toFixed(3)).join(); if (k === key) return; key = k;
  const f = M.formants(T); if (f.length > 1) FM = f; const A = M.areas(M.widths(T)); curveG = []; for (let q = 0; q <= 4000; q += 20) curveG.push(M.gain(A, q || 1, M.extra(T)));
  trail.push(FM); if (trail.length > 70) trail.shift(); send();
}
function labels() {
  const n = nearest(); $('pl-near').textContent = n ? `Closest to /${n}/ as in “${VOW[n][0]}”` : 'Between the usual vowels';
  $('pl-place-o').textContent = T.place > 11 ? 'hard palate' : T.place > 7.4 ? 'soft palate' : T.place > 4 ? 'upper throat' : 'lower throat';
  $('pl-rise-o').textContent = Math.round(T.rise * 100) + '%'; $('pl-lips-o').textContent = T.lips < .4 ? 'rounded' : T.lips < .8 ? 'neutral' : 'open';
}
function vowel(v, keep) { [aim.place, aim.rise, aim.lips] = VOW[v].slice(1, 4); if (!keep) glide = 0; mark(v); knobs(); }
const mark = v => host.querySelectorAll('[data-vow]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vow === v));
const knobs = skip => { for (const k of ['place', 'rise', 'lips']) if (k !== skip) $('pl-' + k).value = aim[k]; };

/* ---------- clock ---------- */
let prev = 0;
function frame(now) {
  raf = 0; if (!live) return;
  const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now;
  if (running) {
    const n = Math.max(1, Math.round(speed * dt / .01));
    for (let i = 0; i < n; i++) {
      F.step(.01); simT += .01; if (i % 3 === 0) hist.push([simT, Math.max(0, Math.min(F.a1, F.a2))]);
      const p = phaseOf(F); if (p !== phase) { phase = p; if (stopAt === p) { for (let j = 0; j < (p === 2 || p === 3 ? 90 : 34); j++) { const c = phaseOf(F); if (c !== p) break; F.step(.01); simT += .01; if (j % 3 === 0) hist.push([simT, Math.max(0, Math.min(F.a1, F.a2))]); } run(false); stopAt = -1; break; } }
    }
    while (hist.length && hist[0][0] < simT - 34) hist.shift();
  }
  const on = info && info.vib ? phaseOf(F) : -1; host.querySelectorAll('[data-phase]').forEach(b => b.classList.toggle('on', +b.dataset.phase === on));
  if (glide) { const seq = ['i', 'u', 'ɑ', 'i'], t = (now - glide) / 1500, i = Math.floor(t); if (i >= 3) { glide = 0; vowel('i'); } else { const a = VOW[seq[i]], b = VOW[seq[i + 1]], e = (x => x * x * (3 - 2 * x))(t - i); aim.place = lerp(a[1], b[1], e); aim.rise = lerp(a[2], b[2], e); aim.lips = lerp(a[3], b[3], e); knobs(); mark(); } }
  let moved = false; for (const k in T) { const d = aim[k] - T[k]; if (Math.abs(d) > 1e-3) { T[k] += d * .22; moved = true; } }
  if (moved) { tune(); labels(); }
  for (const b of boards) if (b.on) paint(b, running || b.c.id === 'pl-tract' ? (still ? 0 : dt) : 0);
  raf = requestAnimationFrame(frame);
}

function build() {
  host = $('v-production'); host.innerHTML = HTML; ready = true;
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.hear) sound(d.hear);
    else if (d.mouth) { mouth = d.mouth === '1'; host.querySelectorAll('[data-mouth]').forEach(x => x.setAttribute('aria-pressed', x === b)); send(); }
    else if (d.speed) { speed = +d.speed; host.querySelectorAll('[data-speed]').forEach(x => x.setAttribute('aria-pressed', x === b)); if (!running) run(true); }
    else if (d.phase) { stopAt = +d.phase; running = true; phase = -1; $('pl-run').textContent = 'Pause'; }
    else if (d.pre) { Object.assign(P, PRE[d.pre][1]); F.reset(); folds(); run(true); }
    else if (d.vow) vowel(d.vow);
    else if (b.id === 'pl-run') run(!running);
    else if (b.id === 'pl-glide') { glide = performance.now(); if (playing !== 'vowel') sound('vowel'); }
  });
  for (const k of ['ps', 'q', 'gap', 'asym']) $('pl-' + k).addEventListener('input', e => { P[k] = +e.target.value; if (F.s.every(v => Math.abs(v) < 1e-4)) F.reset(); if (!running) run(true); folds(k); });
  $('pl-q2').addEventListener('input', e => { P.q = +e.target.value; folds('q2'); });
  for (const k of ['place', 'rise', 'lips']) $('pl-' + k).addEventListener('input', e => { aim[k] = +e.target.value; glide = 0; mark(); });
  const c = $('pl-tract'), at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left - view.x) / view.s, (e.clientY - r.top - view.y) / view.s]; };
  const pull = e => { const [x, y] = at(e); let b = 6, m = 1e9; for (let i = 5; i < 35; i++) { const p = WALL[i], v = (x - p.x) * p.nx + (y - p.y) * p.ny, d = Math.abs((x - p.x) * p.ny - (y - p.y) * p.nx) + (v < -20 ? 500 : 0) + Math.abs(v) * .12; if (d < m) { m = d; b = i; } } const p = WALL[b], v = ((x - p.x) * p.nx + (y - p.y) * p.ny - 17) / WALL.px; aim.place = clamp((b + .5) * M.DX, 2, 13.6); aim.rise = clamp((1.55 - v) / 1.38); glide = 0; mark(); knobs(); };
  c.addEventListener('pointerdown', e => { const [x, y] = at(e); if (Math.hypot(x - hot[0], y - hot[1]) > 60) return; drag = true; c.setPointerCapture(e.pointerId); pull(e); });
  c.addEventListener('pointermove', e => drag && pull(e)); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { drag = false; });
  c.addEventListener('touchstart', e => { const [x, y] = at(e.touches[0]); if (Math.hypot(x - hot[0], y - hot[1]) <= 60) e.preventDefault(); }, { passive: false });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) sound(playing); });
  board('pl-front', front); board('pl-above', above); board('pl-area', area); board('pl-tract', tract); board('pl-chart', chart); board('pl-spec', spec);
  for (let i = 0; i < 9000; i++) { F.step(.02); }
  folds(); tune(); vowel('ɑ'); labels();
}
return {
  enter() { if (!ready) build(); live = true; prev = performance.now(); if (!raf) raf = requestAnimationFrame(frame); if (window.ImagingLab) ImagingLab.enter($('pl-imaging')); },
  leave() { live = false; if (window.ImagingLab) ImagingLab.leave(); if (playing) sound(playing); }
};
})();
