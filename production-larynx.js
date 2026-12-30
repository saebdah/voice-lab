/* Voice production lab: the larynx in 3D. Mounted by production.js.
   Cartilages: HuBMAP reference organ, made from the Visible Human Male (CC BY 4.0), in larynx/cartilages.json.
   Muscles, folds, lining and nerves are modelled here and attached to those cartilages, so they follow when the cartilages move.
   Units: mm. x: patient's left, y: up, z: front. Origin at the level of the folds, above the cricoarytenoid joints. */
window.LarynxLab = (() => {
const V = '1', $ = i => document.getElementById(i), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const NU = 30, NW = 2 * NU; // points around the lining
const REST = { ct: 0, ta: 0, lca: 0, ia: 0, pca: 0, ps: 0 };
const ACT = {
 breathe: ['Breathe in', { ct: .1, ta: 0, lca: 0, ia: 0, pca: .95, ps: 0 }, 'The posterior cricoarytenoids pull the back corner of each arytenoid backward, so the front tip swings outward. The airway opens wide and there is no voice.'],
 say: ['Say “ah”', { ct: .25, ta: .35, lca: .72, ia: .78, pca: 0, ps: 8 }, 'The lateral cricoarytenoids and interarytenoids close the folds, the thyroarytenoids firm them, and the breath sets them vibrating.'],
 glide: ['Glide up', { ct: .95, ta: .3, lca: .74, ia: .8, pca: 0, ps: 12 }, 'The cricothyroids tilt the cricoid. The folds are pulled long and tight, and the pitch climbs.'],
 low: ['Low and firm', { ct: 0, ta: .8, lca: .76, ia: .8, pca: 0, ps: 9 }, 'The thyroarytenoids shorten and thicken the folds while the cricothyroids rest. The pitch falls.'],
 whisper: ['Whisper', { ct: .15, ta: .05, lca: .8, ia: 0, pca: 0, ps: 8 }, 'The front part of the folds comes together, but the interarytenoids stay quiet. Air rushes through a gap at the back and makes noise without a voice.'],
 press: ['Squeeze', { ct: .3, ta: .95, lca: 1, ia: 1, pca: 0, ps: 14 }, 'Every closing muscle works hard at once. The folds stay shut for longer in each cycle, which is heard as a tight, pressed voice.']
};
const MUS = {
 pca: ['Posterior cricoarytenoid', 'PCA', 'Opens the folds', 'Recurrent laryngeal nerve', 'The only muscle that opens the folds. It runs from the back of the cricoid to the muscular process of the arytenoid.'],
 lca: ['Lateral cricoarytenoid', 'LCA', 'Brings the tips together', 'Recurrent laryngeal nerve', 'It turns each arytenoid inward so that the vocal processes meet.'],
 ia: ['Interarytenoids', 'IA', 'Close the back', 'Recurrent laryngeal nerve', 'They slide the two arytenoids toward each other and close the back of the glottis.'],
 ta: ['Thyroarytenoid', 'TA', 'Shortens and thickens', 'Recurrent laryngeal nerve', 'The muscle inside the fold. It shortens the fold, thickens it and presses its middle part closed.'],
 ct: ['Cricothyroid', 'CT', 'Stretches, raises pitch', 'External branch of the superior laryngeal nerve', 'It closes the space between the cricoid and thyroid at the front. The folds are pulled longer and tighter.']
};
const INFO = {
 thy: ['Thyroid cartilage', 'The shield you feel at the front of the neck. The folds are fixed to its inner surface.'], cri: ['Cricoid cartilage', 'A complete ring shaped like a signet ring, low in front and tall at the back. The arytenoids sit on it.'],
 epi: ['Epiglottis', 'An elastic leaf that folds over the airway in swallowing. Here it is held a little forward, as in an examination.'], ary: ['Arytenoid cartilage', 'Every opening and closing movement of the folds is a movement of this small cartilage.'],
 cor: ['Corniculate cartilage', 'The small tip on top of each arytenoid. You see it as a bump through the scope.'], tra: ['Trachea', 'Rings of cartilage, open at the back.'], fold: ['Vocal folds', 'Pale and thin at the edge. They run from the thyroid cartilage in front to the vocal processes at the back.'],
 rln: ['Recurrent laryngeal nerve', 'It climbs beside the trachea and enters behind the cricothyroid joint. It moves every laryngeal muscle except the cricothyroid. The left one is longer, because it loops under the aorta in the chest.'],
 sln: ['Superior laryngeal nerve, external branch', 'It runs down the outside of the larynx to a single muscle, the cricothyroid.'], vag: ['Vagus nerve', 'Both laryngeal nerves branch from it.']
};
/* rln, sln: which sides have lost their nerve. L: patient's left */
const LES = {
 none: { n: 'No injury', rln: '', sln: '' },
 rlnL: { n: 'Left recurrent nerve', rln: 'L', sln: '', at: 'The left fold stays about 2 to 3 mm from the midline.', say: 'The left arytenoid receives no signal. Breathe in, then say “ah”: only the right side moves. The left fold lies slightly off the midline and air leaks past it.',
  ex: [['Sniff, then /i/', 'Flexible scope in place. Alternate a quick sniff with a held /i/, several times.', 'The right arytenoid swings out and in. The left one stays still, with its fold slightly off the midline.', 'Which side moves, how large the gap is, and whether both folds are at the same level.'], ['Held vowel', 'Time the longest /ɑ/ and listen.', 'A short, breathy, weak voice.', 'How much air is lost. Compare /s/ and /z/.'], ['Swallow', 'Ask about coughing with thin liquids, then watch a swallow.', 'Coughing or a wet voice after water.', 'Risk of aspiration. Refer for a swallowing study if needed.']],
  pic: [['paralysis', 'A real left fold paralysis. The left fold, on the right of the picture, is bowed and off the midline.'], ['voicing', 'For comparison: healthy folds closed during voice.']] },
 rln2: { n: 'Both recurrent nerves', rln: 'LR', sln: '', at: 'Both folds rest close to the midline.', say: 'Neither side can open. The voice can sound nearly normal, because the folds lie close together. Now breathe in: the airway stays narrow. This is the dangerous one.', warn: true,
  ex: [['Listen to the breath first', 'Listen at rest and after a few steps, before you pass a scope.', 'Noisy breathing in (stridor) and shortness of breath.', 'Whether the airway is safe. Stridor at rest is an emergency.'], ['Sniff', 'With the medical team ready, ask for a quick sniff.', 'The folds do not open.', 'The width of the glottis when the patient breathes in.'], ['Voice', 'Record a held vowel and a pitch glide.', 'A fairly clear voice with limited loudness and pitch change.', 'A good voice does not mean a safe airway.']], pic: [] },
 slnL: { n: 'Left superior nerve, external branch', rln: '', sln: 'L', at: 'Both arytenoids still move.', say: 'Everything opens and closes as usual, so this is easy to miss. Now glide up: the left cricothyroid is silent, the cricoid tilts less, and the high notes are gone.',
  ex: [['Pitch glide', 'Ask for a smooth glide from the lowest to the highest note.', 'Folds that move normally but lengthen less. The glide stops early or breaks.', 'The top of the pitch range. Compare it with older recordings if there are any.'], ['Laryngoscopy', 'Look at rest, on a sniff and on a high /i/.', 'Signs are subtle. In a study that numbed this nerve in ten men, the base of the epiglottis shifted in six and the glottis rotated in five.', 'Do not rule it out because the picture looks normal.'], ['Electromyography', 'Done by a laryngologist or neurologist with a needle in the cricothyroid.', 'Weak or absent activity on a high note.', 'It can confirm the diagnosis.']], pic: [] },
 vagL: { n: 'Left vagus, high in the neck', rln: 'L', sln: 'L', at: 'The left fold is still, and slack as well.', say: 'Both branches are lost on one side. The left fold does not move and cannot be stretched, so the voice is breathy and also flat in pitch. High injuries can weaken the palate too.',
  ex: [['Look at the palate', 'Ask for a repeated “ah” with the mouth open.', 'The palate pulls toward the healthy right side.', 'A weak palate points to an injury high on the vagus.'], ['Sniff, then /i/', 'Flexible scope. Alternate the two tasks.', 'A still left fold and a gap.', 'The size of the gap. The position of the fold alone does not tell you where the nerve is injured.'], ['Resonance and swallow', 'Listen to a sentence without nasal sounds, then watch a swallow.', 'Hypernasal speech, food residue or coughing.', 'Swallowing safety. Several functions fail together.']], pic: [] }
};
const PUZ = [['none', 'No injury'], ['rlnL', 'Left recurrent'], ['rlnR', 'Right recurrent'], ['rln2', 'Both recurrent'], ['slnL', 'One superior, external']];
LES.rlnR = { n: 'Right recurrent nerve', rln: 'R', sln: '' };
const VIEW = {
 front: ['Front', { az: 24, el: 8, d: 235, t: [0, 2, 4] }], side: ['Side', { az: 82, el: 6, d: 235, t: [0, 2, 4] }], back: ['Back', { az: 192, el: 16, d: 215, t: [0, 2, 0] }],
 above: ['From above', { az: 180, el: 63, d: 170, t: [0, 3, 8] }], cut: ['Cut in half', { az: 80, el: 10, d: 170, t: [0, 2, 6], cut: 1 }]
};
/* the tour: camera, layers and muscles for each stop */
const TOUR = [
 { h: 'A real larynx', p: 'These cartilages come from a scan of a real man’s body. Turn them at any time with your finger or mouse.', cam: { az: 28, el: 10, d: 250, t: [0, 2, 4] }, end: { az: 60 }, k: { solid: 1, mus: 0, ner: 0 }, m: REST, s: 7 },
 { h: 'The working parts are hidden', p: 'The shield fades. Behind it are the vocal folds and five pairs of small muscles.', cam: { az: 62, el: 14, d: 175, t: [0, -1, 6] }, end: { az: 96 }, k: { solid: 0, mus: 1, ner: 0 }, m: REST, s: 7 },
 { h: 'A signal arrives', p: 'Before each breath, a signal climbs the recurrent nerve to the only muscle that opens the folds, the PCA.', cam: { az: 200, el: 14, d: 165, t: [0, -8, 0] }, end: { az: 184 }, k: { solid: 0, mus: 1, ner: 1 }, m: ACT.breathe[1], s: 8 },
 { h: 'Open for air', p: 'Seen from above, the tips of the arytenoids swing apart and air enters the lungs.', cam: { az: 180, el: 66, d: 120, t: [0, 0, 9] }, end: { d: 108 }, k: { solid: 0, mus: 1, ner: 0 }, m: ACT.breathe[1], s: 6 },
 { h: 'Closing', p: 'A fraction of a second before the voice, the LCA and interarytenoids bring the folds to the middle.', cam: { az: 184, el: 58, d: 112, t: [0, 0, 8] }, end: { az: 176 }, k: { solid: 0, mus: 1, ner: 1 }, m: { ...ACT.say[1], ps: 0 }, s: 7 },
 { h: 'Air does the rest', p: 'Pressure from the lungs pushes the folds apart from below. They spring back and close again. Here it is slowed down hundreds of times.', cam: { az: 78, el: 8, d: 105, t: [0, -2, 11] }, end: { az: 98, d: 92 }, k: { solid: 0, mus: 0, ner: 0, cut: 1, slow: 1 }, m: ACT.say[1], s: 10, snd: 1 },
 { h: 'What the examiner sees', p: 'The same movement through the scope. The lower edge opens first and a wave runs over the top of each fold.', scope: 1, cam: { az: 180, el: 62, d: 110, t: [0, 0, 9] }, k: { solid: 0, mus: 0, ner: 0 }, m: ACT.say[1], s: 9, snd: 1 },
 { h: 'Raising the pitch', p: 'The cricothyroid closes the gap at the front. The back of the cricoid tips away and the folds are stretched. Listen.', cam: { az: 74, el: 4, d: 170, t: [0, -4, 5] }, end: { az: 66 }, k: { solid: 0, mus: 1, ner: 0 }, m: ACT.glide[1], s: 9, snd: 1 },
 { h: 'If the nerve is cut', p: 'Without its left recurrent nerve the left fold cannot move. The right one arrives, but nothing meets it. The voice turns weak and breathy.', cam: { az: 196, el: 48, d: 135, t: [0, -2, 4] }, end: { az: 176 }, k: { solid: 0, mus: 1, ner: 1 }, les: 'rlnL', m: ACT.say[1], s: 10, snd: 1 },
 { h: 'Your turn', p: 'Move the muscles yourself, cut a nerve, or find a hidden injury through the scope.', cam: { az: 24, el: 10, d: 235, t: [0, 2, 4] }, end: { az: 34 }, k: { solid: 0, mus: 1, ner: 1 }, m: { ...ACT.say[1], ps: 0 }, s: 6 }
];

const HTML = `<section class="pl-sec first" aria-labelledby="lx-h"><h2 id="lx-h">The larynx in 3D</h2>
 <p>Real cartilages from a scan. You move the muscles, the cartilages follow, and you hear the voice they make.</p>
 <div class="pl-stage lx-stage">
  <div class="pl-bar im-top"><button id="lx-tour" class="lx-go">Play the tour</button><span class="pl-seg" role="group" aria-label="View">${Object.keys(VIEW).map(k => `<button data-lxv="${k}" aria-pressed="${k === 'front'}">${VIEW[k][0]}</button>`).join('')}</span><span class="sp"></span>
   <span class="lx-tog" role="group" aria-label="Show"><button data-lxk="solid" aria-pressed="false">Solid cartilage</button><button data-lxk="mus" aria-pressed="true">Muscles</button><button data-lxk="ner" aria-pressed="true">Nerves</button><button data-lxk="lab" aria-pressed="true">Names</button></span></div>
  <div class="lx-view" id="lx-view"><canvas id="lx-gl" tabindex="0" role="img" aria-label="Three-dimensional larynx. Drag or use the arrow keys to turn it."></canvas><svg id="lx-lines" aria-hidden="true"></svg><div id="lx-labs" aria-hidden="true"></div>
   <button id="lx-eye" aria-label="View through the scope. Press to enlarge or shrink."><canvas id="lx-sc" width="520" height="520"></canvas><span>Through the scope</span></button><i class="lx-o l">Right</i><i class="lx-o r">Left</i>
   <div id="lx-card" hidden><button id="lx-x" aria-label="Close">×</button><b></b><span></span></div>
   <div id="lx-cap" hidden aria-live="polite"><b></b><p></p><div><button data-lxt="-1">Back</button><button data-lxt="0">Pause</button><button data-lxt="1">Next</button><button data-lxt="x">End</button></div><i></i></div>
   <p id="lx-wait">Loading the larynx…</p></div>
  <div class="pl-bar"><button class="pl-hear" id="lx-hear" data-hear="larynx" aria-pressed="false">Sound on</button><span class="lx-acts" role="group" aria-label="Tasks">${Object.keys(ACT).map(k => `<button data-lxa="${k}" aria-pressed="false">${ACT[k][0]}</button>`).join('')}</span></div>
 </div>
 <div class="lx-tabs" role="group" aria-label="What to do"><button data-lxm="move" aria-pressed="true">Move the muscles</button><button data-lxm="cut" aria-pressed="false">Cut a nerve</button><button data-lxm="find" aria-pressed="false">Find the injury</button></div>

 <div data-lxp="move" class="pl-ctl lx-ctl"><div>${Object.keys(MUS).map(k => `<div class="pl-k lx-m"><label for="lx-${k}"><span>${MUS[k][0]}<em>${MUS[k][2]}</em></span><output id="lx-${k}-o"></output></label><input type="range" id="lx-${k}" min="0" max="1" step=".01" value="0"></div>`).join('')}
   <div class="pl-k k-power lx-m"><label for="lx-ps"><span>Lung pressure<em>Drives the vibration</em></span><output id="lx-ps-o"></output></label><input type="range" id="lx-ps" min="0" max="18" step=".25" value="0"></div></div>
  <div><h3>What happens</h3><p class="pl-say" id="lx-say" aria-live="polite"></p><dl class="pl-num"><div><dt>Pitch</dt><dd id="lx-f0"></dd></div><div><dt>Fold length, compared with rest</dt><dd id="lx-len"></dd></div><div><dt>Distance between the two fold tips</dt><dd id="lx-gap"></dd></div><div><dt>Closed part of the cycle</dt><dd id="lx-cq"></dd></div></dl><p class="small mut">Model values. They show the direction of change and are not patient norms.</p></div></div>

 <div data-lxp="cut" hidden><div class="pl-chips lx-les" role="group" aria-label="Injury">${['none', 'rlnL', 'rln2', 'slnL', 'vagL'].map(k => `<button data-lxl="${k}" aria-pressed="${k === 'none'}">${LES[k].n}</button>`).join('')}</div><p class="pl-say" id="lx-lsay" aria-live="polite" style="min-height:0"></p><div id="lx-lex"></div></div>

 <div data-lxp="find" hidden><div class="lx-find"><div><h3 id="lx-qh">Patient 1</h3><p id="lx-qp">One nerve may be injured. You only have the scope and your ears. Use at least “Breathe in”, “Say ah” and “Glide up” above, then decide.</p><ul class="lx-did"><li data-did="breathe">Breathe in: do both sides open?</li><li data-did="say">Say “ah”: do they meet, and is the voice clear?</li><li data-did="glide">Glide up: does the pitch climb?</li></ul></div>
   <div><h3>Which nerve is injured?</h3><div class="pl-chips" role="group" aria-label="Your answer">${PUZ.map(([k, n]) => `<button data-lxq="${k}">${n}</button>`).join('')}</div><div id="lx-qr" aria-live="polite"></div></div></div></div>
 <details class="pl-more" style="margin-top:44px"><summary>What is real and what is modelled</summary><ul>
  <li><b>From a scan:</b> the thyroid, cricoid, arytenoid, corniculate and epiglottic cartilages and the tracheal rings. They are the HuBMAP <a href="https://doi.org/10.48539/HBM563.KGWS.679" target="_blank" rel="noopener">larynx</a> and <a href="https://doi.org/10.48539/HBM969.WCCJ.636" target="_blank" rel="noopener">trachea</a> reference organs (Browne &amp; Schlehlein, 2023, CC BY 4.0), made from the Visible Human Male of the US National Library of Medicine. Changes: smoothed and reduced, vocal processes shortened, epiglottis tilted forward, colours added.</li>
  <li><b>Modelled:</b> the muscles, folds, lining and nerves. They are attached to the scanned cartilages at their usual places. Their exact shape, the size of each movement and all numbers are estimates. The movement of the fold edges is enlarged.</li>
  <li><b>Vibration and sound:</b> the same two-mass model as in Source, with the voice of the man. The muscles set its tension, closure and symmetry through simple rules made for teaching.</li></ul>
  <p class="small mut">Zhang, Z. (2016). Mechanics of human voice production and control. <i>J Acoust Soc Am, 140</i>, 2614–2635. <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5412481/" target="_blank" rel="noopener">Muscle actions and joints</a> · <a href="https://www.msdmanuals.com/professional/ear-nose-and-throat-disorders/laryngeal-disorders/vocal-fold-paralysis" target="_blank" rel="noopener">MSD Manual, Vocal fold paralysis</a> (fold position, voice and airway) · Roy, N., et al. (2009). <a href="https://scholarsarchive.byu.edu/facpub/7263" target="_blank" rel="noopener">An in vivo model of external superior laryngeal nerve paralysis: Laryngoscopic findings</a>. <i>Laryngoscope</i>.</p></details>
</section>`;

let T, root, L, ready = false, live = false, onscreen = true, raf = 0, R, S, cam, eyeCam, lights = {}, parts = {}, mats = {}, lining, throat, muscles = [], nerves = [], air, plane, prev = 0;
let mode = 'move', lesion = 'none', act = '', big = false, view = 'front', tour = null, sel = null, glideT = 0, quiz = null, qn = 0, silent = false;
const K = { solid: 0, mus: 1, ner: 1, lab: 1, cut: 0 }, A = { ghost: 0, mus: 1, ner: 1 };      // layers wanted and shown
const m = { ...REST }, now = { ...REST };                                                      // muscles wanted and reached
const C = { az: 24, el: 8, d: 235, t: [0, 2, 4] }, G = { az: 24, el: 8, d: 235, t: [0, 2, 4] }; // camera now and goal
let FF = null, P = { ps: 0, q: 1, gap: .3, asym: 1 }, info = { vib: false, f0: 0, closed: 0 }, key = '', keyAt = 0, len0 = 1, len = 1, clock = 0, wave = [];

/* ---------- how much of each command reaches each side ---------- */
const cutR = s => LES[lesion].rln.includes(s), cutS = s => LES[lesion].sln.includes(s);
function reach(k, s) { if (k === 'ct') return cutS(s) ? 0 : now.ct; if (k === 'ia') return now.ia * (1 - .5 * (cutR('L') + cutR('R'))); return cutR(s) ? 0 : now[k]; }

/* ---------- pose: from muscles to joints ---------- */
const JO = { L: [8.2, -2.4, .6], R: [-8.2, -2.2, .6] }, TIP = { L: [3.5, -1.7, 8], R: [-2, -1.5, 8] };
const pose = { cri: null, L: null, R: null, tip: { L: [0, 0, 0], R: [0, 0, 0] }, want: { L: 2.6, R: 2.6 } };
let v0, q0, mA, mB, mC;
function solve() {
  const ct = (reach('ct', 'L') + reach('ct', 'R')) / 2, ta = (reach('ta', 'L') + reach('ta', 'R')) / 2, tilt = -(.19 * ct - .05 * ta);
  pose.cri.makeTranslation(0, -14, 2).multiply(mA.makeRotationX(tilt)).multiply(mB.makeTranslation(0, 14, -2));
  for (const s of ['L', 'R']) {
    const sg = s === 'L' ? 1 : -1, lca = reach('lca', s), pca = reach('pca', s), ia = reach('ia', s), t = reach('ta', s), dead = cutR(s), both = cutR('L') && cutR('R');
    let want = 2.6 + 5.6 * pca * (1 - lca * .8) - 3.1 * lca - .35 * ia - .2 * t; if (dead) want = both ? 1.25 : 2.5; want = Math.max(.16, want); pose.want[s] = want;
    const slide = dead ? .2 : 1.6 * pca - 1.5 * ia, J = JO[s], ax = v0.set(.25, -.9 * sg, .35 * sg).normalize().clone();
    const build = a => pose[s].copy(pose.cri).multiply(mA.makeTranslation(J[0] + sg * slide * .95, J[1] - slide * .28, J[2] + .5 * t)).multiply(mB.makeRotationAxis(ax, a)).multiply(mC.makeTranslation(-J[0], -J[1], -J[2]));
    let lo = -1.25, hi = .75; for (let i = 0; i < 13; i++) { const a = (lo + hi) / 2; build(a); v0.set(...TIP[s]).applyMatrix4(pose[s]); if (v0.x * sg > want) lo = a; else hi = a; }
    build((lo + hi) / 2); v0.set(...TIP[s]).applyMatrix4(pose[s]); pose.tip[s] = [v0.x, v0.y, v0.z];
  }
  const d = s => Math.hypot(pose.tip[s][0], pose.tip[s][1] - AC[1], pose.tip[s][2] - AC[2]); len = (d('L') + d('R')) / 2;
  parts.cri.matrix.copy(pose.cri); parts.aL.matrix.copy(pose.L); parts.cL.matrix.copy(pose.L); parts.aR.matrix.copy(pose.R); parts.cR.matrix.copy(pose.R);
}
const AC = [0, 1.4, 21.6];

/* ---------- from joints to the vibration model ---------- */
function model() {
  const ct = (reach('ct', 'L') + reach('ct', 'R')) / 2, ta = (reach('ta', 'L') + reach('ta', 'R')) / 2, sum = pose.want.L + pose.want.R, back = clamp((.55 - now.ia) / .55) * (now.lca > .3 ? 1 : 0), one = (cutR('L') !== cutR('R')) || (cutS('L') !== cutS('R')), two = cutR('L') && cutR('R');
  const q = clamp(.9 + 1.2 * ct - .42 * ta * (1 - ct * .6), .6, 2.2);
  let gap = .05 + .036 * (sum - .5) - .055 * (ta - .35) - .07 * clamp(now.lca - .8, 0, 1) + .02 * back; if (two) gap = now.lca > .3 ? .075 : .16; else if (cutR('L') !== cutR('R')) gap = now.lca > .3 ? .1 : gap + .06;
  P = { ps: now.ps, q, gap: clamp(gap, -.03, .5), asym: one ? (cutR('L') !== cutR('R') ? (LES[lesion].sln ? .78 : .88) : .93) : 1, rate: L.SPK.man.rate, vol: 1 };
  const breathy = back > .5; if (breathy) P.gap = Math.max(P.gap, .3);
  const k = [P.ps, P.q, P.gap, P.asym].map(x => x.toFixed(2)).join(), t = performance.now();
  if (k !== key && t - keyAt > 110) { key = k; keyAt = t; info = P.ps < .8 || P.gap > .24 ? { vib: false, f0: 0, closed: 0 } : L.M.settle({ ...P }, 300); if (info.vib && info.f0 > 700) info.vib = false; L.send(); words(); }
  FF.set({ ...P, rate: 1, ps: Math.max(.2, P.ps) });
}
const airy = () => !info.vib && P.ps > 3 && P.gap < .42;

/* ---------- lining: rings of tissue from the trachea to the rim of the larynx ---------- */
const TR = [[-62, 9.4, -22, -4, 2], [-48, 9.1, -15.4, 3.6, 1.7], [-36, 8.3, -9, 9.4, .8], [-24, 8, -2.6, 15, .2], [-14, 7.2, .2, 17.8, -.2], [-8, 6.2, .6, 18.6, -.2]];
const tube = y => { let i = 0; while (i < TR.length - 2 && y > TR[i + 1][0]) i++; const a = TR[i], b = TR[i + 1], t = clamp((y - a[0]) / (b[0] - a[0])); return a.map((v, j) => lerp(v, b[j], t)); };
const PK = .6; // share of each ring taken by the fold itself, from the front to the vocal process
function spline(p, t, o) { // p: points at equal steps
  const n = p.length - 1, u = clamp(t) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)];
  for (let k = 0; k < 3; k++) o[k] = .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f); return o;
}
const at = (M4, x, y, z) => { v0.set(x, y, z).applyMatrix4(M4); return [v0.x, v0.y, v0.z]; };
const SUB = [2, 2, 2, 2, 3, 3, 3, 3, 2, 2, 3, 3, 3, 3]; // rows between one ring and the next
let rowsN = SUB.reduce((a, b) => a + b, 1);
/* colour of each ring: [r, g, b] in sRGB */
const RC = [[150, 62, 60], [168, 74, 70], [186, 90, 84], [200, 110, 102], [222, 152, 142], [244, 214, 204], [250, 232, 224], [238, 190, 178], [214, 128, 118], [120, 44, 44], [196, 98, 92], [214, 116, 108], [206, 104, 98], [212, 112, 104], [222, 128, 118]];
function rings(vibR, vibL) {
  const out = { L: [], R: [] }, X = pose.cri, open = clamp((pose.want.L + pose.want.R - .5) / 4);
  const pc = at(X, 0, 1.5, -2.4 + 1.2 * (1 - open)), pl = at(X, 0, -4, -1.2), notch = at(X, 0, 8.2, -3.4 + .8 * (1 - open));
  for (const s of ['L', 'R']) {
    const sg = s === 'L' ? 1 : -1, tip = pose.tip[s], vib = s === 'L' ? vibL : vibR, dead = cutR(s), ta = reach('ta', s), bow = dead ? .75 : .25 * (1 - clamp(ta * 3)) - .35 * clamp(ta - .4), W = pose[s];
    const nn = sg > 0 ? 0 : 1, body = at(W, sg * [2.7, 1.5][nn], .4, 1.4), hi = at(W, sg * [3.1, 2.3][nn], 7, 3.6), top = at(W, sg * 5.4, 13.6, .6), rim = at(W, sg * 8, 11.5, 2);
    const row = f => { const r = []; for (let i = 0; i <= NU; i++) { const u = i / NU; r.push(f(u, i)); } out[s].push(r); };
    const circ = (y, w) => { const [, hw, zb, zf, cx] = tube(y); row(u => { const a = Math.PI * u, c = Math.cos(a), p = [cx + sg * hw * Math.sin(a), y, (zf + zb) / 2 + (zf - zb) / 2 * (c < -.75 ? -.75 + (c + .75) * .5 : c)]; if (w) { const q = at(X, ...p); return p.map((v, k) => lerp(v, q[k], w)); } return p; }); };
    // edge of the fold: straight from the front to the vocal process, then along the cartilage to the back
    const line = (u, dy, dv, off) => {
      if (u <= PK) { const f = u / PK, e = Math.pow(Math.sin(Math.PI * clamp(f * .94 + .02)), .85), x = lerp(AC[0] + sg * .12, tip[0], f) + sg * (bow * e + dv * e + off * Math.min(1, f * 5)); return [sg * Math.max(.03, sg * x), lerp(AC[1], tip[1], f) + dy + .35 * dv * e, lerp(AC[2], tip[2], f)]; }
      const f = (u - PK) / (1 - PK), cor = [body[0] * .82, lerp(body[1], pc[1], .5), lerp(body[2], pc[2], .72)], p = spline([tip, [Math.sign(tip[0]) * Math.max(Math.abs(body[0]), Math.abs(tip[0]) * .72), body[1], lerp(tip[2], body[2], .75)], cor, pc], f, []), tk = Math.min(1, f * 4) * .5; p[0] -= sg * tk; return [p[0] + sg * off * (1 - f) * (1 - f), p[1] + dy * (1 - f * .6), p[2]];
    };
    circ(-62, 0); circ(-46, .25); circ(-30, .7); circ(-15, 1);
    row(u => { const a = Math.PI * u, [, hw, zb, zf] = tube(-8), q = at(X, sg * hw * Math.sin(a), -8, (zf + zb) / 2 + (zf - zb) / 2 * Math.cos(a)), l = line(u, -5, vib[0] * .5, 1.2); return q.map((v, k) => lerp(v, l[k], k === 1 ? .5 : .42)); });
    row(u => line(u, -2.1, vib[0], .1)); row(u => line(u, 0, vib[1], 0));
    const wide = z => clamp((AC[2] - z) * 1.15, .25, 4.9), side = (u, k, y, d) => { const l = line(u, 0, d, 0), w = wide(l[2]) * (u > PK ? 1 - .75 * ((u - PK) / (1 - PK)) : 1) * k; return [l[0] + sg * w, l[1] + y, l[2] - w * .1]; };
    row(u => side(u, .34, .5, vib[2])); row(u => side(u, .85, .5, vib[3] * .4)); row(u => side(u, 1.12, 2, 0)); row(u => { const p = side(u, .8, 3.4, 0); return p; });
    // false fold, vestibule and the rim (aryepiglottic fold)
    row(u => { const p = spline([[0, 6.4, 20], [sg * 1.6, 6.4, 19.4], [sg * 3, 6.2, 16], [sg * (3.9 - 1.2 * squeeze), 5.8, 11.5], [hi[0], hi[1] - 2, hi[2]], [lerp(hi[0], notch[0], .55), hi[1] - 3, notch[2] + 1.6], [notch[0], notch[1] - 4, notch[2] + 1.3]], u, []); return p; });
    row(u => spline([[0, 10.4, 17.4], [sg * 2.2, 10.4, 17.2], [sg * 5, 10.8, 15], [sg * 7, 10.6, 10], [hi[0] + sg * 1.4, hi[1] + 1, hi[2] + 1], [lerp(hi[0], notch[0], .5), hi[1] + .6, notch[2] + 1.8], [notch[0], notch[1] - 1.6, notch[2] + .9]], u, []));
    row(u => spline([E(0, 13.5, -1.5 - K.cut * 1.6), E(sg * 2.6, 13.7, -1.6 - K.cut * 1.4), E(sg * 6.4, 16.6, -1.4), [sg * 9.6, 16, 10.5], [rim[0] + sg * .4, rim[1] + 2.6, rim[2] + 3.4], [top[0] - sg * .6, top[1] + .4, top[2] + .9], [notch[0], notch[1], notch[2]]], u, []));
    row(u => spline([E(0, 18, -.9 - K.cut * 1.6), E(sg * 3, 18.2, -1 - K.cut * 1.4), E(sg * 7.4, 20.4, -1), E(sg * 10.6, 21, -.4), [rim[0] + sg * 2.4, rim[1] + 3.4, rim[2] + 2.6], [top[0] + sg * .4, top[1] + 1.6, top[2]], [notch[0], notch[1] + .6, notch[2] - 1.4]], u, []));
  }
  // the small cartilages under the rim show as bumps
  for (const s of ['L', 'R']) { const g = s === 'L' ? 1 : -1, B = [[at(pose[s], g * 4.9, 13.4, .2), 3.6, 1.9], [at(pose[s], g * 7.8, 13.4, 4.8), 2.6, 1.6]]; for (const k of [12, 13, 14]) for (const p of out[s][k]) for (const [c, h, w] of B) { const dx = p[0] - c[0], dz = p[2] - c[2], q = Math.exp(-(dx * dx + dz * dz) / (2 * w * w)) * h * (k - 11) / 3; p[1] += q; if (Math.abs(p[0]) > .01) p[0] += dx * q * .12; p[2] += dz * q * .12; } }
  return out;
}
let squeeze = 0;
/* a point on the back surface of the tilted epiglottis: x, height, extra forward */
const EP = { a: .52, p: [0, 12, 14] }, EZ = [[10, 13], [15, 8.9], [20, 7.4], [25, 5], [30, 2.3], [35, -1.4], [40, -2], [46, -1.6]];
function E(x, y, f = 0) { let i = 0; while (i < EZ.length - 2 && y > EZ[i + 1][0]) i++; const z = lerp(EZ[i][1], EZ[i + 1][1], clamp((y - EZ[i][0]) / (EZ[i + 1][0] - EZ[i][0]))) + Math.abs(x) * .16 + f, dy = y - EP.p[1], dz = z - EP.p[2], c = Math.cos(EP.a), s = Math.sin(EP.a); return [x - 1.6 * clamp((y - 14) / 20), EP.p[1] + dy * c - dz * s, EP.p[2] + dy * s + dz * c]; }

function grid(rows, cols, closed) { const f = []; for (let j = 0; j < rows - 1; j++) for (let i = 0; i < (closed ? cols : cols - 1); i++) { const a = j * cols + i, b = j * cols + (i + 1) % cols, c = a + cols, d = b + cols; f.push(a, c, b, b, c, d); } return f; }
function makeLining() {
  const g = new T.BufferGeometry(), n = rowsN * NW, col = new Float32Array(n * 3), uv = new Float32Array(n * 2), c = new T.Color(); let r = 0;
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3));
  for (let k = 0; k < RC.length; k++) for (let j = 0; j < (k < SUB.length ? SUB[k] : 1); j++, r++) for (let i = 0; i < NW; i++) {
    const t = k < SUB.length ? j / SUB[k] : 0, a = RC[k], b = RC[Math.min(RC.length - 1, k + 1)], u = (i <= NU ? i : NW - i) / NU, pink = k >= 4 && k <= 8 ? clamp((u - PK + .02) * 7) * .55 : 0, o = r * NW + i, mix = [214, 130, 120], fr = k >= 11 ? clamp(1 - u * 3.2) * Math.min(1, (k - 10) / 3) : 0, ep = [226, 148, 130];
    c.setRGB(...[0, 1, 2].map(q => lerp(lerp(lerp(a[q], b[q], t), mix[q], pink), ep[q], fr) / 255), T.SRGBColorSpace); col.set([c.r, c.g, c.b], o * 3); uv.set([i / NW * 6, r / 14], o * 2);
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(grid(rowsN, NW, true)); return g;
}
function shapeLining(out) {
  const p = lining.geometry.attributes.position.array, edge = K.cut ? .45 : .03; let r = 0;
  for (let k = 0; k < SUB.length + 1; k++) for (let j = 0; j < (k < SUB.length ? SUB[k] : 1); j++, r++) {
    const f = k < SUB.length ? j / SUB[k] : 0;
    for (let i = 0; i < NW; i++) {
      const s = i <= NU ? 'L' : 'R', ii = i <= NU ? i : NW - i, Q = out[s], b = Q[k][ii], e = (r * NW + i) * 3;
      if (!f) { p[e] = b[0]; p[e + 1] = b[1]; p[e + 2] = b[2]; continue; }
      const a = Q[Math.max(0, k - 1)][ii], c = Q[k + 1][ii], d = Q[Math.min(Q.length - 1, k + 2)][ii];
      for (let q = 0; q < 3; q++) p[e + q] = b[q] + .5 * f * (c[q] - a[q] + f * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + f * (3 * (b[q] - c[q]) + d[q] - a[q])));
      const sg = s === 'L' ? 1 : -1; if (k >= 3 && ii > 0 && ii < NU && p[e] * sg < edge) p[e] = sg * edge;
    }
  }
  lining.geometry.attributes.position.needsUpdate = true; lining.geometry.computeVertexNormals();
}
/* pharynx around the larynx, only for the scope */
function shapeThroat(out) {
  const p = throat.geometry.attributes.position.array, n = 26, sub = 5, o = [];
  const Y = [['L', 1], ['R', -1]].map(([s, sg]) => {
    const rim = u => out[s][14][Math.round(lerp(.42, 1, u) * NU)], K2 = [];
    K2.push(u => rim(u)); K2.push(u => { const a = rim(u); return [a[0] * (1 + .16 * (1 - u)) + sg * 2.6 * Math.sin(Math.PI * clamp(u * .9)), a[1] - 1.6 - 2 * u, a[2] - 2.6 * u * u]; });
    K2.push(u => spline([[sg * 13, 16, 15], [sg * 17, 0, 2], [sg * 14.5, -2, -5.5], [sg * 6, -3, -8.6], [0, -3, -8.8]], u, []));
    K2.push(u => spline([[sg * 17, 22, 20], [sg * 21.5, 10, 1], [sg * 18, 8, -9], [sg * 8, 8, -13.5], [0, 8, -14.5]], u, []));
    K2.push(u => spline([[sg * 17, 46, 24], [sg * 21, 46, 1], [sg * 17, 46, -10], [sg * 8, 46, -14.5], [0, 46, -15.5]], u, [])); return K2;
  });
  for (let r = 0; r <= 4 * sub; r++) { const k = Math.min(3, Math.floor(r / sub)), f = r / sub - k; for (let i = 0; i <= 2 * n; i++) { const S2 = i <= n ? 0 : 1, u = (i <= n ? i : 2 * n - i) / n, Q = Y[S2], P4 = [Q[Math.max(0, k - 1)](u), Q[k](u), Q[k + 1](u), Q[Math.min(4, k + 2)](u)], e = (r * (2 * n + 1) + i) * 3; for (let q = 0; q < 3; q++) { const [a, b, c, d] = P4.map(x => x[q]); p[e + q] = b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); } } }
  throat.geometry.attributes.position.needsUpdate = true; throat.geometry.computeVertexNormals();
}

/* ---------- muscles: sheets of fibres between two cartilages ---------- */
const MA = 12, MR = 28; // points along and across
/* a, b: owner and the two ends of the attachment, th: thickness, out: direction the belly bulges, side */
const MDEF = sg => { const s = sg > 0 ? 'L' : 'R', x = v => v * sg; return [
  ['ct', s, ['cri', [x(3), -18.5, 21], [x(9), -17, 16.5]], ['thy', [x(4.5), -6.4, 24.5], [x(11.5), -6.6, 18.5]], 2.6, [x(.6), 0, .8], .5],
  ['ct', s, ['cri', [x(9), -18, 16.5], [x(13), -16, 9]], ['thy', [x(12), -6.6, 17.5], [x(17), -9, 5]], 2.8, [x(1), 0, .4], .6],
  ['pca', s, ['cri', [x(1.8), -3, -5.6], [x(2.6), -17, -5.4]], [s, [x(11), -1.2, -1.4], [x(11.4), -3.4, -.4]], 2.4, [x(.1), 0, -1], .8],
  ['lca', s, ['cri', [x(13), -8.5, 2.5], [x(11.4), -11, 11]], [s, [x(11.3), -3.4, .6], [x(10.4), -1.6, 2.2]], 2.6, [x(1), .2, .3], .5],
  ['ta', s, ['thyi', [x(3), -6.4, 19.6], [x(3.6), -1.6, 20.4]], [s, [x(5.6), -3.4, 5.4], [x(7), -.6, 4.6]], 4.4, [x(1), -.1, .4], .9]]; };
const IAD = [['ia', 'L', ['L', [6.6, -1.4, -1.8], [6, 8, -1.2]], ['R', [-6.6, -1.4, -1.6], [-6, 8, -1]], 2.4, [0, 0, -1], .7], ['ia', 'L', ['L', [9, -1.4, -1.8], [8, .8, -2]], ['R', [-6.4, 7, -1.2], [-5.6, 9.6, -.8]], 1.5, [0, 0, -1], 2.1], ['ia', 'R', ['R', [-9, -1.4, -1.6], [-8, .8, -1.8]], ['L', [6.4, 7, -1.4], [5.6, 9.6, -1]], 1.5, [0, 0, -1], 2.7]];
const ownerM = o => o === 'cri' ? pose.cri : o === 'L' ? pose.L : o === 'R' ? pose.R : null;
function snap(o, p) { const g = parts[{ thyi: 'thy', thy: 'thy', cri: 'cri', L: 'aL', R: 'aR' }[o]].geometry, a = g.attributes.position, n = g.attributes.normal; let b = 0, e = 1e9; for (let i = 0; i < a.count; i++) { const d = (a.getX(i) - p[0]) ** 2 + (a.getY(i) - p[1]) ** 2 + (a.getZ(i) - p[2]) ** 2; if (d < e) { e = d; b = i; } } return [a.getX(b) + n.getX(b) * .5, a.getY(b) + n.getY(b) * .5, a.getZ(b) + n.getZ(b) * .5]; }
function makeMuscle([k, s, a, b, th, out, belly]) {
  const g = new T.BufferGeometry(), n = (MA + 1) * MR, uv = new Float32Array(n * 2), col = new Float32Array(n * 3), red = new T.Color('#ffffff'), ten = new T.Color('#fff3e2');
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3));
  for (let j = 0; j <= MA; j++) for (let i = 0; i < MR; i++) { const o = j * MR + i; uv.set([(.5 - .5 * Math.cos(i / MR * 2 * Math.PI)) * .9, j / MA * .8], o * 2); const t = clamp((Math.abs(j / MA - .5) - .36) * 7), c = red.clone().lerp(ten, t); col.set([c.r, c.g, c.b], o * 3); }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(grid(MA + 1, MR, true));
  const mat = mats.mus.clone(); mat.userData = { base: new T.Color('#e07a66'), hot: new T.Color('#ff5b40'), dead: new T.Color('#b9aaa2') }; hook(mat, { solid: 1, cap: '#b5493a' });
  const mesh = new T.Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData = { id: k, kind: 'mus' }; S.add(mesh);
  const e = { k, s, mesh, mat, a: [a[0], snap(a[0], a[1]), snap(a[0], a[2])], b: [b[0], snap(b[0], b[1]), snap(b[0], b[2])], th, out, belly, len: 0 }; muscles.push(e); return e;
}
function shapeMuscle(e, power) {
  const p = e.mesh.geometry.attributes.position.array, W = (o, v) => { const M4 = ownerM(o); return M4 ? at(M4, ...v) : v; }, a = [W(e.a[0], e.a[1]), W(e.a[0], e.a[2])], b = [W(e.b[0], e.b[1]), W(e.b[0], e.b[2])];
  const l = Math.hypot(...[0, 1, 2].map(q => (a[0][q] + a[1][q] - b[0][q] - b[1][q]) / 2)); if (!e.len) e.len = l; const fat = clamp(e.len / l, .75, 1.5) * (1 + .22 * power);
  for (let j = 0; j <= MA; j++) { const f = j / MA, A2 = [0, 1, 2].map(q => lerp(a[0][q], b[0][q], f)), B2 = [0, 1, 2].map(q => lerp(a[1][q], b[1][q], f)), be = Math.sin(Math.PI * f), h = e.th * (.24 + .76 * be) * fat * .5, ou = e.belly * be + h * .8;
    for (let i = 0; i < MR; i++) { const an = i / MR * 2 * Math.PI, cx = Math.cos(an), sy = Math.sin(an), w = .5 + .5 * Math.sign(cx) * Math.pow(Math.abs(cx), .8) * (.84 + .26 * be), ridge = 1 + .16 * Math.abs(Math.sin(w * Math.PI * 5)) + .05 * Math.sin(w * 23 + f * 5), o = (j * MR + i) * 3; for (let q = 0; q < 3; q++) p[o + q] = lerp(A2[q], B2[q], w) + e.out[q] * (ou + h * sy * ridge); } }
  e.mesh.geometry.attributes.position.needsUpdate = true; e.mesh.geometry.computeVertexNormals();
}

/* ---------- nerves ---------- */
const NDEF = sg => { const s = sg > 0 ? 'L' : 'R', x = v => v * sg; return [
  ['vag', s, [[x(27), 50, -12], [x(28), 25, -11], [x(28), 0, -13], [x(27), -30, -17], [x(25), -72, -24]], .72],
  ['sln', s, [[x(27.8), 34, -11], [x(27.2), 22, -5], [x(26.6), 8, 1], [x(23.6), -5, 8], [x(18.5), -12, 12.5], [x(12.5), -13.5, 18]], .55],
  ['rln', s, [[x(12), -73, -25], [x(12.4), -52, -17], [x(12.6), -36, -11], [x(12.8), -24, -7.6], [x(13.6), -15, -6.6], [x(12.8), -8, -4.6]], .65],
  ['rln', s, [[x(13.6), -15, -6.6], [x(10), -11.5, -8], [x(6), -9.5, -8]], .38], ['rln', s, [[x(12.8), -8, -4.6], [x(13.6), -6.5, 0], [x(13), -7, 5]], .38], ['rln', s, [[x(13.6), -6.5, 0], [x(11.4), -1.4, 6], [x(8), -.5, 12]], .36], ['rln', s, [[x(12.8), -8, -4.6], [x(9.8), .5, -4.6], [x(3), 3.6, -4.2]], .36]]; };
function makeNerve([k, s, p, r], i) {
  const c = new T.CatmullRomCurve3(p.map(v => new T.Vector3(...v))), mat = mats.ner.clone(), main = k !== 'vag' && p.length > 4; mat.userData.u = { uT: { value: 0 }, uOn: { value: 0 }, uCut: { value: 0 }, uDead: { value: 0 }, uMain: { value: main ? 1 : 0 } };
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, mat.userData.u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN=uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vN;uniform float uT,uOn,uCut,uDead,uMain;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat gone=max(uDead,uCut*step(.5,vN.x));if(uCut>.5&&abs(vN.x-.5)<.045)discard;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.31,.29),gone);if(uCut>.5&&abs(vN.x-.5)<.07)diffuseColor.rgb=vec3(.75,.07,.04);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat w=fract(vN.x*${main ? '2.' : '1.'}-uT);totalEmissiveRadiance+=vec3(1.,.86,.35)*uOn*(1.-gone)*smoothstep(.72,.97,w)*(1.-smoothstep(.97,1.,w))*2.2;`); };
  const mesh = new T.Mesh(new T.TubeGeometry(c, p.length * 12, r, 14), mat); mesh.userData = { id: k, kind: 'ner' }; mesh.castShadow = true; S.add(mesh); nerves.push({ k, s, mesh, mat, main });
}

/* ---------- materials ---------- */
function fibre() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let z = 11; const r = () => (z = z * 16807 % 2147483647) / 2147483647; g.fillStyle = '#e6dcd8'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { const x = r() * 256, l = 150 + r() * 105; g.strokeStyle = `rgba(${l},${l * .9},${l * .87},${.12 + r() * .4})`; g.lineWidth = .6 + r() * 3; g.beginPath(); g.moveTo(x, -5); g.bezierCurveTo(x + r() * 8 - 4, 80, x + r() * 8 - 4, 170, x, 261); g.stroke(); } for (let i = 0; i < 26; i++) { const x = r() * 256; g.strokeStyle = `rgba(90,40,34,${.2 + r() * .35})`; g.lineWidth = 1 + r() * 1.6; g.beginPath(); g.moveTo(x, -5); g.bezierCurveTo(x + 3, 80, x - 3, 170, x, 261); g.stroke(); } return tex(c, true); }
/* fine vessels, as on a real mucosa */
function vessels() { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let z = 5; const r = () => (z = z * 16807 % 2147483647) / 2147483647; g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${200 + r() * 40},${120 + r() * 60},${120 + r() * 50},.06)`; g.beginPath(); g.arc(r() * 512, r() * 512, 10 + r() * 40, 0, 7); g.fill(); }
  const br = (x, y, a, w, n) => { for (let i = 0; i < n; i++) { const X = x + Math.cos(a) * 9, Y = y + Math.sin(a) * 9; g.strokeStyle = `rgba(176,38,40,${.13 + w * .13})`; g.lineWidth = w; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { if (x + ox < -20 || x + ox > 532 || y + oy < -20 || y + oy > 532) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(X + ox, Y + oy); g.stroke(); } x = (X + 512) % 512; y = (Y + 512) % 512; a += (r() - .5) * .7; if (w > .6 && r() < .13) br(x, y, a + (r() < .5 ? .8 : -.8), w * .6, n * .5 | 0); } };
  for (let i = 0; i < 24; i++) br(r() * 512, r() * 512, r() * 6.3, 1 + r() * 1.1, 26); return tex(c, true); }
function tex(c, col) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (col) t.colorSpace = T.SRGBColorSpace; return t; }
/* cut faces: where the plane opens a part, its inside is painted flat, which reads as a solid cut */
function hook(mat, o = {}) {
  mat.side = T.DoubleSide; const u = mat.userData.u = { uGhost: { value: 0 }, uCap: { value: new T.Color(o.cap || '#8e2f28') }, uCut: { value: 0 }, uHi: { value: 0 } };
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGhost,uCut,uHi;uniform vec3 uCap;')
    .replace('#include <opaque_fragment>', `#include <opaque_fragment>\nfloat fr=1.-abs(dot(normalize(vViewPosition),normalize(vNormal)));gl_FragColor.rgb+=vec3(.25,.5,.6)*uHi*(.35+fr);${o.solid ? 'if(uCut>.5&&!gl_FrontFacing)gl_FragColor=vec4(uCap,1.);' : ''}gl_FragColor.a*=mix(1.,.05+.62*pow(fr,2.2),uGhost);`); };
  return mat;
}

/* ---------- scene ---------- */
function env() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#f1ece2'); q.addColorStop(.45, '#77807f'); q.addColorStop(1, '#231d1b'); g.fillStyle = q; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.fillRect(40, 14, 46, 22); g.fillRect(170, 22, 26, 34); const t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace; const p = new T.PMREMGenerator(R), e = p.fromEquirectangular(t).texture; p.dispose(); t.dispose(); return e; }
const bytes = s => { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; };
function geometry(d) {
  const q = new Uint16Array(bytes(d.v).buffer), f = new Uint16Array(bytes(d.f).buffer), o = bytes(d.o), n = q.length / 3, p = new Float32Array(n * 3), c = new Float32Array(n * 3), g = new T.BufferGeometry();
  for (let i = 0; i < n * 3; i++) p[i] = d.lo[i % 3] + q[i] / 65535 * (d.hi[i % 3] - d.lo[i % 3]);
  for (let i = 0; i < n; i++) { const a = Math.pow(o[i] / 255, 1.5), h = Math.sin(p[i * 3] * .9 + p[i * 3 + 1] * .6) * Math.sin(p[i * 3 + 2] * .8 - p[i * 3 + 1] * .4) * .03; c[i * 3] = clamp(.3 + .7 * a + h); c[i * 3 + 1] = clamp(.2 + .8 * a + h); c[i * 3 + 2] = clamp(.17 + .83 * a + h); }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(new T.BufferAttribute(f, 1)); g.computeVertexNormals(); return g;
}
async function load() {
  const [mod, data] = await Promise.all([import('./vendor/three.module.min.js'), fetch('larynx/cartilages.json?v=' + V).then(r => { if (!r.ok) throw Error('cartilages'); return r.json(); })]); T = mod;
  v0 = new T.Vector3(); q0 = new T.Vector3(); mA = new T.Matrix4(); mB = new T.Matrix4(); mC = new T.Matrix4(); for (const k of ['cri', 'L', 'R']) pose[k] = new T.Matrix4();
  R = new T.WebGLRenderer({ canvas: $('lx-gl'), antialias: true, alpha: true }); R.localClippingEnabled = true; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.outputColorSpace = T.SRGBColorSpace;
  S = new T.Scene(); S.environment = env(); cam = new T.PerspectiveCamera(24, 1, 5, 900); eyeCam = new T.PerspectiveCamera(58, 1, .5, 200); plane = new T.Plane(new T.Vector3(-1, 0, 0), .001);
  lights.hemi = new T.HemisphereLight('#dff1f6', '#3a2a28', 1); lights.key = new T.DirectionalLight('#fff4e6', 3); lights.rim = new T.DirectionalLight('#8fd3e8', 2.2); lights.eye = new T.SpotLight('#fffaf2', 0, 0, .75, .7, 1.1); S.add(...Object.values(lights), lights.key.target, lights.rim.target, lights.eye.target);
  lights.key.castShadow = true; lights.key.shadow.mapSize.set(1024, 1024); Object.assign(lights.key.shadow.camera, { left: -48, right: 48, top: 56, bottom: -56, near: 20, far: 340 }); lights.key.shadow.bias = -.0006; lights.key.shadow.normalBias = .35; lights.key.shadow.radius = 4;
  const cart = (c, cap) => hook(new T.MeshPhysicalMaterial({ color: c, vertexColors: true, roughness: .42, clearcoat: .45, clearcoatRoughness: .35, sheen: .4, sheenColor: new T.Color('#ffd9c0'), sheenRoughness: .6 }), { solid: 1, cap: cap || '#c9d3cf' });
  mats = { thy: cart('#f1ead9'), cri: cart('#e9e1cd'), ary: cart('#f6efdd'), epi: cart('#f0cfa0', '#e8d9a8'), tra: cart('#e3dccb') };
  mats.wet = hook(new T.MeshPhysicalMaterial({ vertexColors: true, map: vessels(), roughness: .36, clearcoat: .9, clearcoatRoughness: .2, sheen: .3, sheenColor: new T.Color('#ff9a8a') }));
  mats.epiw = new T.MeshPhysicalMaterial({ color: '#e29482', map: mats.wet.map, roughness: .4, clearcoat: .8, clearcoatRoughness: .25 });
  mats.mus = new T.MeshPhysicalMaterial({ vertexColors: true, map: fibre(), roughness: .5, clearcoat: .35, clearcoatRoughness: .4 }); mats.ner = new T.MeshPhysicalMaterial({ color: '#f3cf52', roughness: .4, clearcoat: .4 });
  for (const [k, mt] of [['thy', 'thy'], ['cri', 'cri'], ['epi', 'epi'], ['aL', 'ary'], ['aR', 'ary'], ['cL', 'ary'], ['cR', 'ary'], ['tra', 'tra']]) { const g = geometry(data[k]), me = new T.Mesh(g, mats[mt]); me.castShadow = me.receiveShadow = true; me.matrixAutoUpdate = false; me.userData = { id: { aL: 'ary', aR: 'ary', cL: 'cor', cR: 'cor' }[k] || k, kind: 'car' }; parts[k] = me; S.add(me); }
  { const g = parts.epi.geometry, p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) uv.set([p.getX(i) / 22, p.getY(i) / 22], i * 2); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); }
  parts.epi.matrix.makeTranslation(...EP.p).multiply(mA.makeRotationX(EP.a)).multiply(mB.makeTranslation(...EP.p.map(v => -v)));
  parts.trabase = parts.tra.geometry.attributes.position.array.slice();
  lining = new T.Mesh(makeLining(), mats.wet); lining.frustumCulled = false; lining.receiveShadow = true; lining.userData = { id: 'fold', kind: 'car' }; S.add(lining);
  { const n = 53, r = 21, g = new T.BufferGeometry(), uv = new Float32Array(n * r * 2), col = new Float32Array(n * r * 3), c = new T.Color(); for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) { uv.set([i / n * 5, j / 7], (j * n + i) * 2); const t = j / (r - 1), k = t < .25 ? 1 : t < .55 ? .62 : .8; c.setRGB(.86 * k, .47 * k, .43 * k, T.SRGBColorSpace); col.set([c.r, c.g, c.b], (j * n + i) * 3); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * r * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * r * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(grid(r, n, false)); throat = new T.Mesh(g, mats.wet); throat.frustumCulled = false; throat.visible = false; S.add(throat); }
  solve(); for (const sg of [1, -1]) MDEF(sg).forEach(makeMuscle); IAD.forEach(makeMuscle); for (const sg of [1, -1]) NDEF(sg).forEach(makeNerve);
  { const n = 170, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), q = x.createRadialGradient(16, 16, 1, 16, 16, 15); q.addColorStop(0, '#fff'); q.addColorStop(.5, '#bfeaf7'); q.addColorStop(1, 'rgba(143,211,232,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32); air = new T.Points(g, new T.PointsMaterial({ map: tex(c, true), size: 2.3, transparent: true, depthWrite: false, opacity: .95 })); air.frustumCulled = false; air.userData.p = Array.from({ length: n }, (_, i) => ({ y: -62 + Math.random() * 100, a: Math.random() * 7, r: Math.sqrt(Math.random()) })); S.add(air); }
  FF = new L.M.Folds(); len0 = len; ready = true; $('lx-wait').hidden = true;
}

/* ---------- each frame ---------- */
function vibrate(dt) {
  const slow = 3; let n = Math.min(60, Math.round(slow * dt / .02)); const on = P.ps > .8 && P.gap < .24 && info.vib;
  if (on) for (let i = 0; i < n; i++) { FF.step(.02); wave.push([FF.s[6], FF.s[2]]); } else { FF.reset(); if (wave.length) wave.push([0, 0], [0, 0], [0, 0]); }
  while (wave.length > 60) wave.shift();
  const E2 = on ? 16 : 0, lag = wave[Math.max(0, wave.length - 26)] || [0, 0], far = wave[Math.max(0, wave.length - 48)] || [0, 0], base = Math.max(0, P.gap) / 2.8 * 10; // cm to mm, enlarged
  const mk = (i, k) => [FF.s[i] * E2, FF.s[i + 2] * E2, on ? lag[k] * E2 * 1.1 : 0, on ? far[k] * E2 : 0], weak = LES[lesion].rln === 'R', a = mk(4, 0), b = mk(0, 1);
  return weak || LES[lesion].rln !== 'L' ? [a, b] : [b, a]; // the slacker fold of the model is the injured side
}
function breatheAir(dt) {
  const p = air.geometry.attributes.position.array, inn = act === 'breathe' || (tour && now.pca > .5), flow = inn ? -1 : info.vib ? Math.max(.05, FF.flow * 2.2) : airy() ? .9 : 0, half = clamp((pose.want.L + pose.want.R) / 2, .2, 8);
  air.visible = (K.cut || A.ghost > .5) && (inn || P.ps > 1) && !K.solid; if (!air.visible) return;
  air.userData.p.forEach((d, i) => { const near = Math.exp(-(((d.y) / 7) ** 2)); d.y += dt * flow * (24 + 60 * near); if (d.y > 40) d.y = -62; if (d.y < -62) d.y = 40; const [, hw, zb, zf, cx] = tube(Math.min(-8, d.y)), nx = lerp(hw * .8, Math.max(.3, half * .7), clamp((d.y + 9) / 9)), ww = d.y > 1 ? lerp(nx, 7, clamp((d.y - 3) / 12)) : nx, mid = d.y > -8 ? lerp((zf + zb) / 2, 12 - d.y * .22, clamp((d.y + 8) / 8)) : (zf + zb) / 2, dz = d.y > -8 ? 4.6 : (zf - zb) * .36; p[i * 3] = cx + Math.cos(d.a) * d.r * ww; p[i * 3 + 1] = d.y; p[i * 3 + 2] = mid + Math.sin(d.a) * d.r * dz; });
  air.geometry.attributes.position.needsUpdate = true;
}
function bendTrachea() { const p = parts.tra.geometry.attributes.position, b = parts.trabase; for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], w = ease(clamp((y + 64) / 40)); v0.set(x, y, z).applyMatrix4(pose.cri); p.setXYZ(i, lerp(x, v0.x, w), lerp(y, v0.y, w), lerp(z, v0.z, w)); } p.needsUpdate = true; }
let tiltWas = 9, odd = 0, sized = [0, 0];
function frame(t) {
  raf = 0; if (!live) return; raf = requestAnimationFrame(frame); if (!ready || (!onscreen && L.playing() !== 'larynx')) { prev = t; return; }
  const dt = Math.min(.05, (t - prev) / 1000 || .016); prev = t; clock += dt;
  if (tour) tourStep(dt);
  if (glideT) { glideT += dt; const u = glideT / 4.6; if (u >= 1) { glideT = 0; } m.ct = lerp(.1, .95, u < .62 ? ease(u / .62) : 1); m.ps = lerp(8, 12, clamp(u / .62)); sliders(); }
  const f = L.still ? 1 : 1 - Math.exp(-dt * 7); let moving = 0; for (const k in now) { const d = m[k] - now[k]; moving = Math.max(moving, Math.abs(d) / (k === 'ps' ? 10 : 1)); now[k] += d * f; }
  squeeze += (clamp((now.ta + now.lca + now.ia - 2.5) / .45) - squeeze) * f; for (const k of ['mus', 'ner']) A[k] += ((K[k] ? 1 : 0) - A[k]) * f; A.ghost += ((K.solid || K.cut ? 0 : 1) - A.ghost) * f;
  solve(); model(); if (!onscreen) return; // the picture is out of sight: keep only the voice going
  const [vR, vL] = vibrate(dt), out = rings(vR, vL); shapeLining(out); if (pose.cri.elements[5] !== tiltWas) { tiltWas = pose.cri.elements[5]; bendTrachea(); }
  for (const e of muscles) { const p = reach(e.k, e.s), dead = e.k === 'ct' ? cutS(e.s) : e.k !== 'ia' && cutR(e.s), U = e.mat.userData; e.mesh.visible = A.mus > .04 && !(K.cut && e.k === 'ia'); if (e.mesh.visible) shapeMuscle(e, p); e.mat.color.copy(dead ? U.dead : U.base).lerp(U.hot, dead ? 0 : p * .8); e.mat.emissive.set('#ff2a10'); e.mat.emissiveIntensity = dead ? 0 : p * .16; e.mat.transparent = A.mus < .96; e.mat.opacity = A.mus; U.u.uHi.value = sel === e.k ? 1 : 0; }
  for (const e of nerves) { const u = e.mat.userData.u, cut = e.k === 'rln' ? cutR(e.s) : e.k === 'sln' ? cutS(e.s) : false, high = lesion === 'vagL' && e.s === 'L', on = e.k === 'sln' ? now.ct : e.k === 'rln' ? Math.max(now.ta, now.lca, now.ia, now.pca) : Math.max(now.ct, now.lca, now.pca) * .5; e.mesh.visible = A.ner > .04; e.mat.transparent = A.ner < .96; e.mat.opacity = A.ner; u.uT.value = clock * .9; u.uOn.value = on; u.uCut.value = cut && e.main && !high ? 1 : 0; u.uDead.value = cut && (!e.main || high) ? 1 : 0; e.mat.emissive.set(sel === e.k ? '#806010' : '#000'); }
  breatheAir(dt);
  // camera
  const h = 1 - Math.exp(-dt * (tour ? 1.9 : 6)); let da = ((G.az - C.az + 540) % 360) - 180; C.az += da * h; C.el += (G.el - C.el) * h; C.d += (G.d - C.d) * h; for (let i = 0; i < 3; i++) C.t[i] += (G.t[i] - C.t[i]) * h;
  const box = $('lx-view'), w = box.clientWidth, H = box.clientHeight; if (!w) return; const pr = Math.min(2, devicePixelRatio || 1); if (sized[0] !== w || sized[1] !== H) { sized = [w, H]; R.setPixelRatio(pr); R.setSize(w, H, false); cam.aspect = w / H; }
  const nar = clamp(1.05 / (w / H), 1, 2.1), az = C.az * Math.PI / 180, el = C.el * Math.PI / 180, dd = C.d * nar; cam.position.set(C.t[0] + dd * Math.sin(az) * Math.cos(el), C.t[1] + dd * Math.sin(el), C.t[2] + dd * Math.cos(az) * Math.cos(el)); cam.lookAt(...C.t); lift += ((tour ? (w < 620 ? .16 : .085) : 0) - lift) * h; if (lift > .002) cam.setViewOffset(w, H, 0, lift * H, w, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (big || (odd ^= 1)) scope(out);
  if (!big || quiz === null) main(); labels(w, H);
}
function main() {
  const cl = K.cut ? [plane] : null, gh = A.ghost; for (const k of ['thy', 'cri', 'ary', 'epi', 'tra', 'wet']) { const M4 = mats[k]; if ((M4.clippingPlanes || null) !== cl && !!M4.clippingPlanes !== !!cl) { M4.clippingPlanes = cl; M4.clipShadows = true; M4.needsUpdate = true; } M4.userData.u.uCut.value = K.cut; }
  for (const e of muscles) { if (!!e.mat.clippingPlanes !== !!cl) { e.mat.clippingPlanes = cl; e.mat.userData.u.uCut.value = K.cut; e.mat.clipShadows = true; e.mat.needsUpdate = true; } }
  mats.thy.transparent = gh > .02; mats.thy.depthWrite = gh < .5; mats.thy.userData.u.uGhost.value = gh; parts.thy.castShadow = gh < .5; parts.thy.renderOrder = 5;
  for (const k of ['thy', 'cri', 'ary', 'epi', 'tra']) mats[k].userData.u.uHi.value = sel === k ? .7 : 0; mats.wet.userData.u.uHi.value = sel === 'fold' ? .35 : 0;
  parts.epi.material = mats.epi; throat.visible = false; parts.aR.visible = parts.cR.visible = !K.cut; for (const e of nerves) if (K.cut && e.s === 'L') e.mesh.visible = false;
  lights.hemi.intensity = .75; lights.key.intensity = 2.9; lights.rim.intensity = 2.4; lights.eye.intensity = 0; S.environmentIntensity = .55; R.toneMappingExposure = 1.02;
  const r = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), b = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 2), c = new T.Vector3(...C.t);
  lights.key.position.copy(c).addScaledVector(b, 110).addScaledVector(r, -75).addScaledVector(u, 110); lights.key.target.position.copy(c); lights.rim.position.copy(c).addScaledVector(b, -80).addScaledVector(r, 90).addScaledVector(u, 40); lights.rim.target.position.copy(c);
  R.shadowMap.autoUpdate = true; R.render(S, cam);
}
/* the scope looks down from behind the epiglottis. The front of the larynx is at the bottom of the picture */
function scope(out) {
  const c = $('lx-sc'), px = big ? Math.min(900, Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1))) : 340, g = c.getContext('2d'); if (c.width !== px) c.width = c.height = px;
  const keep = [...muscles, ...nerves].map(e => [e.mesh, e.mesh.visible]); keep.forEach(e => { e[0].visible = false; }); const ap = air.visible, vis = {}; air.visible = false; for (const k of ['thy', 'cri', 'aL', 'aR', 'cL', 'cR', 'tra']) { vis[k] = parts[k].visible; parts[k].visible = false; }
  throat.visible = true; shapeThroat(out); parts.epi.material = mats.epiw; const cl = mats.wet.clippingPlanes; if (cl) { mats.wet.clippingPlanes = null; mats.wet.needsUpdate = true; } mats.wet.userData.u.uHi.value = 0; mats.wet.userData.u.uCut.value = 0;
  const sway = L.still ? 0 : 1; eyeCam.position.set(.5 * Math.sin(clock * .7) * sway, 40 + .7 * Math.sin(clock * .5) * sway, -7.5 + .4 * Math.sin(clock * .9) * sway); eyeCam.up.set(0, 0, -1); eyeCam.lookAt(0, 0, 10.4); eyeCam.updateMatrixWorld();
  lights.hemi.intensity = .12; lights.key.intensity = 0; lights.rim.intensity = 0; lights.eye.intensity = 260; lights.eye.position.copy(eyeCam.position).add(v0.set(1.6, 0, -.6)); lights.eye.target.position.set(0, 0, 9); S.environmentIntensity = .1; R.toneMappingExposure = 1; R.shadowMap.autoUpdate = false;
  const W = R.domElement.width, H = R.domElement.height, s = Math.min(px, W, H), pr = R.getPixelRatio(); R.setViewport(0, 0, s / pr, s / pr); R.setScissor(0, 0, s / pr, s / pr); R.setScissorTest(true); R.render(S, eyeCam); R.setScissorTest(false); R.setViewport(0, 0, W / pr, H / pr);
  g.globalCompositeOperation = 'copy'; g.drawImage(R.domElement, 0, H - s, s, s, 0, 0, px, px); g.globalCompositeOperation = 'source-over';
  const q = g.createRadialGradient(px / 2, px / 2, px * .3, px / 2, px / 2, px * .5); q.addColorStop(0, 'rgba(3,8,10,0)'); q.addColorStop(.8, 'rgba(3,8,10,.28)'); q.addColorStop(1, 'rgba(3,8,10,.9)'); g.fillStyle = q; g.fillRect(0, 0, px, px);
  keep.forEach(e => { e[0].visible = e[1]; }); for (const k in vis) parts[k].visible = vis[k]; air.visible = ap; throat.visible = false;
}

/* ---------- names beside the model, joined by thin lines ---------- */
/* text, owner, point, direction it faces, layer it belongs to */
const LAB = [['Thyroid cartilage', '', [-17.5, 15, 19.5], [-.6, 0, .9]], ['Thyroid cartilage', '', [7.8, 11, 26], [.75, 0, .66]], ['Cricoid cartilage', 'cri', [10, -20, 15], [.6, 0, .8]], ['Cricoid cartilage', 'cri', [0, -15, -5.6], [0, 0, -1]], ['Epiglottis', '', E(-5, 34), 0], ['Arytenoid cartilage', 'R', [-6.5, 5, -1.4], [-.2, .3, -1]], ['Arytenoid cartilage', 'L', [8, 3, 2], [1, .3, 0]], ['Trachea', '', [-5, -46, 6.5], [-.3, 0, 1]], ['Trachea', '', [12, -50, -8], [1, 0, -.2]],
 ['Cricothyroid', '', [-9, -12, 19], [-.35, 0, 1], 'ct'], ['Cricothyroid', '', [14.5, -12, 12], [1, 0, 0], 'ct'], ['Posterior cricoarytenoid', '', [-6, -8.5, -8], [0, 0, -1], 'pca'], ['Interarytenoids', '', [0, 4, -4.4], [0, .2, -1], 'ia'], ['Lateral cricoarytenoid', '', [13.2, -7, 4.6], [1, 0, .1], 'lca'], ['Thyroarytenoid', '', [6.6, -.6, 13], [1, 0, .2], 'ta'],
 ['Recurrent nerve', '', [12.6, -36, -11], [.5, 0, -.8], 'rln'], ['Superior nerve, external branch', '', [26.4, 7, 1.4], [1, 0, .1], 'sln'], ['Vocal fold', 'fold', [0, 0, 14], 0, 'fold']];
let pool = [];
let lift = 0; // the picture moves up a little to make room for the caption of the tour
function labels(w, H) {
  const box = $('lx-labs'), svg = $('lx-lines'), small = w < 620, show = K.lab && !big && !(tour && small); if (!pool.length) LAB.forEach(() => { const e = document.createElement('span'), l = document.createElementNS('http://www.w3.org/2000/svg', 'path'), d = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); d.setAttribute('r', 3); box.append(e); svg.append(l, d); pool.push([e, l, d]); });
  const back = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 2), side = [[], []], had = new Set();
  LAB.forEach((d, i) => {
    let ok = show, p = d[2]; const k = d[4]; if (ok && k) { if (MUS[k]) ok = K.mus && !(K.solid && ['lca', 'ta'].includes(k)); else if (k === 'fold') { ok = K.cut || (!K.solid && C.el > 35); p = [K.cut ? -.6 : -(pose.want.R * .5 + .6), 0, 14]; } else ok = K.ner; }
    if (ok && d[3]) ok = (d[3][0] * back.x + d[3][1] * back.y + d[3][2] * back.z) > .3; if (ok && K.cut && p[0] > 1) ok = false; if (ok && small && ['Trachea', 'Thyroid cartilage'].includes(d[0])) ok = false; if (ok && K.solid && d[0].startsWith('Aryt') && back.z > -.2) ok = false;
    const M4 = ownerM(d[1]); v0.set(...p); if (M4) v0.applyMatrix4(M4); v0.project(cam); const x = (v0.x + 1) / 2 * w, y = (1 - v0.y) / 2 * H; if (ok && had.has(d[0])) ok = false; if (!ok || y < 10 || y > H - (tour ? 150 : 10) || x < 0 || x > w) { pool[i][0].style.opacity = 0; pool[i][1].style.opacity = pool[i][2].style.opacity = 0; return; } had.add(d[0]); side[x < w / 2 ? 0 : 1].push([i, x, y]);
  });
  side.forEach((a, s) => { a.sort((p, q) => p[2] - q[2]); const top = s ? $('lx-eye').offsetTop + $('lx-eye').offsetHeight + 26 : 34, bot = H - (tour ? 150 : 24), gap = small ? 34 : 30; let y = top; const Y = a.map(e => (y = Math.max(y, e[2]), y += gap, y - gap)); let over = y - gap - bot; if (over > 0) for (let i = Y.length - 1, lim = bot; i >= 0; i--, lim -= gap) Y[i] = Math.max(top, Math.min(Y[i], lim));
    a.forEach((e, n) => { const [el, l, d] = pool[e[0]], name = LAB[e[0]][0], X = s ? w - 18 : 18; if (el.textContent !== name) el.textContent = name; el.className = s ? 'r' : ''; el.style.opacity = 1; el.style.transform = `translate(${s ? X : X}px,${Y[n]}px) translate(${s ? '-100%' : '0'},-50%)`; const wd = el.offsetWidth, x1 = s ? X - wd - 8 : X + wd + 8, hot = sel && LAB[e[0]][4] === sel; el.classList.toggle('hot', !!hot); l.setAttribute('d', `M${x1} ${Y[n]}L${lerp(x1, e[1], .3)} ${Y[n]}L${e[1]} ${e[2]}`); d.setAttribute('cx', e[1]); d.setAttribute('cy', e[2]); l.style.opacity = d.style.opacity = 1; }); });
}

/* ---------- words and controls ---------- */
const press = (k, v) => root.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-' + k) === v));
function sliders() { for (const k in MUS) { const e = $('lx-' + k); if (document.activeElement !== e || act) e.value = m[k]; const no = k === 'ct' ? LES[lesion].sln : LES[lesion].rln; $(`lx-${k}-o`).textContent = no ? (no.length > 1 ? 'no signal' : 'one side only') : Math.round(m[k] * 100) + '%'; } $('lx-ps').value = m.ps; $('lx-ps-o').textContent = m.ps < .3 ? 'none' : m.ps.toFixed(1) + ' cmH₂O'; }
function words() {
  if (!ready) return; $('lx-f0').textContent = info.vib ? Math.round(info.f0) + ' Hz' : airy() ? 'whisper' : 'no voice'; const d = Math.round((len / len0 - 1) * 100); $('lx-len').textContent = (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d) + '%'; $('lx-gap').textContent = (pose.want.L + pose.want.R < .8 ? 0 : pose.want.L + pose.want.R).toFixed(0) + ' mm'; $('lx-cq').textContent = info.vib ? Math.round(info.closed * 100) + '%' : '–';
  let s = act && lesion === 'none' ? ACT[act][2] : '';
  if (!s) { const o = pose.want.L + pose.want.R; s = info.vib ? `The folds vibrate about ${Math.round(info.f0)} times a second. ${info.closed < .02 ? 'They never close fully, so air leaks and the voice is breathy.' : info.closed > .42 ? 'They stay closed for much of each cycle, so the voice sounds tight.' : 'They close fully in every cycle.'}` : m.ps < .8 ? (o > 9 ? 'The airway is wide open for breathing. Add no pressure yet.' : o < 1 ? 'The folds are closed and ready. Add lung pressure to start the voice.' : 'The folds are at rest. Close them with the LCA and interarytenoids, then add lung pressure.') : airy() ? 'Air rushes through the gap and makes noise, but the folds do not vibrate.' : 'Air passes, but the folds are too far apart to vibrate.'; }
  $('lx-say').textContent = s;
}
function doAct(k, quiet) { act = k; glideT = 0; const a = ACT[k][1]; Object.assign(m, k === 'glide' ? { ...a, ct: .1, ps: 8 } : a); if (k === 'glide') glideT = .001; press('lxa', k); sliders(); key = ''; if (!quiet && !silent && L.playing() !== 'larynx') L.sound('larynx'); if (quiz) { quiz.did.add(k); root.querySelectorAll('[data-did]').forEach(e => e.classList.toggle('ok', quiz.did.has(e.dataset.did))); } }
function setLes(k) { lesion = k; key = ''; press('lxl', k); sliders(); const l = LES[k]; if (!l.say) { $('lx-lsay').textContent = 'Choose a nerve. It is cut in the model, its muscles turn grey, and you can test what is left with the tasks above.'; $('lx-lex').innerHTML = ''; return; }
  $('lx-lsay').textContent = l.say; $('lx-lex').innerHTML = `<h3 class="lx-eh">How you examine it</h3>${L.exam(l.ex)}` + (l.pic.length ? `<div class="im-pics lx-pics">${l.pic.map(([f, c]) => `<figure><img src="imaging/${f}.jpg" alt="${c}" loading="lazy"><figcaption>${c} <span>${CR[f]}</span></figcaption></figure>`).join('')}</div>` : ''); }
const CR = { paralysis: 'Kamarudin et al. 2022, CC BY 4.0, <a href="https://doi.org/10.7759/cureus.27801" target="_blank" rel="noopener">Cureus 14:e27801</a>. Cropped.', voicing: 'melvil, CC BY-SA 4.0, <a href="https://commons.wikimedia.org/wiki/File:Vocal_folds-speaking_201611.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>. Cropped.' };
function setView(k) { view = k; K.cut = VIEW[k][1].cut || 0; aim(VIEW[k][1]); press('lxv', k); }
const aim = (o, jump) => { for (const k of ['az', 'el', 'd']) if (o[k] !== undefined) G[k] = o[k]; if (o.t) G.t = [...o.t]; if (jump) { Object.assign(C, G, { t: [...G.t] }); } };
const layer = (k, v) => { K[k] = v ? 1 : 0; const b = root.querySelector(`[data-lxk="${k}"]`); if (b) b.setAttribute('aria-pressed', !!v); };
function enlarge(v) { big = v; $('lx-view').classList.toggle('big', big); }
function setMode(k) {
  mode = k; press('lxm', k); root.querySelectorAll('[data-lxp]').forEach(e => { e.hidden = e.dataset.lxp !== k; }); if (tour) endTour(); $('lx-card').hidden = true; sel = null;
  if (k === 'find') newQuiz(); else { quiz = null; $('lx-view').classList.remove('quiz'); enlarge(false); setLes(k === 'cut' ? 'rlnL' : 'none'); if (k === 'cut') { setView('back'); layer('ner', 1); layer('mus', 1); layer('solid', 0); doAct('say', true); } else { setView('front'); } }
}
function newQuiz() { qn++; const opts = PUZ.map(p => p[0]).filter(x => !quiz || x !== quiz.a); quiz = { a: opts[Math.floor(Math.random() * opts.length)], did: new Set(), done: false }; setLes(quiz.a); $('lx-view').classList.add('quiz'); enlarge(true); doAct('breathe', true); quiz.did.clear(); root.querySelectorAll('[data-did]').forEach(e => e.classList.remove('ok')); $('lx-qh').textContent = 'Patient ' + qn; $('lx-qr').innerHTML = ''; root.querySelectorAll('[data-lxq]').forEach(b => { b.disabled = false; b.className = ''; }); }
const WHY = { none: 'Both arytenoids open and close, the folds meet, and the pitch climbs freely.', rlnL: 'The left arytenoid never moved. On the screen the patient’s left is on the right. The gap makes the voice breathy.', rlnR: 'The right arytenoid never moved. On the screen the patient’s right is on the left. The gap makes the voice breathy.', rln2: 'Neither fold opened when the patient breathed in. The voice misled you: it can sound fair, while the airway is in danger.', slnL: 'Both sides opened and closed, so it looked normal. The clue was the glide: the pitch stopped early because one cricothyroid does not pull.' };
function answer(k) { if (!quiz || quiz.done) return; const need = ['breathe', 'say', 'glide'].filter(x => !quiz.did.has(x)); if (need.length) { $('lx-qr').innerHTML = `<p class="lx-need">Test first. Still to do: ${need.map(x => ACT[x][0]).join(', ')}.</p>`; return; }
  quiz.done = true; root.querySelectorAll('[data-lxq]').forEach(b => { b.disabled = true; b.className = b.dataset.lxq === quiz.a ? 'right' : b.dataset.lxq === k ? 'wrong' : ''; }); $('lx-qr').innerHTML = `<p class="cs-res">${k === quiz.a ? 'Correct.' : 'Not this time.'}</p><p>${WHY[quiz.a]}</p><button class="dark" id="lx-qn">Next patient</button>`;
  $('lx-view').classList.remove('quiz'); enlarge(false); setView(quiz.a === 'slnL' ? 'front' : 'back'); layer('ner', 1); layer('mus', 1); layer('solid', 0); }
function pick(e) { if (big || !ready) return; const r = $('lx-gl').getBoundingClientRect(), p = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), rc = new T.Raycaster(); rc.setFromCamera(p, cam); const list = [...muscles.map(x => x.mesh), ...nerves.map(x => x.mesh), ...['cri', 'epi', 'aL', 'aR', 'cL', 'cR', 'tra'].map(k => parts[k]), lining].filter(x => x.visible); if (K.solid) list.push(parts.thy); let hit = rc.intersectObjects(list, false).find(h => !(K.cut && h.point.x > 0)); if (!hit && !K.cut) hit = rc.intersectObject(parts.thy)[0]; choose(hit ? hit.object.userData.id : null); }
function choose(k) { sel = k; const c = $('lx-card'); c.hidden = !k; if (!k) return; const u = MUS[k]; c.children[1].textContent = u ? u[0] : INFO[k][0]; c.children[2].textContent = u ? `${u[4]} Nerve: ${u[3].charAt(0).toLowerCase() + u[3].slice(1)}.` : INFO[k][1]; }

/* ---------- tour ---------- */
function startTour() { if (!ready) return; if (mode !== 'move') setMode('move'); tour = { i: -1, t: 0, run: true }; $('lx-cap').hidden = false; $('lx-view').classList.add('tour'); $('lx-tour').textContent = 'End the tour'; $('lx-card').hidden = true; sel = null; if (L.playing() !== 'larynx' && !silent) L.sound('larynx'); shot(0); if (innerWidth < 900) $('lx-view').scrollIntoView({ block: 'center', behavior: L.still ? 'auto' : 'smooth' }); }
function endTour() { tour = null; $('lx-cap').hidden = true; $('lx-view').classList.remove('tour'); $('lx-tour').textContent = 'Play the tour'; enlarge(false); lesion = 'none'; K.cut = 0; for (const [k, v] of [['solid', 0], ['mus', 1], ['ner', 1]]) layer(k, v); Object.assign(m, REST); act = ''; press('lxa', ''); setView('front'); sliders(); key = ''; }
function shot(i) { if (i < 0) i = 0; if (i >= TOUR.length) { endTour(); return; } const s = TOUR[i]; tour.i = i; tour.t = 0; K.cut = s.k.cut || 0; for (const k of ['solid', 'mus', 'ner']) layer(k, s.k[k]); lesion = s.les || 'none'; Object.assign(m, s.m); act = ''; press('lxa', ''); press('lxv', ''); if (s.h.startsWith('Raising')) { Object.assign(m, ACT.say[1], { ct: .1 }); } aim({ ...s.cam }); enlarge(!!s.scope); sliders(); key = ''; const c = $('lx-cap'); c.children[0].textContent = s.h; c.children[1].textContent = s.p; }
function tourStep(dt) { const s = TOUR[tour.i], c = $('lx-cap'); if (tour.run) tour.t += dt; const u = clamp(tour.t / s.s); if (s.end) for (const k in s.end) G[k] = lerp(s.cam[k], s.end[k], ease(u)); if (s.h.startsWith('Raising')) { m.ct = lerp(.1, .95, ease(clamp((u - .15) / .55))); m.ps = lerp(8, 12, clamp(u * 1.4)); } c.lastElementChild.style.width = (tour.i + u) / TOUR.length * 100 + '%'; if (tour.run && u >= 1) shot(tour.i + 1); }

function wire() {
  const c = $('lx-gl'), box = $('lx-view'); let drag = null, pin = 0; const pts = new Map();
  c.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); drag = { x: e.clientX, y: e.clientY, m: 0 }; c.setPointerCapture(e.pointerId); if (tour && tour.run) hold(false); });
  c.addEventListener('pointermove', e => { if (!drag || !pts.has(e.pointerId)) return; pts.set(e.pointerId, e); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pin) G.d = clamp(G.d * pin / d, 70, 340); pin = d; drag.m = 99; return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.m > 5) { G.az -= dx * .5; G.el = clamp(G.el + dy * .4, -50, 86); } });
  const up = e => { pts.delete(e.pointerId); pin = 0; if (e.type === 'pointerup' && drag && drag.m < 6) pick(e); if (!pts.size) drag = null; }; for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, up);
  c.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); G.d = clamp(G.d * (1 + e.deltaY * .01), 70, 340); }, { passive: false });
  c.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowLeft') G.az -= 12; else if (k === 'ArrowRight') G.az += 12; else if (k === 'ArrowUp') G.el = clamp(G.el + 9, -50, 86); else if (k === 'ArrowDown') G.el = clamp(G.el - 9, -50, 86); else if (k === '+' || k === '=') G.d = clamp(G.d * .88, 70, 340); else if (k === '-') G.d = clamp(G.d * 1.13, 70, 340); else return; e.preventDefault(); });
  const hold = v => { tour.run = v; root.querySelector('[data-lxt="0"]').textContent = v ? 'Pause' : 'Play'; };
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const g = k => b.getAttribute('data-' + k);
    if (b.id === 'lx-hear') { silent = L.playing() !== 'larynx' ? false : silent; setTimeout(() => { silent = L.playing() !== 'larynx'; }, 60); return; }
    if (!ready) return;
    if (b.id === 'lx-tour') tour ? endTour() : startTour(); else if (g('lxt')) { const v = g('lxt'); if (v === 'x') endTour(); else if (v === '0') hold(!tour.run); else shot(tour.i + +v); }
    else if (g('lxv')) { if (tour) endTour(); if (big) { if (quiz && !quiz.done) return; enlarge(false); } setView(g('lxv')); } else if (g('lxk')) { const k = g('lxk'); layer(k, !K[k]); }
    else if (g('lxa')) { if (tour) endTour(); doAct(g('lxa')); } else if (g('lxm')) setMode(g('lxm')); else if (g('lxl')) { setLes(g('lxl')); if (g('lxl') === 'slnL') setView('front'); else if (view === 'front') setView('back'); if (g('lxl') === 'slnL') doAct('glide', L.playing() !== 'larynx'); else doAct('say', L.playing() !== 'larynx'); }
    else if (g('lxq')) answer(g('lxq')); else if (b.id === 'lx-qn') newQuiz(); else if (b.id === 'lx-eye') { if (!(quiz && !quiz.done)) enlarge(!big); } else if (b.id === 'lx-x') choose(null);
  });
  for (const k of [...Object.keys(MUS), 'ps']) $('lx-' + k).addEventListener('input', e => { if (tour) endTour(); m[k] = +e.target.value; act = ''; glideT = 0; press('lxa', ''); sel = MUS[k] ? k : null; $('lx-card').hidden = true; sliders(); key = ''; });
  new IntersectionObserver(([e]) => { onscreen = e.isIntersecting; }).observe(box);
}
return {
  build(el, lab) { root = el; L = lab; el.innerHTML = HTML; L.WORD.larynx = 'Sound on'; L.PLAY.larynx = () => ({ folds: { ...P, ps: Math.max(.3, P.ps) }, tract: { place: L.VOW['ɑ'][1], rise: L.VOW['ɑ'][2], lips: L.VOW['ɑ'][3], scale: 1 }, mouth: true, whisper: airy(), mute: P.ps < 1 || (!info.vib && !airy()) }); sliders(); wire(); },
  enter() { live = true; prev = performance.now(); if (!raf) raf = requestAnimationFrame(frame); if (!T && !this.busy) { this.busy = true; load().then(() => { setLes('none'); words(); }).catch(e => { console.error(e); this.busy = false; T = null; $('lx-wait').textContent = 'The 3D view could not start. It needs a browser with WebGL. Refresh the page to try again.'; }); } },
  leave() { live = false; if (tour) endTour(); },
  test: { K, m, now, G, C, get info() { return info; }, get P() { return P; }, pose, solve, get ready() { return ready; }, get lesion() { return lesion; }, get quiz() { return quiz; }, aim, setLes, doAct, setView, shot, get tour() { return tour; } }
};
})();
