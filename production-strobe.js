/* Voice production lab: how the stroboscope makes slow motion.
   Needs production-model.js and imaging-scope.js. Use: StrobeLab.enter(emptySection), StrobeLab.leave().
   Timing used everywhere: the folds vibrate at f0; the light flashes every n cycles at (f0 - diff) / n,
   so each flash meets the folds a little later in the cycle and the picture moves at diff cycles per second. */
window.StrobeLab = (() => {
const S = window.ImagingScope, $ = i => document.getElementById(i), B = 'imaging/';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, mod = (a, n) => ((a % n) + n) % n;
/* f: starting pitch. low, high: teaching estimates. F: average formants of /i/, Peterson & Barney (1952). z: camera zoom. k: size of the cartilage in the neck drawing */
const WHO = {
 man: { n: 'Man', f: 120, low: 90, high: 220, F: [270, 2290, 3010], z: 250, k: 1, c: '#ff6a4d' },
 woman: { n: 'Woman', f: 200, low: 150, high: 400, F: [310, 2790, 3310], z: 292, k: .84, c: '#ff6a4d' },
 child: { n: 'Child', f: 280, low: 210, high: 500, F: [370, 3200, 3730], z: 335, k: .66, c: '#ff6a4d' }
};
const MIC = { good: [172, 192, 'On the thyroid cartilage'], high: [150, 92, 'Too high'], side: [232, 205, 'Too far to the side'] };
const seg = (k, o, on) => `<div class="pl-seg" role="group">${Object.entries(o).map(([v, t]) => `<button data-st-${k}="${v}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;

const PG = { why: 'Why use it', try: 'Try it', steps: 'Fast becomes slow', film: 'Pictures to movement', talbot: 'Old explanation', brain: 'What really happens', three: 'Three voices' };
const HTML = `
<h3 class="ex-t">How the stroboscope makes slow motion</h3>
<div class="pl-chips ex-row">${Object.entries(PG).map(([k, n]) => `<button data-st-pg="${k}" aria-pressed="${k === 'why'}">${n}</button>`).join('')}</div>
<section data-pg="why">
<div class="im-two"><div><b>Steady light is enough for</b><ul><li>Opening and closing of the folds (sniff and /i/)</li><li>Colour, swelling, mucus, masses</li><li>Squeezing above the folds</li><li>Nose, palate, throat and airway</li></ul></div>
<div><b>You need the stroboscope for</b><ul><li>Anything inside one cycle: the folds move over 100 times a second and steady light only shows a blur</li><li>The mucosal wave, amplitude and closure pattern</li><li>Telling a cyst from a nodule, or finding a stiff scar</li></ul></div></div>
<p class="im-note">The flash fires slightly off the voice’s own pitch, so each flash catches a slightly later moment. The eye joins the moments into slow motion. It is a sample of many cycles, not a film of one, so it works only when the voice is regular and lasts a few seconds. It works the same way on a flexible or a rigid scope.</p>
</section>
<section data-pg="try" data-only="mic" hidden>
<p>The stroboscope does not slow the folds down. It lights one instant of each cycle, a little later every time, and your brain joins the pictures.</p>
<div class="pl-stage st-stage">
 <div class="pl-bar st-top">${seg('light', { steady: 'Steady light', strobe: 'Stroboscope' }, 'strobe')}${seg('who', { man: 'Man', woman: 'Woman', child: 'Child' }, 'man')}<span class="sp"></span><button class="pl-hear" data-st-hear="voice" aria-pressed="false">Hear the voice</button><button data-st-hear="beat" aria-pressed="false">Hear voice and flash as two tones</button></div>
 <div class="st-views">
  <figure><figcaption>What the camera shows</figcaption><div class="st-eye"><canvas id="st-eye" role="img" aria-label="Simulated camera view of the vocal folds"></canvas><span style="left:50%;top:3%">Back</span><span style="left:50%;top:92%">Front</span><span style="left:37%;top:50%">Right fold</span><span style="left:63%;top:50%">Left fold</span></div><p class="st-hud" id="st-hud" aria-live="polite"></p><div class="st-pick pl-seg" role="group" aria-label="Show below the camera"><button data-st-ph="mic" aria-pressed="true">Microphone</button><button data-st-ph="flash" aria-pressed="false">Flashes</button><button data-st-ph="voice" aria-pressed="false">Voice</button></div></figure>
  <figure data-ph="mic"><figcaption>Where the neck microphone sits<span>Drag the ring. The microphone tells the stroboscope the pitch.</span></figcaption><div class="st-neckbox"><canvas id="st-neck" role="img" aria-label="Front of the neck with the microphone"></canvas><button id="st-mic" aria-label="Neck microphone. Drag it, or move it with the arrow keys"></button></div><div class="pl-bar">${seg('mic', { good: 'On the thyroid cartilage', high: 'Too high', side: 'Too far to the side' }, 'good')}</div></figure>
 </div>
 <canvas id="st-trace" data-ph="flash" role="img" aria-label="Fifty milliseconds of the voice with the moments of the flashes"></canvas>
 <div class="pl-bar" data-ph="flash"><span class="st-lb">Picture</span>${seg('pre', { back: 'Backwards', still: 'Still', slow: 'Slow motion' }, 'slow')}<label class="st-sl" id="st-dl"><span id="st-dt">Flash slower than the voice by</span><input type="range" id="st-diff" min="-2" max="2" step=".1" value="1"><output id="st-do"></output></label><label class="st-sl" id="st-pl" hidden>Moment in the cycle<input type="range" id="st-ph" min="0" max="1" step=".01" value="0"></label></div>
</div>
<div class="pl-ctl" data-ph="voice">
 <div>
  <h3>Change the voice</h3>
  <div class="pl-chips"><button data-st-pitch="low">Low pitch</button><button data-st-pitch="f" aria-pressed="true">Comfortable</button><button data-st-pitch="high">High pitch</button><button data-st-pitch="glide">Glide up</button></div>
  <div class="pl-k"><label for="st-f0">Pitch (F0)<output id="st-f0o"></output></label><input type="range" id="st-f0" min="70" max="600" step="1" value="120"><small><span>Low</span><span>High</span></small></div>
  <h3>Voice quality</h3>
  <div class="pl-chips"><button data-st-irr="0" aria-pressed="true">Regular voice</button><button data-st-irr="1" aria-pressed="false">Irregular, hoarse voice</button></div>
  <h3>How often it flashes</h3>
  <div class="pl-chips"><button data-st-cam="0" aria-pressed="true">Once in every cycle</button><button data-st-cam="1" aria-pressed="false">Once per video picture, about 60 a second</button></div>
 </div>
 <div>
  <dl class="pl-num"><div><dt>Vocal folds</dt><dd id="st-n1"></dd></div><div><dt>Flashes</dt><dd id="st-n2"></dd></div><div><dt>Difference in rhythm</dt><dd id="st-n3"></dd></div><div><dt>One cycle on the screen lasts</dt><dd id="st-n4"></dd></div></dl>
  <p class="st-p" id="st-say" style="margin-top:14px"></p>
 </div>
</div>
<div class="st-try"><h3>Try this</h3><ol>
 <li data-t="still"><b>Freeze the folds without stopping the voice.</b> <span>Every flash now meets the same moment, because flash and folds keep the same rhythm.</span></li>
 <li data-t="lost"><b>Move the microphone until the picture jumps.</b> <span>Without a clear pitch the flashes land at random. In the clinic, check the microphone first.</span></li>
 <li data-t="high"><b>Raise the pitch above 250 Hz and watch the flashes.</b> <span>There are more cycles and more flashes, but the slow motion keeps its speed.</span></li>
</ol></div>
</section>

<section data-pg="steps" hidden><h3 class="st-h">Thirteen fast cycles become one slow one</h3>
<p class="st-p">Follow the dots. Each flash catches the folds a little later than the one before. The steps are enlarged here to one twelfth of a cycle so that you can see them. In the exam above they are about ten times smaller.</p>
<div class="pl-stage"><canvas id="st-steps" role="img" aria-label="Twelve flashes across thirteen cycles, the picture each one catches, and the slow cycle they form"></canvas></div>

</section>
<section data-pg="film" hidden><h3 class="st-h">When do still pictures become movement?</h3>
<p class="st-p">Flip books and cartoons use the same trick. Every picture is still, and the brain supplies the movement. Start slowly and speed up.</p>
<div class="pl-stage st-stage"><div class="pl-bar st-top">${seg('src', { horse: 'Horse, 1887', toon: 'Cartoon', folds: 'Flashes from above', real: 'Real stroboscopy' }, 'horse')}<span class="sp"></span><button id="st-play" aria-pressed="true">Pause</button></div>
 <canvas id="st-book" role="img" aria-label="A flip book showing the chosen pictures"></canvas>
 <div class="pl-bar"><label class="st-sl">Pictures per second<input type="range" id="st-fps" min="1" max="30" step="1" value="4"></label>${seg('fps', { 2: '2', 12: '12, cartoon', 17: '17', 24: '24, film' }, '')}</div></div>
<div class="st-scale" id="st-sc1"></div>
<p class="st-p" id="st-fsay"></p>

</section>
<section data-pg="talbot" hidden><h3 class="st-h">Why it works: the old explanation and the better one</h3>
<p class="st-p">Many textbooks explain stroboscopy with Talbot’s law and with an image that lingers on the retina. Both effects are real. A 2010 review showed that neither one explains the slow motion.</p>
<div class="pl-stage st-toys"><figure><figcaption>Talbot’s law is about brightness</figcaption><canvas id="st-disc" role="img" aria-label="A black and white disc, still or spinning"></canvas><div class="pl-bar"><button id="st-spin">Spin the disc</button><label class="st-sl">White part<input type="range" id="st-duty" min="10" max="90" value="50"><output id="st-dutyo"></output></label></div><p>A fast disc looks evenly grey, and as bright as its share of white. This tells you how bright a flashing light looks. It says nothing about movement.</p></figure>
<figure><figcaption>Persistence of vision merges pictures</figcaption><canvas id="st-toy" role="img" aria-label="A card with a bird on one side and a cage on the other"></canvas><div class="pl-bar"><button id="st-twirl">Twirl the card</button></div><p>The bird and the cage merge into one picture. If this happened in stroboscopy, the edges would smear. The often quoted 0.2 second “retinal lag” goes back to experiments of the 1800s.</p></figure></div>
</section>
<section data-pg="brain" hidden><h3 class="st-h">What really happens</h3>
<div class="st-real"><div><h4>1. Fast flashes look like steady light</h4><p>Above about 50 flashes a second you stop seeing flicker. The flash follows the voice, so it is faster than that.</p></div><div class="st-scale" id="st-sc2"></div></div>
<div class="st-real"><div><h4>2. The brain sees movement between samples</h4><p>This is apparent motion. It works best near 60 milliseconds between pictures, about 17 a second. There is no exact number of pictures that a person can see.</p></div><div class="st-scale" id="st-sc3"></div></div>

</section>
<section data-pg="three" hidden><h3 class="st-h">The same 50 milliseconds in three voices</h3>
<p class="st-p">A higher voice packs more cycles into the same time, so the stroboscope must flash more often to keep up.</p>
<div class="pl-stage"><canvas id="st-three" role="img" aria-label="Fifty milliseconds of a man, a woman and a child, with a flash in every cycle"></canvas><div class="pl-bar">${Object.entries(WHO).map(([k, w]) => `<button data-st-one="${k}" aria-pressed="false">Hear the ${w.n.toLowerCase()}, ${w.f} Hz</button>`).join('')}</div></div>
</section>

<details class="pl-more"><summary>What is real, what is simulated, and sources</summary>
<p>The larynx is one real picture, moved by the lab’s two-mass model. It is the same woman’s larynx for all three speakers, resized to suggest a smaller larynx and not to scale. The neck is a computer-made model and the cartoon is a drawing. The voices are synthetic. Low and high pitches, and the loss of signal as the microphone moves, are teaching estimates. Real systems may behave differently when they lose the pitch.</p>
<p class="small">Mehta, D. D., Deliyski, D. D., &amp; Hillman, R. E. (2010). Why laryngeal stroboscopy really works. <i>J Speech Lang Hear Res, 53</i>(5), 1263–1267. <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3553579" target="_blank" rel="noopener">Open access</a>. Microphone position: <a href="https://ncbi.nlm.nih.gov/books/n/statpearls/article-128223/" target="_blank" rel="noopener">StatPearls, stroboscopy</a>. One flash per video picture: <a href="https://entokey.com/the-science-of-stroboscopic-imaging/" target="_blank" rel="noopener">The science of stroboscopic imaging</a>. Cartoon drawings per second: <a href="https://animationpodcast.com/2005/06/04/ones-and-twos/" target="_blank" rel="noopener">Ones and twos</a>. Vowel resonances: Peterson, G. E., &amp; Barney, H. L. (1952), <i>J Acoust Soc Am, 24</i>, 175–184.</p>
<p class="small">Pictures: larynx and real stroboscopy frames by James P. Thomas, <a href="https://commons.wikimedia.org/wiki/File:Stroboscopy_Normal_Female_Vocal_Cords.webm" target="_blank" rel="noopener">Wikimedia Commons</a>, CC BY 3.0, adapted. Horse: Eadweard Muybridge, <i>Animal Locomotion</i>, plate 626 (1887), <a href="https://commons.wikimedia.org/wiki/File:Muybridge_race_horse_animated.gif" target="_blank" rel="noopener">public domain</a>.</p></details>`;

/* ---------- state ---------- */
let root, ready = false, live = false, raf = 0, prev = 0, tt = 0;
let who = 'man', f0 = 120, light = 'strobe', diff = still ? 0 : 1, ph = 0, irr = 0, cam = 0, mic = MIC.good.slice(0, 2), drag = false, glide = 0;
let rec, G = [], gl, thumbs = [], rnd = 0, rndAt = 0, cyc = 0;
let src = 'horse', fps = 4, pos = 0, play = !still, spin = 0, spinTo = 0, tw = 0, twTo = 0, duty = .5;
const boards = [], img = {}, FOLD = '#ff6a4d', DEEP = '#10242a';
const pic = n => img[n] || (img[n] = Object.assign(new Image(), { src: B + n }));

/* how well the microphone hears the folds, 0 to 1 */
function signal() {
  const k = WHO[who].k, [x, y] = mic, d = Math.min(Math.hypot(x - 150 - 22 * k, y - 192), Math.hypot(x - 150 + 22 * k, y - 192));
  return clamp(Math.max(Math.exp(-((d / 42) ** 2)), .42 * Math.exp(-(((x - 150) / 22) ** 2)) * (y > 215 && y < 330 ? 1 : 0)));
}
const lost = () => irr ? 1 : clamp((.62 - signal()) / .3);      // 0: follows the pitch, 1: flashes at random
const every = () => cam ? Math.max(1, Math.floor(f0 / 52)) : 1;
const rate = () => (f0 - diff) / every();
const amp = () => clamp((WHO[who].f / f0) ** .6, .45, 1.15);
const gap = p => { const x = mod(p, 1) * 64, i = Math.floor(x); return lerp(G[i % 64], G[(i + 1) % 64], x - i); };

/* ---------- sound: a pulse through three resonances, or two plain tones ---------- */
let ac, out, nodes = null, hear = '';
function sound(kind) {
  if (nodes) { const n = nodes, t = ac.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, .03); setTimeout(() => { n.o.forEach(o => o.stop()); n.g.disconnect(); }, 250); nodes = null; }
  hear = hear === kind ? '' : kind; marks(); if (!hear) return;
  ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
  if (!out) { out = ac.createDynamicsCompressor(); out.connect(ac.destination); }
  const g = ac.createGain(); g.gain.value = 0; g.connect(out); const o = [];
  if (hear === 'beat') { for (let i = 0; i < 2; i++) { const s = ac.createOscillator(); s.connect(g); s.start(); o.push(s); } g.gain.setTargetAtTime(.2, ac.currentTime, .05); }
  else {
    const N = 64, re = new Float32Array(N), im = new Float32Array(N); for (let k = 1; k < N; k++) im[k] = 1 / k ** 1.25;
    const s = ac.createOscillator(); s.setPeriodicWave(ac.createPeriodicWave(re, im)); s.start(); o.push(s);
    WHO[who].F.concat(4300).forEach((F, i) => { const b = ac.createBiquadFilter(), v = ac.createGain(); b.type = 'bandpass'; b.frequency.value = F; b.Q.value = F / [70, 110, 170, 260][i]; v.gain.value = [1, .55, .38, .15][i] * (i % 2 ? -1 : 1); s.connect(b); b.connect(v); v.connect(g); });
    const lo = ac.createBiquadFilter(), lv = ac.createGain(); lo.type = 'lowpass'; lo.frequency.value = 500; lv.gain.value = .12; s.connect(lo); lo.connect(lv); lv.connect(g);
    g.gain.setTargetAtTime(.75, ac.currentTime, .06);
  }
  nodes = { g, o }; tuneSound();
}
function tuneSound() {
  if (!nodes) return; const t = ac.currentTime, w = irr ? 1 + (Math.random() - .5) * .16 : 1 + .004 * Math.sin(tt * 32);
  nodes.o[0].frequency.setTargetAtTime(hear === 'beat' ? f0 : f0 * w, t, .012); if (nodes.o[1]) nodes.o[1].frequency.setTargetAtTime(f0 - diff, t, .012);
}

/* ---------- drawing helpers ---------- */
const text = (g, s, x, y, o = {}) => { g.font = `${o.w || 500} ${o.s || 13.5}px Inter, sans-serif`; g.textAlign = o.a || 'left'; g.textBaseline = 'middle'; if (o.k) { g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = o.k; g.strokeText(s, x, y); } g.fillStyle = o.c || '#fff'; g.fillText(s, x, y); };
function wave(g, x0, w, y, h, cycles, col, from = 0) { g.beginPath(); for (let x = 0; x <= w; x += 1.5) { const v = gap(from + x / w * cycles); g[x ? 'lineTo' : 'moveTo'](x0 + x, y - v * h); } g.strokeStyle = col; g.lineWidth = 2.4; g.lineJoin = 'round'; g.stroke(); }
function flash(g, x, a, b) { const l = g.createLinearGradient(x - 7, 0, x + 7, 0); l.addColorStop(0, 'rgba(190,215,255,0)'); l.addColorStop(.5, 'rgba(220,234,255,.5)'); l.addColorStop(1, 'rgba(190,215,255,0)'); g.fillStyle = l; g.fillRect(x - 7, a, 14, b - a); g.fillStyle = '#eaf2ff'; g.fillRect(x - 1, a, 2, b - a); }
const dot = (g, x, y, c = '#fff', r = 5) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = DEEP; g.stroke(); };

/* ---------- 1: camera ---------- */
const view = (Z, size) => ({ tex: 'b', Z, C: [666, 345], size, ab: [0, 0], bow: [0, 0], wav: [1, 1], mem: 1, pg: 0, cover: 0, gain: 1.05, soft: -.4, time: tt % 17 });
function eye() {
  if (!gl || !gl.ready()) return; const L = lost(), a = amp(), v = { ...view(WHO[who].z, 600), amp: [a, a], wav: [a, a] };
  if (light === 'steady') { cyc += 5; v.samples = Array.from({ length: 10 }, (_, i) => rec.at(cyc + i, (i + Math.random() * .5) / 10)); v.dark = .8; }
  else v.samples = [rec.at(0, mod(ph + rnd * L, 1))];
  gl.draw(v);
}
/* ---------- 2: neck ---------- */
let fit = { s: 1, x: 0, y: 0 };
function neck(g, w, h) {
  const s = Math.max(w / 470, h / 345), ox = w / 2 - 150 * s, oy = -4 * s, k = WHO[who].k, m = pic('strobe-neck.webp'); fit = { s, x: ox, y: oy }; $('st-mic').style.transform = `translate(${ox + mic[0] * s}px,${oy + mic[1] * s}px) translate(-50%,-50%)`;
  if (m.complete && m.width) g.drawImage(m, ox - 110 * s, oy - 10 * s, 520 * s, 390 * s);
  g.save(); g.translate(ox + 150 * s, oy + 192 * s); g.scale(s * k, s * k); g.translate(-150, -192);
  const fill = (d, y0, y1, a = .9) => { const p = new Path2D(d), l = g.createLinearGradient(112, y0, 188, y1); l.addColorStop(0, `rgba(255,252,244,${a})`); l.addColorStop(.45, `rgba(238,228,208,${a * .92})`); l.addColorStop(1, `rgba(186,166,142,${a * .9})`); g.shadowColor = 'rgba(70,25,10,.45)'; g.shadowBlur = 7 * s; g.shadowOffsetY = 2 * s; g.fillStyle = l; g.fill(p); g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(255,255,250,.5)'; g.lineWidth = .8; g.stroke(p); };
  g.lineCap = g.lineJoin = 'round';
  for (let i = 0; i < 5; i++) { const y = 258 + i * 13; fill(`M131 ${y} Q150 ${y + 7} 169 ${y} Q172 ${y + 4} 169 ${y + 7} Q150 ${y + 14} 131 ${y + 7} Q128 ${y + 4} 131 ${y}Z`, y, y + 12, .72 - i * .09); }
  fill('M113 128 C110 132 113 137 118 139 C126 149 138 151 150 151 C162 151 174 149 182 139 C187 137 190 132 187 128 C182 129 178 134 172 137 C165 140 157 141 150 141 C143 141 135 140 128 137 C122 134 118 129 113 128Z', 128, 151);
  const T = 'M150 176 C146 166 138 160 128 159 C120 158 113 160 109 156 C107 152 107 146 105 143 C102 144 102 152 103 160 C104 182 108 200 114 214 C115 220 114 226 117 229 C120 228 121 223 125 220 C134 219 143 222 150 226 C157 222 166 219 175 220 C179 223 180 228 183 229 C186 226 185 220 186 214 C192 200 196 182 197 160 C198 152 198 144 195 143 C193 146 193 152 191 156 C187 160 180 158 172 159 C162 160 154 166 150 176Z';
  fill(T, 150, 228); const sh = g.createLinearGradient(150, 0, 192, 0); sh.addColorStop(0, 'rgba(110,70,45,.30)'); sh.addColorStop(.25, 'rgba(110,70,45,.02)'); sh.addColorStop(1, 'rgba(110,70,45,.28)'); g.save(); g.clip(new Path2D(T)); g.fillStyle = sh; g.fillRect(150, 140, 60, 100); g.strokeStyle = 'rgba(120,80,55,.35)'; g.lineWidth = 1.6; g.stroke(new Path2D('M111 166 C119 178 121 196 117 212 M189 166 C181 178 179 196 183 212')); g.restore();
  fill('M127 234 C138 239 162 239 173 234 C177 238 177 246 173 251 C162 255 138 255 127 251 C123 246 123 238 127 234Z', 234, 254);
  g.restore();
  const at = (x, y) => [ox + (150 + (x - 150) * k) * s, oy + (192 + (y - 192) * k) * s], q = signal(); let ly = 0;
  for (const [t, x, y] of [['Hyoid bone', 116, 138], ['Thyroid cartilage', 108, 184], ['Cricoid', 126, 243], ['Trachea', 131, 288]]) { const [a, b] = at(x, y), Y = Math.max(b, ly + 24); ly = Y; g.font = '600 13.5px Inter, sans-serif'; const e = 14 + g.measureText(t).width + 6; g.strokeStyle = '#fff'; g.lineWidth = 1.3; g.beginPath(); if (e < a - 6) { g.moveTo(e, Y); g.lineTo(Math.max(e, a - 26), Y); g.lineTo(a, b); } g.stroke(); dot(g, a, b, '#fff', 2.5); text(g, t, 14, Y, { w: 600, k: 'rgba(16,36,42,.85)' }); }
  const mx = ox + mic[0] * s, my = oy + mic[1] * s, r = 13 * Math.max(1, s * .9), ring = q > .55 ? '#4fd39c' : q > .32 ? '#ffffff' : '#ff3b30';
  g.lineCap = 'round'; for (const [c, l, o] of [['rgba(60,20,10,.3)', 7, 4], ['#15181b', 5.5, 0], ['rgba(255,255,255,.28)', 1.2, -1.4]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(mx + o, my + o); g.bezierCurveTo(mx + 60 + o, my + 40 + o, mx + 34 + o, my + 130 + o, mx + 100 + o, h + 20); g.stroke(); }
  g.save(); g.shadowColor = 'rgba(50,15,5,.6)'; g.shadowBlur = 12; g.shadowOffsetX = 4; g.shadowOffsetY = 6; const m1 = g.createLinearGradient(mx - r, my - r, mx + r, my + r); m1.addColorStop(0, '#f2f5f6'); m1.addColorStop(.5, '#8f999e'); m1.addColorStop(1, '#3b4448'); g.fillStyle = m1; g.beginPath(); g.arc(mx, my, r, 0, 7); g.fill(); g.restore();
  const m2 = g.createRadialGradient(mx - r * .3, my - r * .35, 1, mx, my, r * .8); m2.addColorStop(0, '#59646a'); m2.addColorStop(1, '#14191c'); g.fillStyle = m2; g.beginPath(); g.arc(mx, my, r * .74, 0, 7); g.fill(); g.strokeStyle = ring; g.lineWidth = 3; g.beginPath(); g.arc(mx, my, r + 5, 0, 7); g.stroke();
  text(g, q > .55 ? 'Clear signal' : q > .32 ? 'Weak signal' : 'No pitch', clamp(mx + r + 12, 10, w - 96), my - r - 6, { w: 600, k: 'rgba(16,36,42,.85)' });
}
/* ---------- 3: 50 ms of real time ---------- */
const WIN = .05;
function trace(g, w, h) {
  const x0 = 16, W = w - 32, T = t => x0 + t / WIN * W, n = f0 * WIN, q = signal(), L = lost(), y1 = 78, y2 = h - 44, H = h - 178, ev = every();
  if (light === 'steady') { g.fillStyle = 'rgba(255,236,170,.2)'; g.fillRect(x0, 30, W, h - 62); }
  text(g, 'Neck microphone', x0, 18, { w: 600 });
  g.beginPath(); for (let x = 0; x <= W; x += 1.5) { const p = x / W * n * 2 * Math.PI, z = Math.sin(x * 1.7 + tt * 31) * Math.sin(x * .83 + tt * 17); g[x ? 'lineTo' : 'moveTo'](x0 + x, y1 - 18 - 20 * (q * (Math.sin(p) + .45 * Math.sin(2 * p + .8)) * (irr ? .55 + .5 * Math.sin(p * .37 + 1) : 1) * .75 + (1 - q) * .35 * z + irr * .5 * z)); } g.strokeStyle = '#b9cdd2'; g.lineWidth = 2; g.stroke();
  const N = []; if (light === 'strobe') for (let c = 0; c < n + 1; c += ev) { const r = L ? (mod(Math.sin((c + 1) * 91.7 + rndAt) * 437.5, 1) - .5) * L : 0, t = (c + ph + r + diff * c / f0) / f0; if (t >= 0 && t <= WIN) N.push(t); }
  N.forEach(t => flash(g, T(t), 30, y2 + 6));
  text(g, 'Opening between the vocal folds', x0, y1 + 24, { w: 600, k: DEEP });
  g.strokeStyle = '#ffffff3a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y2 + 1); g.lineTo(x0 + W, y2 + 1); g.stroke();
  wave(g, x0, W, y2, H * Math.min(1, amp()), n, WHO[who].c); N.forEach(t => dot(g, T(t), y2 - gap(t * f0) * H * Math.min(1, amp())));
  text(g, '0', x0, h - 14, { c: '#b9cdd2', s: 13 }); text(g, w < 500 ? '50 ms' : '50 milliseconds', x0 + W, h - 14, { a: 'right', c: '#b9cdd2', s: 13 });
  text(g, light === 'steady' ? 'Light on all the time' : `${+n.toFixed(1)} cycles, ${N.length} flashes`, w / 2, h - 14, { a: 'center', w: 600, c: light === 'steady' ? '#ffeeb0' : '#dce8ff', s: 13.5 });
}
/* ---------- 4: thirteen cycles, twelve flashes ---------- */
const K = 12;
function snap() { if (!gl || !gl.ready() || thumbs.length) return; const c = $('st-eye'); for (let i = 0; i < K; i++) { gl.draw({ ...view(262, 600), amp: [1, 1], samples: [rec.at(0, (i / K + .5) % 1)] }); const t = document.createElement('canvas'); t.width = t.height = 300; t.getContext('2d').drawImage(c, 0, 0, 300, 300); thumbs.push(t); } }
function steps(g, w, h) {
  const x0 = 18, W = w - 36, C = 13, sm = w < 700, tw = Math.min((W + 6) / (K + .3), 96), m = Math.max(0, tw / 2 - .25 / (C + .1) * W), WW = W - m, X = i => x0 + m + (i * C / K + .25) / (C + .1) * WW, y1 = sm ? 130 : h * .33, H = sm ? 76 : h * .19, cur = still ? 5 : Math.floor(tt * 2.2) % K, ty = y1 + 40, big = sm ? 170 : 0, y3 = h - 24, H3 = y3 - ty - tw - big - 42;
  text(g, 'The folds, in real time', x0, 20, { w: 600 }); const F = i => i * C / K + .5;
  for (let i = 0; i < K; i++) { g.globalAlpha = i === cur ? 1 : .45; flash(g, X(i), 40, y1 + 6); g.globalAlpha = 1; }
  wave(g, x0 + m, WW, y1, H, C + .1, FOLD, .25);
  for (let i = 0; i < K; i++) { const x = X(i), y = y1 - gap(F(i)) * H; dot(g, x, y, '#fff', i === cur ? 8 : 4.5);
    g.strokeStyle = i === cur ? '#fff' : '#ffffff2b'; g.lineWidth = i === cur ? 2 : 1; g.beginPath(); g.moveTo(x, y1 + 8); g.lineTo(x, ty); g.stroke();
    if (thumbs[i]) g.drawImage(thumbs[i], x - tw / 2 + 1, ty, tw - 2, tw - 2); if (i === cur) { g.beginPath(); g.arc(x, ty + tw / 2 - 1, tw / 2 - 1, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); } }
  if (big && thumbs[cur]) g.drawImage(thumbs[cur], w / 2 - 78, ty + tw + 10, 156, 156);
  text(g, 'What you see: one slow cycle', x0, ty + tw + big + 18, { w: 600 });
  g.beginPath(); for (let x = X(0); x <= X(K - 1); x += 2) { const p = (x - X(0)) / (X(K - 1) - X(0)) * (K - 1) / K + .5; g[x === X(0) ? 'moveTo' : 'lineTo'](x, y3 - gap(p) * H3); } g.strokeStyle = FOLD; g.lineWidth = 2.4; g.stroke();
  for (let i = 0; i < K; i++) dot(g, X(i), y3 - gap(F(i)) * H3, '#fff', i === cur ? 8 : 4);
}
/* ---------- 5: flip book ---------- */
const SRC = { horse: { n: 15, ar: 1.5 }, toon: { n: 12, ar: 1.5 }, folds: { n: K, ar: 1 }, real: { n: 6, ar: 436 / 320 } };
function shot(g, k, i, x, y, w, h) {
  const n = SRC[k].n; i = mod(i, n); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (k === 'horse' || k === 'real') { const m = pic(k === 'horse' ? 'strobe-horse.jpg' : 'loop-normal.jpg'); if (m.complete && m.width) { const sw = m.width / n; g.drawImage(m, i * sw, 0, sw, m.height, x, y, w, h); } }
  else if (k === 'folds') { g.fillStyle = '#0b0610'; g.fillRect(x, y, w, h); if (thumbs[i]) g.drawImage(thumbs[i], x, y, w, h); }
  else { g.translate(x, y); g.scale(w / 300, h / 200); toon(g, i / n); }
  g.restore();
}
/* an original cat and mouse, drawn from one number: where they are in the stride */
function toon(g, p) {
  const a = p * 2 * Math.PI, E = (x, y, rx, ry, c, r = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, 7); g.fillStyle = c; g.fill(); }, Ln = (pts, c, lw) => { g.beginPath(); g.moveTo(pts[0], pts[1]); pts.length > 6 ? g.bezierCurveTo(...pts.slice(2)) : g.quadraticCurveTo(...pts.slice(2)); g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); };
  g.fillStyle = '#ffe9a8'; g.fillRect(0, 0, 300, 200); g.fillStyle = '#f6c667'; g.fillRect(0, 158, 300, 42); g.fillStyle = '#e8a94c'; for (let i = -1; i < 5; i++) g.fillRect(i * 100 - p * 100 + 20, 176, 46, 5);
  g.fillStyle = '#f9d98a'; for (let i = -1; i < 4; i++) { const x = i * 150 - p * 150; g.fillRect(x + 30, 24, 60, 62); g.fillStyle = '#9fd3e6'; g.fillRect(x + 37, 31, 46, 48); g.fillStyle = '#f9d98a'; g.fillRect(x + 58, 31, 4, 48); }
  const b = Math.sin(a * 2) * 5, s = 1 + .12 * Math.cos(a), cy = 118 + b, o = '#3d4f8f', o2 = '#2f3d72';
  E(92, 160, 58, 5, 'rgba(120,70,10,.3)'); E(238, 160, 20, 3.5, 'rgba(120,70,10,.3)');
  const leg = (x, y, q, c, l = 34, t = 11) => { const u = Math.cos(a + q), v = Math.max(0, Math.sin(a + q)); Ln([x, y, x + u * l * .3 + 6, y + l * .5, x + u * l * .85, y + l - v * 17], c, t); E(x + u * l * .85 + 4, y + l - v * 17 + 1, t * .72, t * .48, '#fff'); };
  leg(62, cy + 6, .5, o2); leg(118, cy + 6, 3.4, o2);
  Ln([48, cy - 6, 14, cy - 10 - 14 * Math.sin(a), 30, cy - 50 + 10 * Math.cos(a), 6, cy - 52 + 12 * Math.sin(a + 1)], o, 9);
  E(90, cy, 47 * s, 21 / s, o, -.05); E(94, cy + 8, 32 * s, 11 / s, '#cfd8f5');
  leg(58, cy + 8, 0, o); leg(122, cy + 6, 2.9, o);
  const hx = 142 + 4 * Math.cos(a), hy = cy - 24; g.fillStyle = o; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(hx - 4 + d * 14 - 8, hy - 12); g.lineTo(hx - 4 + d * 17, hy - 36); g.lineTo(hx + 4 + d * 14, hy - 12); g.fill(); }
  E(hx, hy, 24, 21, o); E(hx + 9, hy + 8, 15, 10, '#cfd8f5'); E(hx + 2, hy - 6, 6, 8, '#fff'); E(hx + 14, hy - 6, 6, 8, '#fff'); E(hx + 5, hy - 5, 2.6, 4, '#111'); E(hx + 17, hy - 5, 2.6, 4, '#111'); E(hx + 21, hy + 3, 4, 3, '#e5462a'); Ln([hx + 4, hy + 12, hx + 14, hy + 19, hx + 22, hy + 9], DEEP, 2.2);
  const mb = Math.abs(Math.sin(a + 1)) * 9, my = 143 - mb; Ln([222, my, 204, my - 2, 206, my - 16 + 6 * Math.sin(a), 194, my - 12], '#a1673f', 3); for (const q of [0, 3.1]) { const u = Math.cos(a * 1 + q); Ln([236 + (q ? 6 : -6), my + 6, 238 + u * 5, my + 12, 238 + u * 14, my + 15 + mb * .5], '#a1673f', 4.5); }
  E(236, my, 17, 11, '#c07c4e', -.1); E(253, my - 13, 9.5, 9.5, '#c07c4e'); E(253, my - 13, 5.5, 5.5, '#f0b99a'); E(260, my - 4, 11, 9, '#c07c4e'); E(263, my - 6, 2, 3, '#111'); E(271, my - 2, 2.4, 2, DEEP);
}
function book(g, w, h) {
  const s = SRC[src], sh = 74, i = Math.floor(pos), u = pos - i, pad = 14, pr = Math.min(h - sh - 74, (w - 84) / s.ar), ph2 = pr + pad * 2, pw = pr * s.ar + pad * 2, x = (w - pw) / 2, y = 26 + (h - sh - 74 - pr) / 2;
  const iw = pr * s.ar, ih = pr, ix = pad, iy = pad; g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 34; g.shadowOffsetY = 16; g.fillStyle = '#0b1a1f'; g.fillRect(x, y, pw + 10, ph2 + 12); g.restore();
  for (let k = 7; k > 0; k--) { g.fillStyle = k % 2 ? '#d9cdb8' : '#f1e8d8'; g.fillRect(x + k * 1.6, y + k * 1.8, pw, ph2); }
  const page = j => { g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, pw, ph2); shot(g, src, j, ix, iy, iw, ih); };
  g.save(); g.translate(x, y); const turn = fps < 9 && play && u > .55; page(turn ? i + 1 : i);
  if (turn) { const c = Math.cos((u - .55) / .45 * Math.PI / 2); g.save(); g.transform(c, -.05 * (1 - c), 0, 1, 0, 0); page(i); g.fillStyle = `rgba(60,40,20,${.35 * (1 - c)})`; g.fillRect(0, 0, pw, ph2); g.restore(); }
  g.restore(); const sp = g.createLinearGradient(x - 11, 0, x + 3, 0); sp.addColorStop(0, '#1b4650'); sp.addColorStop(.45, '#4c8b98'); sp.addColorStop(1, '#17383f'); g.fillStyle = sp; g.fillRect(x - 11, y - 3, 14, ph2 + 18);
  const n = s.n, cw = Math.min((w - 24) / n, (sh - 14) * s.ar), ch = cw / s.ar, sx = (w - cw * n) / 2, sy = h - 12 - ch, cur = mod(i, n);
  for (let k = 0; k < n; k++) { g.globalAlpha = k === cur ? 1 : .55; shot(g, src, k, sx + k * cw + 1, sy, cw - 2, ch); g.globalAlpha = 1; } g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(sx + cur * cw + 1, sy, cw - 2, ch);
}
/* ---------- 6: the two old toys. The spinning state is drawn as the eye sees it, so nothing on the page flickers ---------- */
function disc(g, w, h) {
  const r = h / 2 - 8, x = w / 2, y = h / 2, v = Math.round(255 * (duty <= .0031308 ? 12.92 * duty : 1.055 * duty ** (1 / 2.4) - .055));
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#000'; g.fill(); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + duty * 2 * Math.PI); g.fillStyle = '#fff'; g.fill();
  g.globalAlpha = spin; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = `rgb(${v},${v},${v})`; g.fill(); g.globalAlpha = 1; g.strokeStyle = '#6d8a92'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 1, 0, 7); g.stroke(); dot(g, x, y, '#b9cdd2', 6);
}
function toy(g, w, h) {
  const r = Math.min(h / 2 - 14, w / 4 - 26), c = h / 2, one = (x, bird, cage) => {
    g.strokeStyle = '#b08a5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - r - 26, c); g.lineTo(x + r + 26, c); g.stroke(); g.beginPath(); g.arc(x, c, r, 0, 7); const pg = g.createRadialGradient(x - r * .4, c - r * .5, r * .1, x, c, r); pg.addColorStop(0, '#fffaf0'); pg.addColorStop(1, '#e6d6b8'); g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 7; g.fillStyle = pg; g.fill(); g.restore(); g.strokeStyle = '#b08a5a'; g.stroke();
    if (bird) { g.globalAlpha = bird; g.fillStyle = '#2f7f9c'; g.beginPath(); g.ellipse(x, c + 14, 24, 15, -.25, 0, 7); g.fill(); g.beginPath(); g.arc(x + 20, c - 2, 11, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 20, c + 16); g.lineTo(x - 44, c + 30); g.lineTo(x - 38, c + 14); g.fill(); g.fillStyle = '#ffb52e'; g.beginPath(); g.moveTo(x + 30, c - 6); g.lineTo(x + 41, c - 1); g.lineTo(x + 29, c + 3); g.fill(); g.fillStyle = '#1d5a72'; g.beginPath(); g.ellipse(x - 5, c + 14, 14, 7, -.5, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x + 23, c - 4, 2, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (cage) { g.globalAlpha = cage; g.strokeStyle = DEEP; g.lineWidth = 2.5; const cw = r * .64, t = c - r * .3, b = c + r * .6; for (let k = -3; k <= 3; k++) { const X = x + k / 3 * cw; g.beginPath(); g.moveTo(X, b); g.lineTo(X, t); g.quadraticCurveTo(X, t - r * .42, x, t - r * .46); g.stroke(); } g.strokeRect(x - cw, b, cw * 2, 6); g.beginPath(); g.moveTo(x - cw, t); g.lineTo(x + cw, t); g.stroke(); g.beginPath(); g.arc(x, t - r * .46 - 6, 6, 0, 7); g.stroke(); g.globalAlpha = 1; } };
  const d = Math.min(w / 4, r + 44) * (1 - tw); if (tw > .98) one(w / 2, .62, .62); else { one(w / 2 - d, 1, tw * .6); one(w / 2 + d, tw * .6, 1); }
}
/* ---------- 7: three voices ---------- */
function three(g, w, h) {
  const x0 = 16, W = w - 32, rh = (h - 26) / 3; Object.values(WHO).forEach((v, i) => { const y = (i + 1) * rh - 8, n = v.f * WIN, H = rh - 46; let c = 0;
    for (let k = 0; k < n; k++) { const t = k + .12; if (t < n) { c++; flash(g, x0 + t / n * W, y - H - 8, y + 5); } } wave(g, x0, W, y, H, n, v.c); for (let k = 0; k < c; k++) dot(g, x0 + (k + .12) / n * W, y - gap(.12) * H, '#fff', 4);
    text(g, `${v.n}, ${v.f} Hz`, x0, y - H - 22, { w: 600, s: 15 }); text(g, `${c} flashes`, x0 + W, y - H - 22, { a: 'right', c: '#fff' }); });
  text(g, '50 milliseconds', x0 + W, h - 12, { a: 'right', c: '#b9cdd2', s: 13 });
}

/* ---------- words ---------- */
const set = (id, h) => { const e = $(id); if (e.innerHTML !== h) e.innerHTML = h; };
const marks = () => { const q = (k, v) => root.querySelectorAll(`[data-st-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-st-' + k) === String(v)));
  q('light', light); q('who', who); q('pre', diff === 0 ? 'still' : diff < 0 ? 'back' : 'slow'); q('irr', irr); q('cam', cam); q('hear', hear); q('one', hear === 'voice' && !glide && f0 === WHO[who].f ? who : ''); q('src', src); q('fps', fps); q('mic', Object.keys(MIC).find(k => MIC[k][0] === mic[0] && MIC[k][1] === mic[1]));
  q('pitch', glide ? 'glide' : ['low', 'f', 'high'].find(k => WHO[who][k] === f0)); };
function bar(id, max, cuts, at, label) { const X = v => 100 * Math.log(v) / Math.log(max), e = $(id); let a = 0; const w = cuts.map(c => { const b = X(c[0]), s = `<i class="${c[2]}" style="left:${a}%;width:${b - a}%"></i><span style="left:${a}%;width:${b - a}%">${c[1]}</span>`; a = b; return s; }).join(''); const p = X(clamp(at, 1, max)); e.innerHTML = w + `<b style="left:${p}%;transform:translateX(${p < 15 ? -8 : p > 80 ? -92 : -50}%)">${label}</b>`; e.querySelector('b').style.setProperty('--p', p); }
function words() {
  const L = lost() > .5 && light === 'strobe', d = Math.abs(diff), r = rate();
  set('st-f0o', `${Math.round(f0)} Hz`); set('st-n1', `${Math.round(f0)} <small>per second</small>`); set('st-n2', light === 'steady' ? 'None' : L ? 'Irregular' : `${(+r.toFixed(1))} <small>per second</small>`);
  set('st-n3', light === 'steady' || L ? 'None' : `${+d.toFixed(1)} Hz`); set('st-do', `${+d.toFixed(1)} Hz`); set('st-dt', diff < 0 ? 'Flash faster than the voice by' : 'Flash slower than the voice by'); set('st-n4', light === 'steady' || L ? 'Not visible' : d ? `${(1 / d).toFixed(1)} s` : 'Stands still');
  const q = signal();
  set('st-hud', light === 'steady' ? 'Steady light: the picture is a blur. The edges are everywhere they have been in the last moments.' : irr ? 'The voice has no steady rhythm to follow, so the picture jumps.' : L ? 'The microphone cannot find the pitch, so the picture jumps.' : q < .62 ? 'Weak signal. The picture is shaky.' : !d ? 'Still picture: the flash meets the same moment in every cycle. The folds are still vibrating.' : diff > 0 ? 'Slow motion: the flash comes a little later in each cycle.' : 'Backwards: the flash comes a little earlier in each cycle.');
  set('st-say', light === 'steady' ? 'A vibrating fold under steady light gives a blur, not a still picture. Only a flash can freeze it.' : L ? 'Slow motion needs a regular voice and a clear pitch signal. An irregular voice cannot be judged reliably with a stroboscope.' : cam && every() > 1 ? `The light now skips cycles and flashes once in every ${every()}. The slow motion looks the same, because only the difference in rhythm matters.` : `${Math.round(f0)} cycles happen each second. ${d ? `You see ${+d.toFixed(1)} of them, built from about ${Math.round(r)} flashes.` : 'You see one frozen moment.'}`);
  $('st-dl').hidden = light === 'steady' || diff === 0; $('st-pl').hidden = light === 'steady' || diff !== 0;
  if (document.activeElement !== $('st-f0')) $('st-f0').value = f0; $('st-diff').value = diff; $('st-diff').setAttribute('aria-valuetext', `${diff} Hz`);
  const key = [Math.round(r), light, L].join(); if (key !== words.k) { words.k = key; bar('st-sc2', 600, [[50, 'Flicker is visible', ''], [600, 'Looks steady', 'st-ok']], light === 'steady' || L ? f0 : r, `${Math.round(light === 'steady' || L ? f0 : r)} flashes per second`); }
  const done = (k, c) => { if (c) root.querySelector(`[data-t=${k}]`).classList.add('ok'); }; done('still', light === 'strobe' && !d && !L); done('lost', light === 'strobe' && !irr && L); done('high', light === 'strobe' && !L && f0 > 250);
}
function bookWords() {
  bar('st-sc1', 30, [[5, 'Separate pictures', ''], [17, 'Movement, but jerky', 'st-mid'], [30, 'Smooth', 'st-ok']], fps, `${fps} per second`); $('st-fps').value = fps; marks();
  set('st-fsay', fps < 5 ? `Each picture stays for ${Math.round(1000 / fps)} milliseconds. You see one, then the next.` : fps < 17 ? 'The brain begins to join the pictures. Classic cartoons often used 12 drawings a second, each shown twice on 24-picture film.' : 'The pictures now join into one movement. Slow motion in stroboscopy needs the same: enough samples each second, each a little different from the last.');
}

/* ---------- clock ---------- */
function setF(v) { f0 = v; } 
function speaker(k) { who = k; setF(WHO[k].f); glide = 0; if (hear) { const h = hear; hear = ''; sound(h); } }
function frame(now) {
  raf = 0; if (!live) return; raf = requestAnimationFrame(frame); tick(Math.min(.05, (now - prev) / 1000 || .016)); prev = now;
}
function tick(dt) {
  tt += dt; const s0 = thumbs.length; if (!s0) snap();
  if (glide) { glide += dt; const w = WHO[who], u = clamp((glide - .01) / 4), g = w.low * (w.high / w.low) ** u; setF(g); if (u >= 1) { glide = 0; setF(w.high); marks(); } }
  if (light === 'strobe') ph = diff === 0 ? +$('st-ph').value : mod(ph + diff * dt, 1);
  if (tt - rndAt > .09) { rndAt = tt; rnd = Math.random() - .5; if (irr) tuneSound(); } if (!irr) tuneSound();
  if (play) pos = (pos + dt * fps) % (SRC[src].n * 1000);
  const e = 1 - Math.exp(-dt * 5); spin = still ? spinTo : spin + (spinTo - spin) * e; tw = still ? twTo : tw + (twTo - tw) * e;
  const vis = c => { const r = c.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
  if (vis($('st-eye'))) eye();
  for (const b of boards) if (b.w && vis(b.c)) { b.g.setTransform(b.r, 0, 0, b.r, 0, 0); b.g.clearRect(0, 0, b.w, b.h); b.d(b.g, b.w, b.h); }
  words();
}

function page(k) { root.querySelectorAll('[data-st-pg]').forEach(b => b.setAttribute('aria-pressed', b.dataset.stPg === k)); root.querySelectorAll('[data-pg]').forEach(e => { e.hidden = e.dataset.pg !== k; }); if (hear) sound(hear); }

function build(el) {
  root = el; root.innerHTML = HTML; ready = true;
  rec = S.record({ ps: 8, q: 1, gap: .05, asym: 1 }); const a = Array.from({ length: 64 }, (_, i) => { const v = rec.at(0, i / 64); return Math.max(0, Math.min(v[0] + v[1], v[2] + v[3])); }), m = Math.max(...a); G = a.map(v => v / m);
  try { gl = S.make($('st-eye'), B, {}); } catch (e) { gl = null; } if (!gl) $('st-eye').parentNode.innerHTML = '<p style="padding:40% 20px 0;text-align:center">This browser cannot draw the camera view.</p><canvas id="st-eye" hidden></canvas>';
  const ro = new ResizeObserver(es => es.forEach(e => { const b = boards.find(b => b.c === e.target); b.r = Math.min(2, devicePixelRatio || 1); b.w = b.c.clientWidth; b.h = b.c.clientHeight; b.c.width = b.w * b.r; b.c.height = b.h * b.r; }));
  for (const [id, d] of [['st-neck', neck], ['st-trace', trace], ['st-steps', steps], ['st-book', book], ['st-disc', disc], ['st-toy', toy], ['st-three', three]]) { const c = $(id); boards.push({ c, g: c.getContext('2d'), d, w: 0, h: 0, r: 1 }); ro.observe(c); }
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.id === 'st-mic') return; if (b.dataset.stPg) return page(b.dataset.stPg); if (b.dataset.stPh) { b.closest('section').dataset.only = b.dataset.stPh; root.querySelectorAll('[data-st-ph]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; } const at = n => b.getAttribute('data-st-' + n), v = n => b.hasAttribute('data-st-' + n);
    if (v('light')) light = at('light'); else if (v('who')) speaker(at('who')); else if (v('hear')) sound(at('hear'));
    else if (v('one')) { const k = at('one'), on = hear === 'voice' && who === k && f0 === WHO[k].f; if (hear) sound(hear); if (!on) { speaker(k); sound('voice'); } }
    else if (v('pre')) { const p = at('pre'); if (p === 'still') $('st-ph').value = ph; diff = p === 'still' ? 0 : p === 'back' ? -1 : 1; light = 'strobe'; }
    else if (v('mic')) mic = MIC[at('mic')].slice(0, 2); else if (v('irr')) irr = +at('irr'); else if (v('cam')) cam = +at('cam');
    else if (v('pitch')) { const p = at('pitch'); glide = 0; if (p === 'glide') glide = .001; else setF(WHO[who][p]); }
    else if (v('src')) { src = at('src'); pos = 0; } else if (v('fps')) { fps = +at('fps'); play = true; bookWords(); }
    else if (b.id === 'st-play') play = !play; else if (b.id === 'st-spin') { spinTo = +!spinTo; b.textContent = spinTo ? 'Stop the disc' : 'Spin the disc'; } else if (b.id === 'st-twirl') { twTo = +!twTo; b.textContent = twTo ? 'Stop the card' : 'Twirl the card'; }
    $('st-play').textContent = play ? 'Pause' : 'Play'; marks();
  });
  root.addEventListener('input', e => { const v = +e.target.value, i = e.target.id; if (i === 'st-f0') { glide = 0; setF(v); } else if (i === 'st-diff') { diff = v; if (!diff) $('st-ph').value = ph; } else if (i === 'st-fps') { fps = v; bookWords(); } else if (i === 'st-duty') { duty = v / 100; set('st-dutyo', `${v}%`); } marks(); });
  const n = $('st-neck'), move = e => { const r = n.getBoundingClientRect(); mic = [clamp((e.clientX - r.left - fit.x) / fit.s, -20, 320), clamp((e.clientY - r.top - fit.y) / fit.s, 20, 350)]; marks(); };
  // only the ring drags, so a finger anywhere else on the picture scrolls the page. A tap or click moves the microphone there
  const k = $('st-mic'); let grab = [0, 0];
  k.addEventListener('pointerdown', e => { drag = true; const r = k.getBoundingClientRect(); grab = [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; k.setPointerCapture(e.pointerId); });
  k.addEventListener('pointermove', e => { if (drag) move({ clientX: e.clientX - grab[0], clientY: e.clientY - grab[1] }); }); for (const t of ['pointerup', 'pointercancel']) k.addEventListener(t, () => { drag = false; });
  k.addEventListener('keydown', e => { const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (!d) return; e.preventDefault(); mic = [clamp(mic[0] + d[0], -20, 320), clamp(mic[1] + d[1], 20, 350)]; marks(); });
  n.addEventListener('click', move);
  $('st-play').textContent = play ? 'Pause' : 'Play'; set('st-dutyo', '50%'); bookWords(); bar('st-sc3', 30, [[5, 'Separate pictures', ''], [17, 'Jerky', 'st-mid'], [30, 'Smooth', 'st-ok']], 17, 'about 17 pictures per second');
}
return {
  enter(el) { if (!ready) build(el); live = true; prev = performance.now(); if (!raf) raf = requestAnimationFrame(frame); },
  leave() { live = false; if (raf) cancelAnimationFrame(raf); raf = 0; if (hear) sound(hear); },
  peek: () => ({ who, f0, light, diff, ph, rate: rate(), signal: signal(), lost: lost(), hear, thumbs: thumbs.length }), tick
};
})();
