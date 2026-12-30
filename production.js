/* Voice production lab, built around power, source and filter. Opened only through the instructor sign-in (see route() in app.js).
   Two halves. How voice works: larynx, power, source, filter. Assessment: one tab for each kind of test.
   This file: the shell, the shared voice, the overview, the source and the filter.
   production-larynx.js: the larynx in 3D. production-power.js: breathing. production-cases.js: find the problem. production-imaging.js: endoscopy.
   production-assess.js: all tests on one voice. production-acoustics.js, production-aero.js, production-electro.js (EGG and EMG): one test each. production-signals.js: the numbers behind them.
   production-strobe.js (optional): how the stroboscope makes slow motion. */
window.ProductionLab = (() => {
const M = window.VoiceModel, V = '6', $ = i => document.getElementById(i);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
/* one colour for each part of the voice, used on graphs, labels and controls */
const C = { bg: '#10242a', body: '#21464f', quiet: '#b9cdd2', power: '#8fd3e8', source: '#ff6a4d', filter: '#ffd166' };
const INK = { deep: C.bg, air: C.power, cover: '#ffc4b0', lig: '#f7e3d4', mus: '#d8492f', musd: '#a93221', recoil: '#fff', white: '#fff' };
/* rate: how fast the folds run, vol: air they pass, scale: tract length, vc: vital capacity in litres. Estimates for a typical speaker */
const SPK = {
 man: { n: 'Man', rate: .88, vol: 1, scale: 1, vc: 4.8 }, woman: { n: 'Woman', rate: 1.47, vol: .83, scale: .85, vc: 3.5 }, child: { n: 'Child', rate: 2.06, vol: .5, scale: .67, vc: 1.4 }
};
const GROUPS = [
 ['overview', 'Overview', [['overview', 'Overview']]],
 ['how', 'How voice works', [['larynx', '3D larynx'], ['power', 'Power'], ['source', 'Source'], ['filter', 'Filter']]],
 ['tests', 'Assessment', [['assess', 'All tests together'], ['examine', 'Endoscopy'], ['acoustics', 'Acoustics'], ['aero', 'Aerodynamics'], ['egg', 'EGG'], ['emg', 'EMG']]],
 ['problem', 'Find the problem', [['problem', 'Find the problem']]]
];
const TABS = GROUPS.flatMap(g => g[2]), groupOf = k => GROUPS.find(g => g[2].some(t => t[0] === k)), lastIn = {};
/* parts built by other files: tab, file's object, element */
const MODS = [['larynx', 'LarynxLab'], ['power', 'PowerLab'], ['problem', 'CasesLab'], ['assess', 'AssessLab'], ['acoustics', 'AcousticsLab'], ['aero', 'AeroLab'], ['egg', 'EggLab'], ['emg', 'EmgLab']];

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

/* what each group of laryngeal muscles does to the model: a teaching simplification */
const MUS = {
 ct: ['CT, cricothyroid', 'Stretches the folds', { ps: 10, q: 1.7, gap: .045, asym: 1 }, 'The cricothyroid tilts the larynx so that the folds get longer, thinner and stiffer. They vibrate faster and the pitch rises. Its nerve is the external branch of the superior laryngeal nerve.'],
 ta: ['TA, thyroarytenoid', 'Shortens and thickens the folds', { ps: 8, q: .82, gap: .03, asym: 1 }, 'The thyroarytenoid is the body of the fold itself. It shortens and thickens the fold and loosens the cover. The pitch falls and the folds stay closed for longer. Its nerve is the recurrent laryngeal nerve.'],
 lca: ['LCA and IA', 'Bring the folds together', { ps: 8, q: 1, gap: 0, asym: 1 }, 'The lateral cricoarytenoid and the interarytenoids turn and slide the arytenoid cartilages inward. Without them the folds never meet and the voice is breathy or absent. Their nerve is the recurrent laryngeal nerve.'],
 pca: ['PCA, posterior cricoarytenoid', 'Opens the folds', { ps: 8, q: 1, gap: .2, asym: 1 }, 'The posterior cricoarytenoid is the only muscle that opens the folds. The air now passes freely and there is no voice. If both sides fail, the airway narrows and breathing is at risk. Its nerve is the recurrent laryngeal nerve.']
};

/* a test, as rows: what the examiner does, sees and assesses */
const exam = rows => `<div class="im-scroll"><table class="im-tab lab-exam"><thead><tr><th>Test</th><th>What you do</th><th>What you see</th><th>What you assess</th></tr></thead><tbody>${rows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table></div>`;
const speakers = () => `<span class="pl-seg" role="group" aria-label="Speaker">${Object.keys(SPK).map(k => `<button data-spk="${k}" aria-pressed="${k === 'man'}">${SPK[k].n}</button>`).join('')}</span>`;
const OS = '<a href="https://openstax.org/details/books/anatomy-and-physiology-2e" target="_blank" rel="noopener">OpenStax, Anatomy and Physiology 2e</a>, CC BY-NC-SA 4.0';
const plate = (f, alt, cap) => `<figure class="lab-plate"><img src="stages/${f}.jpg" alt="${alt}" loading="lazy"><figcaption>${cap} <span>${OS}</span></figcaption></figure>`;

const HTML = `
<div class="lab-hero" data-panel="overview"><div class="lab-in">
 <div class="lab-copy">
  <h1>Voice production lab</h1>
  <p>Every voice needs three things. The lungs give the <b class="c-power">power</b>. The vocal folds turn it into a buzz, the <b class="c-source">source</b>. The throat, mouth and nose shape that buzz, the <b class="c-filter">filter</b>.</p>
  <div class="lab-row">${speakers()}<span class="pl-seg" role="group" aria-label="Vowel">${['i', 'ɑ', 'u'].map(v => `<button data-vow="${v}" aria-pressed="false">/${v}/</button>`).join('')}</span></div>
  <button class="pl-hear lab-play" data-hear="hero" aria-pressed="false">Hear this voice</button>
  <h2 class="lab-q">Now take one part away</h2>
  <div class="lab-cut" role="group" aria-label="Take one part away"><button data-off="" aria-pressed="true">Nothing</button><button data-off="power" aria-pressed="false">Lung pressure</button><button data-off="source" aria-pressed="false">Fold vibration</button><button data-off="filter" aria-pressed="false">Vocal tract</button></div>
  <p class="lab-say" id="lab-say" aria-live="polite"></p>
 </div>
 <canvas id="lab-hero" role="img" aria-label="Head and chest. Air rises from the lungs, the vocal folds chop it into pulses, and the vocal tract shapes the sound. Three graphs show the pressure, the airflow and the sound."></canvas>
</div></div>
<nav class="lab-tabs" aria-label="Parts of the lab"><div class="wrap lab-top">${GROUPS.map(([k, n]) => `<button data-group="${k}">${n}</button>`).join('')}</div>${GROUPS.filter(g => g[2].length > 1).map(g => `<div class="wrap lab-sub" data-of="${g[0]}" role="group" aria-label="${g[1]}" hidden>${g[2].map(([k, n]) => `<button data-tab="${k}">${n}</button>`).join('')}</div>`).join('')}</nav>
<div class="wrap">
 <p class="lab-lock">Hidden from students. Only instructor accounts can open this page. <a href="#instructor">Back to the dashboard</a></p>

 <div data-panel="overview">
  <section class="pl-sec"><h2>Two halves of the lab</h2>
   <div class="lab-halves">
    <div><h3>How voice works</h3><p>Take the voice apart and see what each part does.</p><ul>
     <li><button class="lab-link" data-tab="larynx">3D larynx</button><span>cartilages, muscles and nerves that move</span></li><li><button class="lab-link" data-tab="power">Power</button><span>breath and pressure</span></li><li><button class="lab-link" data-tab="source">Source</button><span>vocal fold vibration</span></li><li><button class="lab-link" data-tab="filter">Filter</button><span>throat, mouth and nose</span></li></ul></div>
    <div><h3>Assessment</h3><p>Find out which part is failing, one test at a time.</p><ul>
     <li><button class="lab-link" data-tab="assess">All tests together</button><span>one voice on every instrument</span></li><li><button class="lab-link" data-tab="examine">Endoscopy</button><span>mirror, rigid, flexible through the nose, stroboscopy</span></li><li><button class="lab-link" data-tab="acoustics">Acoustics</button><span>F0, jitter, shimmer, HNR, CPPS</span></li><li><button class="lab-link" data-tab="aero">Aerodynamics</button><span>pressure, airflow, phonation time</span></li><li><button class="lab-link" data-tab="egg">EGG</button><span>contact between the folds</span></li><li><button class="lab-link" data-tab="emg">EMG</button><span>muscles and their nerves</span></li></ul></div>
   </div>
  </section>
  <section class="pl-sec"><h2>One question for every patient</h2>
   <p>Which part is failing? The same complaint, such as a weak voice, can start in any of the three. The tests, and the treatment, follow from the answer.</p>
   <div class="im-scroll"><table class="im-tab lab-three"><thead><tr><th></th><th><button data-tab="power" class="b-power">Power</button></th><th><button data-tab="source" class="b-source">Source</button></th><th><button data-tab="filter" class="b-filter">Filter</button></th></tr></thead><tbody>
    <tr><th>Where</th><td>Lungs, rib cage, diaphragm and abdomen</td><td>Vocal folds in the larynx</td><td>Throat, mouth and nose, from the folds to the lips</td></tr>
    <tr><th>What it makes</th><td>Steady air pressure under the folds</td><td>Pulses of air, heard as a buzz with many harmonics</td><td>Peaks and valleys that give each vowel its sound</td></tr>
    <tr><th>You mainly hear it as</th><td>Loudness and length of phrase</td><td>Pitch, and breathy, rough or strained quality</td><td>Vowel identity and resonance: nasal, muffled, bright</td></tr>
    <tr><th>You measure it with</th><td>Estimated subglottal pressure, airflow, phonation time, spirometry. <button class="lab-link" data-tab="aero">Aerodynamics</button></td><td>Laryngoscopy with stroboscopy, F0, CPP, electroglottography. <button class="lab-link" data-tab="examine">Endoscopy</button> · <button class="lab-link" data-tab="acoustics">Acoustics</button> · <button class="lab-link" data-tab="egg">EGG</button></td><td>Formants, nasometry, oral examination, nasal endoscopy</td></tr>
    <tr><th>When it fails</th><td>Soft voice, short phrases, breaths in the wrong place</td><td>Hoarseness, wrong pitch, voice breaks, no voice</td><td>Hypernasal, hyponasal or muffled speech</td></tr>
   </tbody></table></div>
  </section>
  <section class="pl-sec"><h2>Where the simple model stops</h2>
   <p>In the classic source–filter theory of Fant (1960), the filter shapes the source but does not change it. That is a good first step and it is how this lab computes the sound. In real voices the parts also act on each other:</p>
   <ul class="lab-list"><li><b>Filter on source.</b> The air column above the folds can lower the pressure they need to start and make the airflow pulses sharper (Titze, 2008). Straw exercises use this. <button class="lab-link" data-tab="filter">See it in Filter</button></li>
   <li><b>Source on power.</b> Folds that leak empty the lungs quickly. The patient runs out of breath although the lungs are healthy. <button class="lab-link" data-tab="power">Try it in Power</button></li>
   <li><b>Power on source.</b> More pressure makes the voice louder, and it also raises the pitch a little unless the speaker corrects it (Zhang, 2016).</li></ul></section>
 </div>

 <div data-panel="larynx" id="lab-larynx" hidden></div>
 <div data-panel="power" id="lab-power" hidden></div>

 <div data-panel="source" hidden>
 <section class="pl-sec first" aria-labelledby="pl-h1"><h2 id="pl-h1">Source: how air makes the folds vibrate</h2>
  <p>A model of the two folds is being solved as you watch. Both pictures and the sound come from it, so everything answers to the controls.</p>
  <div class="pl-stage">
   <div class="pl-bar im-top">${speakers()}<span class="sp"></span><button id="pl-run">Pause</button>
    <span class="pl-seg" role="group" aria-label="Speed of the picture"><button data-speed="1.7" aria-pressed="false">Slower</button><button data-speed="3.4" aria-pressed="true">Slow</button><button data-speed="9" aria-pressed="false">Faster</button></span></div>
   <div class="pl-views">
    <figure><canvas id="pl-front" role="img" aria-label="Front view of the two vocal folds vibrating, with air rising from below"></canvas><figcaption>Cut from the front</figcaption></figure>
    <figure class="lab-eye"><div><canvas id="lab-gl" role="img" aria-label="Endoscopic view of the vocal folds moving with the model"></canvas></div><figcaption>Through the endoscope<span>A real larynx, moved by the model. Back is up.</span></figcaption></figure>
   </div>
   <div class="lab-2"><canvas id="pl-area" role="img" aria-label="Glottal opening over time"></canvas><canvas id="lab-src" role="img" aria-label="Harmonics made by the folds"></canvas></div>
   <div class="pl-bar">
    <button class="pl-hear" data-hear="folds" aria-pressed="false">Hear this voice</button>
    <span class="pl-seg" role="group" aria-label="Where to listen"><button data-mouth="0" aria-pressed="false">At the folds</button><button data-mouth="1" aria-pressed="true">At the lips</button></span>
    <span class="pl-key"><span><i style="background:${INK.air}"></i>Push of the air</span><span><i style="background:${INK.recoil}"></i>Elastic recoil</span><span>Sideways movement is enlarged.</span></span>
   </div>
  </div>
  <ol class="pl-phases">${PHASES.map((p, i) => `<li><button data-phase="${i}"><b>${p[0]}</b><span><em>Air:</em> ${p[1]}</span><span><em>Tissue:</em> ${p[2]}</span></button></li>`).join('')}</ol>
  <p class="small mut" style="margin:8px 0 0">Choose a step to stop the folds there.</p>
  <div class="pl-ctl">
   <div><h3>Change the voice</h3>
    <div class="pl-chips" role="group" aria-label="Examples">${Object.keys(PRE).map(k => `<button data-pre="${k}" aria-pressed="${k === 'easy'}">${PRE[k][0]}</button>`).join('')}</div>
    <div class="pl-k k-power"><label for="pl-ps">Lung pressure <output id="pl-ps-o"></output></label><input type="range" id="pl-ps" min="1" max="20" step=".25"><small><span>Gentle breath</span><span>Strong breath</span></small></div>
    <div class="pl-k"><label for="pl-q">Fold tension <output id="pl-q-o"></output></label><input type="range" id="pl-q" min=".6" max="2.2" step=".02"><small><span>Slack, low pitch</span><span>Tense, high pitch</span></small></div>
    <div class="pl-k"><label for="pl-gap">Closure at rest <output id="pl-gap-o"></output></label><input type="range" id="pl-gap" min="-.03" max=".2" step=".005"><small><span>Pressed together</span><span>Held apart</span></small></div>
    <div class="pl-k"><label for="pl-asym">Right fold tension <output id="pl-asym-o"></output></label><input type="range" id="pl-asym" min=".4" max="1" step=".01"><small><span>Much slacker than the left</span><span>Same as the left</span></small></div>
   </div>
   <div><h3>What happens</h3><p class="pl-say" id="pl-say" aria-live="polite"></p>
    <dl class="pl-num"><div><dt>Fundamental frequency</dt><dd id="pl-f0"></dd></div><div><dt>Closed part of the cycle</dt><dd id="pl-cq"></dd></div><div><dt>Average airflow</dt><dd id="pl-flow"></dd></div><div><dt>Pressure needed to vibrate</dt><dd id="pl-ptp"></dd></div></dl><p class="small mut">Model values. They show the direction of change and are not patient norms.</p></div>
  </div>
 </section>
 <section class="pl-sec"><h2>The muscles that set the source</h2>
  <p>The brain does not move the folds hundreds of times each second. It sets their length, tension and position, and the air does the rest. Choose a muscle and watch the folds above change.</p>
  <div class="lab-mus"><div class="lab-muslist" role="group" aria-label="Muscles">${Object.keys(MUS).map(k => `<button data-mus="${k}" aria-pressed="false"><b>${MUS[k][0]}</b><span>${MUS[k][1]}</span></button>`).join('')}</div>
  <div><p class="pl-say" id="lab-mus" aria-live="polite">Pick a muscle to start.</p>
   <div class="im-pics lab-real"><figure><img src="imaging/breathing.jpg" alt="Vocal folds apart during breathing" loading="lazy"><figcaption>Breathing: the PCA holds the folds apart. <span>melvil, CC BY-SA 4.0, <a href="https://commons.wikimedia.org/wiki/File:Vocal_folds-201611.jpg" target="_blank" rel="noopener">Wikimedia Commons</a></span></figcaption></figure><figure><img src="imaging/voicing.jpg" alt="Vocal folds together during voice" loading="lazy"><figcaption>Voice: the LCA and IA bring them together. <span>melvil, CC BY-SA 4.0, <a href="https://commons.wikimedia.org/wiki/File:Vocal_folds-speaking_201611.jpg" target="_blank" rel="noopener">Wikimedia Commons</a></span></figcaption></figure></div></div></div>
  <div class="lab-plates two">${plate('larynx-front', 'Labelled front view of the larynx', '<b>From the front.</b> You can feel the laryngeal prominence and the space below it, where the cricothyroid works.')}${plate('larynx-side', 'Labelled view of the inside of the larynx from the right', '<b>From the side, opened.</b> The vocal fold runs from the thyroid cartilage in front to the arytenoid at the back.')}</div>
 </section>
 <section class="pl-sec"><h2>Try it</h2>
  <ul class="pl-try">
   <li data-try="ptp"><b>Find the threshold</b><span>From Comfortable, lower the lung pressure until the voice just stops.</span><span class="why">Below this pressure the air gives the folds less energy than they lose, so the vibration dies.</span></li>
   <li data-try="tense"><b>Raise the pitch by an octave</b><span>Double the starting pitch while the folds still vibrate.</span><span class="why">Tension raises the pitch, and the pressure needed to vibrate rises with it.</span></li>
   <li data-try="leak"><b>Make it breathy</b><span>Keep the folds vibrating, but never let them close.</span><span class="why">With no closed phase, air leaks all the time. The upper harmonics also get weaker.</span></li>
  </ul>
  <details class="pl-more"><summary>Why does the vibration keep going?</summary>
   <p>Suction from the Bernoulli effect is not enough on its own. A force that is the same on the way out and on the way in gives the folds nothing on balance. The folds must receive more push while they open than pull while they close.</p>
   <p>The delay between the lower and upper edges does this. While the folds open, the gap is convergent and the pressure on the tissue is high. While they close, it is divergent and the pressure is low. Each cycle therefore gains a little energy from the air, enough to replace what the tissue loses.</p></details>
 </section>
 <section class="pl-sec"><h2>How you examine the source</h2>
 ${exam([['Laryngoscopy and stroboscopy', 'Pass the scope, ask for sniff and a held /i/, then switch on the strobe. <button class="lab-link" data-tab="examine">Open Endoscopy</button>', 'The folds, their edges, and slow motion of the vibration.', 'Movement, closure, amplitude, mucosal wave, symmetry and regularity.'],
  ['Acoustic recording', 'Record a held /a/ and a read passage at a fixed microphone distance in a quiet room. <button class="lab-link" data-tab="acoustics">Open Acoustics</button>', 'A waveform and spectrogram, with F0, intensity and cepstral peak (CPP).', 'Pitch and its range, loudness, and overall quality. A low CPP goes with a more disordered voice.'],
  ['Electroglottography', 'Place two electrodes on the neck over the thyroid cartilage and ask for a held vowel. <button class="lab-link" data-tab="egg">Open EGG</button>', 'A curve that rises as the folds touch.', 'How long the folds stay in contact in each cycle.'],
  ['Listening', 'Rate a held vowel, sentences and conversation with CAPE-V or GRBAS.', 'Your ratings on each scale.', 'Roughness, breathiness, strain, pitch and loudness.']])}
 </section>
 </div>

 <div data-panel="filter" hidden>
 <section class="pl-sec first" aria-labelledby="pl-h2"><h2 id="pl-h2">Filter: how the buzz becomes a vowel</h2>
  <p>Drag the tongue, change the lips, and listen to the same buzz turn into different vowels.</p>
  <div class="pl-stage">
   <div class="pl-bar im-top">${speakers()}<button class="pl-hear" data-hear="vowel" aria-pressed="false">Hear this vowel</button><button id="pl-glide">Glide from /i/ to /u/ to /ɑ/</button></div>
   <div class="pl-two">
    <canvas id="pl-tract" role="img" aria-label="Side view of the vocal tract. Drag the tongue to change the vowel, or use the sliders below."></canvas>
    <div class="pl-side"><figure><figcaption>Where this vowel sits <span id="pl-near"></span></figcaption><canvas id="pl-chart" role="img" aria-label="Vowel chart of the first and second formants"></canvas></figure></div>
   </div>
   <canvas id="lab-sum" role="img" aria-label="Three spectra: the buzz of the folds, the filter of the tract, and the voice at the lips"></canvas>
  </div>
  <div class="pl-vow" role="group" aria-label="Vowels">${Object.keys(VOW).map(v => `<button data-vow="${v}" aria-pressed="false"><b>${v}</b><span>${VOW[v][0]}</span></button>`).join('')}</div>
  <div class="pl-ctl" style="margin-top:0">
   <div><h3>Shape the tract</h3>
    <div class="pl-k k-filter"><label for="pl-place">Tongue position <output id="pl-place-o"></output></label><input type="range" id="pl-place" min="2" max="13.6" step=".05"><small><span>Low in the throat</span><span>Front of the mouth</span></small></div>
    <div class="pl-k k-filter"><label for="pl-rise">Tongue closeness <output id="pl-rise-o"></output></label><input type="range" id="pl-rise" min="0" max="1" step=".01"><small><span>Relaxed</span><span>Close to the wall</span></small></div>
    <div class="pl-k k-filter"><label for="pl-lips">Lips <output id="pl-lips-o"></output></label><input type="range" id="pl-lips" min=".04" max="1" step=".01"><small><span>Rounded, forward</span><span>Open, spread</span></small></div>
    <div class="pl-k"><label for="pl-q2">Fold tension <output id="pl-q2-o"></output></label><input type="range" id="pl-q2" min=".6" max="2.2" step=".02"><small><span>Low pitch</span><span>High pitch</span></small></div>
   </div>
   <div><h3>What to notice</h3><ul class="pl-rules">
     <li><b>Tongue forward raises F2.</b>Compare /i/ with /u/.</li>
     <li><b>A lower tongue and a wider mouth raise F1.</b>Compare /i/ with /æ/.</li>
     <li><b>Pitch does not change the vowel.</b>Move the tension: the lines spread out, but the peaks stay in place.</li>
     <li><b>A shorter tract moves every formant up.</b>Switch from man to child: the whole vowel chart shifts.</li></ul></div>
  </div>
 </section>
 <section class="pl-sec"><h2>How the filter helps the source</h2>
  <p>Air in a long, narrow tube is hard to start and hard to stop. This inertance pushes back on the folds at the right moment and helps them vibrate. Straws and lip trills raise it.</p>
  <div class="lab-bars" id="lab-inert"></div>
  <p class="im-note">Inertance is calculated from the tube shapes in this lab (air density × length ÷ area) and shown relative to /ɑ/. In ten excised dog larynges, adding a model vocal tract lowered the average pressure needed to start vibration from 8.2 to 7.0 cmH₂O (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3644327" target="_blank" rel="noopener">Smith et al., 2013</a>). The sound in this lab does not include this effect.</p>
 </section>
 <section class="pl-sec"><h2>How you examine the filter</h2>
 ${exam([['Nose pinch', 'Ask for a sentence with no nasal sounds, then repeat it with the nostrils closed.', 'Fingers on the nostrils and, if air escapes, a mirror that fogs under the nose.', 'If the sound changes, air is leaking through the nose. Think of a palate that does not close.'],
  ['Oral examination', 'Look at rest and on a repeated “ah”.', 'Lift of the palate, tonsil size, tongue shape and movement.', 'Anything that narrows, blocks or leaks along the tract.'],
  ['Nasometry', 'Fit the headset. The patient reads one passage with nasal sounds and one without.', 'Nasalance: the share of sound that comes from the nose.', 'Hypernasal or hyponasal resonance, compared with norms for the same language and passage.'],
  ['Nasal endoscopy', 'Rest the scope above the palate and test speech sounds. <button class="lab-link" data-tab="examine">Open Endoscopy</button>', 'The palate and throat walls during speech.', 'The size and shape of any gap.'],
  ['Formant analysis', 'Record vowels and mark F1 and F2 on the spectrogram.', 'Dark bands that move with the tongue and lips.', 'Vowel space, and change after treatment.']])}
 ${plate('head', 'Labelled side section of the nose, mouth, throat and larynx', 'The filter runs from the vocal folds to the lips and nostrils.')}
 </section>
 </div>

 <div data-panel="examine" hidden><section class="pl-sec first" id="pl-imaging"></section></div>
 ${['assess', 'acoustics', 'aero', 'egg', 'emg'].map(k => `<div data-panel="${k}" id="lab-${k}" hidden></div>`).join('')}
 <div data-panel="problem" id="lab-problem" hidden></div>

 <details class="pl-more" style="margin-top:56px"><summary>About these models, pictures and sources</summary>
  <ul><li>Folds: the simplified two-mass model of Steinecke and Herzel (1995), with their standard values. Tension scales stiffness up and mass down.</li>
  <li>Man, woman and child: the same fold model runs faster and passes less air, and the tract is shorter. The starting values are estimates: F0 of 120, 200 and 280 Hz, tract of about 17, 14.5 and 11.5 cm, and vital capacity of 4.8, 3.5 and 1.4 L. The scaling follows Titze (1989). The child is about 5 to 7 years old.</li>
  <li>Vocal tract: a tube in short sections whose width follows the tongue and lips you see. Vowel targets are the men’s averages of Peterson and Barney (1952), scaled by tract length for the others. The nose and the teeth are left out, so nasal voices cannot be simulated here.</li>
  <li>The body figures come from OpenStax. In the moving figures the labels were removed and the parts were separated and recoloured. These changed versions keep the same licence, CC BY-NC-SA 4.0. The larynx picture is by James P. Thomas, CC BY 3.0, adapted.</li></ul>
  <p class="small mut">Fant, G. (1960). <i>Acoustic theory of speech production</i>. Mouton. · van den Berg, J. (1958). Myoelastic-aerodynamic theory of voice production. <i>J Speech Hear Res, 1</i>, 227–244. · Titze, I. R. (1980). Comments on the myoelastic-aerodynamic theory of phonation. <i>J Speech Hear Res, 23</i>, 495–510. · Titze, I. R. (1989). Physiologic and acoustic differences between male and female voices. <i>J Acoust Soc Am, 85</i>, 1699–1707. · Titze, I. R. (2008). Nonlinear source–filter coupling in phonation: Theory. <i>J Acoust Soc Am, 123</i>, 2733–2749. · Zhang, Z. (2016). Mechanics of human voice production and control. <i>J Acoust Soc Am, 140</i>, 2614–2635. · Smith, B. L., et al. (2013). Nonlinear source-filter coupling due to the addition of a simplified vocal tract model for excised larynx experiments. <i>J Voice, 27</i>, 261–266. · Steinecke, I., &amp; Herzel, H. (1995). Bifurcations in an asymmetric vocal-fold model. <i>J Acoust Soc Am, 97</i>, 1874–1884. · Peterson, G. E., &amp; Barney, H. L. (1952). Control methods used in a study of the vowels. <i>J Acoust Soc Am, 24</i>, 175–184.</p></details>
</div>`;

let host, ready = false, live = false, raf = 0, tab = 'overview', spk = 'man', off = '';
const P = { ps: 8, q: 1, gap: .05, asym: 1 }, T = { place: 4.51, rise: .87, lips: 1, scale: 1 }, aim = { place: 4.51, rise: .87, lips: 1 };
let info = null, ptpNow = 2.6, running = true, speed = 3.4, stopAt = -1, hist = [], simT = 0, phase = 0, seen = new Set(), glide = 0, peak = 0, a2was = 0, rising = false;
const F = new M.Folds();
const voice = (o = {}) => ({ ...P, rate: SPK[spk].rate, vol: SPK[spk].vol, ...o });

/* ---------- sound: each button names a source of settings, so every part of the lab shares one player ---------- */
let ac = null, node = null, playing = null, mouth = true;
const PLAY = {
  folds: () => ({ folds: voice(), tract: { ...T }, mouth }), vowel: () => ({ folds: voice(), tract: { ...T }, mouth: true }),
  hero: () => ({ folds: voice(off === 'power' ? { ps: .5 } : {}), tract: { ...T }, mouth: off !== 'filter', whisper: off === 'source' })
};
const WORD = { folds: 'Hear this voice', vowel: 'Hear this vowel', hero: 'Hear this voice' };
async function sound(which) {
  if (playing === which) which = null;
  if (which && cp) clip(); playing = which;
  if (which && !node) try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    await ac.resume();
    await ac.audioWorklet.addModule('production-model.js?v=' + V);
    node = new AudioWorkletNode(ac, 'voice-production', { numberOfInputs: 0, outputChannelCount: [1] });
    node.connect(ac.destination);
  } catch (e) { playing = null; node = null; host.querySelectorAll('[data-hear]').forEach(b => { b.textContent = 'Sound is not available in this browser'; b.disabled = true; }); return; }
  if (ac) ac.resume();
  if (which) host.querySelectorAll('audio').forEach(a => a.pause());
  send();
  host.querySelectorAll('[data-hear]').forEach(b => { const on = b.dataset.hear === playing; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Stop the sound' : WORD[b.dataset.hear]; });
}
function send() { if (!node) return; const s = playing && PLAY[playing](); node.port.postMessage(s ? { whisper: false, ...s, on: !s.mute } : { on: false }); }

/* a recorded or computed sound, given as samples. Only one sound plays at a time. onend runs when it stops for any reason */
let cp = null;
async function clip(id, x, sr, o = {}) {
  const was = cp; if (cp) { cp = null; try { was.src.onended = null; was.src.stop(); } catch (e) {} if (was.o.onend) was.o.onend(); }
  if (!id || was && was.id === id && !o.force) return false;
  if (playing) sound(playing); host.querySelectorAll('audio').forEach(a => a.pause());
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); await ac.resume();
    const b = ac.createBuffer(1, x.length, sr); b.copyToChannel(x, 0); const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; src.loop = !!o.loop; g.gain.value = o.gain || 1; src.connect(g).connect(ac.destination);
    const me = cp = { id, src, o, t0: ac.currentTime + .03, len: x.length / sr }; src.start(me.t0, o.from || 0); src.onended = () => { if (cp === me) { cp = null; if (o.onend) o.onend(); } }; return true;
  } catch (e) { cp = null; if (o.onend) o.onend(); return false; }
}
/* seconds into the clip, or -1 */
const clipAt = id => { if (!cp || id && cp.id !== id) return -1; const t = Math.max(0, ac.currentTime - cp.t0) + (cp.o.from || 0); return cp.o.loop ? t % cp.len : t; };
async function decode(url) { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const b = await ac.decodeAudioData(await (await fetch(url)).arrayBuffer()); return { x: Float32Array.from(b.getChannelData(0)), sr: b.sampleRate }; }
const audio = () => (ac = ac || new (window.AudioContext || window.webkitAudioContext)());

/* ---------- the shared voice: numbers and words ---------- */
/* start the picture again from a settled vibration, with a clean trace */
function renew() { F.set(P); F.reset(); for (let i = 0; i < 9000; i++) F.step(.02); hist = []; a2was = F.a2; rising = false; peak = simT; }
let later = 0, SIG = null, HS = [], HERO = null;
function folds(from) {
  F.set(P);
  for (const k of ['ps', 'q', 'gap', 'asym']) if (from !== k) $('pl-' + k).value = P[k];
  if (from !== 'q2') $('pl-q2').value = P.q;
  $('pl-ps-o').textContent = P.ps.toFixed(1) + ' cmH₂O';
  $('pl-gap-o').textContent = P.gap < .015 ? 'pressed' : P.gap < .08 ? 'just touching' : 'apart';
  $('pl-asym-o').textContent = Math.round(P.asym * 100) + '% of the left';
  send(); clearTimeout(later); later = setTimeout(measure, 60);
}
function signals() {
  SIG = M.render(voice(), T, 60); HS = SIG.vib ? M.harmonics(SIG.flow, SIG.cycles, Math.floor(5000 / SIG.f0)) : [];
  HERO = off === 'power' ? M.render(voice({ ps: .5 }), T, 60) : off === 'source' ? M.render(voice({ whisper: true }), T, 60) : SIG;
}
function measure() {
  info = M.settle(voice()); const ptp = M.threshold(P); ptpNow = ptp; signals();
  const hz = info.vib ? Math.round(info.f0) + ' Hz' : 'none', base = SPK[spk].rate * 136.2;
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
  if (info.vib && info.f0 >= base * 1.95) did('tense');
  if (info.vib && info.closed < .01 && info.min > .003 && P.q < 1.5) did('leak');
  const g = new M.Folds(); g.set(P); seen = new Set();
  for (let i = 0; i < 16000; i++) { g.step(.02); if (i > 11000 && info.vib) seen.add(phaseOf(g)); }
  host.querySelectorAll('[data-phase]').forEach(b => { b.disabled = !seen.has(+b.dataset.phase); });
  if (stopAt >= 0 && !seen.has(stopAt)) stopAt = -1;
  if (info.vib && [1, 3, 5, 7].every(i => Math.abs(F.s[i]) < .004) && running) renew();
  if (!running && !info.vib) run(true);
  heroSay();
}
function heroSay() {
  $('lab-say').textContent = off === 'power' ? 'No pressure, no voice. The folds are ready and the mouth is shaped, but nothing sets them in motion.'
    : off === 'source' ? 'Air rushes through, but the folds do not vibrate. The vowel is still clear, because the filter also shapes noise. This is a whisper.'
    : off === 'filter' ? 'The buzz straight from the folds. It has pitch, but you cannot tell which vowel it is.'
    : info && info.vib ? `All three are working: ${P.ps.toFixed(0)} cmH₂O of pressure, folds at ${Math.round(info.f0)} Hz, and the tract shaped for a vowel.` : 'The folds are not vibrating. Go to Source and choose Comfortable.';
}
function setSpeaker(k) { spk = k; T.scale = SPK[k].scale; key = ''; trail = []; tune(); press('spk', k); folds(); inert(); for (const [, m] of MODS) if (window[m] && window[m].speaker) window[m].speaker(k); }
const press = (k, v) => host.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === v));
const phaseOf = f => f.a1 <= 0 && f.a2 <= 0 ? 0 : f.a2 <= 0 ? 1 : f.a1 <= 0 ? 4 : f.a1 >= f.a2 ? 2 : 3;
function run(on) { running = on; if (on) stopAt = -1; $('pl-run').textContent = on ? 'Pause' : 'Play'; }

/* ---------- canvases ---------- */
const boards = [];
function board(id, draw) {
  const c = $(id), g = c.getContext('2d'), b = { c, g, draw, w: 0, h: 0, on: true };
  new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1); b.w = c.clientWidth; b.h = c.clientHeight; if (!b.w) return; c.width = b.w * d; c.height = b.h * d; g.setTransform(d, 0, 0, d, 0, 0); paint(b, 0); }).observe(c);
  new IntersectionObserver(([e]) => { b.on = e.isIntersecting; }).observe(c);
  boards.push(b); return b;
}
const paint = (b, dt) => { if (b.w && b.h) { b.g.clearRect(0, 0, b.w, b.h); b.g.save(); b.draw(b.g, b.w, b.h, dt); b.g.restore(); } };
/* the long wording where it fits, the short unit where it does not */
const fit = (g, s, w) => { g.font = '500 15px Inter, sans-serif'; return g.measureText(s).width > w ? s.replace(' pulses a second', ' Hz').replace('noise, no pulses', 'noise') : s; };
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

/* ---------- the body figure, in three separate layers so that each part can be lit or dimmed ---------- */
const BODY = {}; let tint = null, chest = null;
for (const n of ['body', 'power', 'source', 'filter']) { BODY[n] = new Image(); BODY[n].src = `stages/psf-${n}.webp`; }
const okay = im => im.complete && im.naturalWidth;
/* s: size, (x, y): where the picture's corner goes, breath: 0 to 1, lit: opacity of each part */
function body(g, x, y, s, breath = 0, lit = {}) {
  if (!okay(BODY.body)) return;
  if (!tint) { tint = document.createElement('canvas'); tint.width = 1000; tint.height = 1500; const q = tint.getContext('2d'); q.drawImage(BODY.body, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = C.body; q.fillRect(0, 0, 1000, 1500); }
  g.drawImage(tint, x, y, 1000 * s, 1500 * s);
  const A = n => { const a = lit[n]; g.globalAlpha = a === undefined ? 1 : a; };
  if (okay(BODY.power)) { const G = g, d = Math.min(2, devicePixelRatio || 1), W = Math.ceil(1100 * s * d), HH = Math.ceil(1640 * s * d); chest = chest || document.createElement('canvas'); if (chest.width !== W || chest.height !== HH) { chest.width = W; chest.height = HH; }
    g = chest.getContext('2d'); g.setTransform(d, 0, 0, d, 50 * s * d, 0); g.clearRect(-50 * s, 0, 1100 * s, 1640 * s); const x0 = x, y0 = y; x = y = 0; // the chest is stretched down and out as the lungs fill
    const top = 700, end = 1500, n = 100, k = breath * .085, wide = 1 + breath * .055, mid = 520; let dy = top;
    g.drawImage(BODY.power, 0, 600, 1000, 100, x, y + 600 * s, 1000 * s, 100 * s);
    for (let i = 0; i < n; i++) { const sy = top + i * (end - top) / n, sh = (end - top) / n, u = i / n, st = 1 + k * (u < .82 ? 1 : 0), wd = 1 + (wide - 1) * Math.min(1, u * 3); g.drawImage(BODY.power, 0, sy, 1000, sh, x + (mid - mid * wd) * s, y + dy * s, 1000 * wd * s, sh * st * s + .7); dy += sh * st; }
    g = G; x = x0; y = y0; A('power'); g.drawImage(chest, x - 50 * s, y, 1100 * s, 1640 * s); }
  if (okay(BODY.source)) { A('source'); g.drawImage(BODY.source, x, y, 1000 * s, 1500 * s); }
  if (okay(BODY.filter)) { A('filter'); g.drawImage(BODY.filter, x, y, 1000 * s, 1500 * s); }
  g.globalAlpha = 1;
}
const track = (p, u) => { const n = p.length - 1, v = clamp(u) * n, i = Math.min(n - 1, Math.floor(v)), t = v - i; return [lerp(p[i][0], p[i + 1][0], t), lerp(p[i][1], p[i + 1][1], t)]; };
const LOW = [[540, 935], [519, 840], [512, 760], [503, 690], [494, 640], [482, 600]], HIGH = [[482, 600], [476, 545], [482, 470], [474, 400], [440, 366], [370, 357], [300, 364], [254, 388], [222, 408]];
/* a graph line that scrolls through a looped stretch of signal */
function scroll(g, buf, sr, x, y, w, h, t, ms, col, lw = 2.6) {
  if (!buf || !buf.length) return; let mx = 1e-9, mn = 1e9; for (const v of buf) { if (v > mx) mx = v; if (v < mn) mn = v; }
  const n = Math.round(ms / 1000 * sr), from = Math.floor(t * sr) % buf.length, zero = mn >= 0; if (zero) mn = 0; const top = Math.max(mx - mn, 1e-4);
  g.beginPath(); for (let i = 0; i <= w; i += 1) { const v = buf[(from + Math.floor(i / w * n)) % buf.length], Y = y + h - (v - mn) / top * h; i ? g.lineTo(x + i, Y) : g.moveTo(x, Y); }
  g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke();
}
let tt = 0, zones = [];
const mist = Array.from({ length: 46 }, (_, i) => ({ u: i / 46, z: Math.random() * 2 - 1 }));
function hero(g, w, h, dt) {
  tt += dt; const small = w < 560, s = small ? Math.min(h / 1360, w * .5 / 760) : h / 1330, x = small ? -120 * s : 10 - 60 * s, y = small ? (h - 1330 * s) / 2 - 60 * s : -128 * s;
  const lit = off ? { [off]: .13 } : {}, br = .35 + .25 * Math.sin(tt * .9); body(g, x, y, s, off === 'power' ? .1 : br, lit);
  const X = p => [x + p[0] * s, y + p[1] * s], vib = HERO && HERO.vib, on = off !== 'power';
  // air under the folds, pulses above them
  const per = 1.05, ph = tt / per % 1, puffNow = vib ? Math.max(0, Math.sin(ph * 2 * Math.PI)) : off === 'source' ? .5 : 0;
  for (const d of mist) {
    if (on) { d.u = (d.u + dt * (.10 + .10 * puffNow)) % 1; const p = X(track(LOW, d.u)); g.globalAlpha = 1; g.fillStyle = '#fff'; g.strokeStyle = '#1c6f8c'; g.lineWidth = 1.2; g.beginPath(); g.arc(p[0] + d.z * 11 * s, p[1], Math.max(1.6, 4.6 * s), 0, 7); g.fill(); g.stroke(); }
  }
  g.globalAlpha = 1;
  if (vib) for (let k = 0; k < 4; k++) { const u = (k + ph) / 4, p = X(track(HIGH, u)), q = X(track(HIGH, u + .02)), a = Math.atan2(q[1] - p[1], q[0] - p[0]); g.save(); g.translate(...p); g.rotate(a); g.strokeStyle = off === 'filter' ? C.source : u > .45 ? C.filter : C.source; g.lineWidth = Math.max(2.2, 6 * s); g.lineCap = 'round'; g.beginPath(); g.arc(-22 * s, 0, 27 * s, -.75, .75); g.stroke(); g.restore(); }
  else if (off === 'source') for (let k = 0; k < 40; k++) { const u = (k / 40 + tt * .25) % 1, p = X(track(HIGH, u)); g.fillStyle = C.power; g.globalAlpha = .8; g.beginPath(); g.arc(p[0] + Math.sin(k * 7 + tt * 9) * 9 * s, p[1] + Math.cos(k * 5 + tt * 7) * 9 * s, Math.max(1, 3 * s), 0, 7); g.fill(); } g.globalAlpha = 1;
  const lips = X([205, 412]); if (on) for (let k = 0; k < 4; k++) { const u = (k + ph) / 4; g.globalAlpha = (1 - u) * .9; g.strokeStyle = off === 'filter' ? C.source : off === 'source' ? C.power : C.filter; g.lineWidth = Math.max(2, 5 * s); g.beginPath(); g.arc(lips[0] + 34 * s, lips[1], (52 + u * 130) * s, Math.PI - .42, Math.PI + .42); g.stroke(); } g.globalAlpha = 1;
  if (vib) { const p = X([482, 606]); const r = g.createRadialGradient(...p, 0, ...p, 60 * s); r.addColorStop(0, `rgba(255,255,255,${.75 * puffNow})`); r.addColorStop(1, 'rgba(255,120,90,0)'); g.fillStyle = r; g.beginPath(); g.arc(...p, 60 * s, 0, 7); g.fill(); }
  // graphs, each joined to the part it comes from
  const gx = small ? w * .57 : x + 940 * s, gw = w - gx - (small ? 12 : 26), gh = h * (small ? .13 : .145), T3 = [
    ['filter', 'Filter', off === 'filter' ? 'left out' : `/${nearest() || '…'}/ at the lips`, h * .16, [480, 436]], ['source', 'Source', vib ? Math.round(HERO.f0) + ' pulses a second' : off === 'source' ? 'noise, no pulses' : 'silent', h * .47, [500, 600]], ['power', 'Power', off === 'power' ? '0 cmH₂O' : P.ps.toFixed(0) + ' cmH₂O', h * .785, [690, 1000]]];
  zones = [];
  for (const [k, n, v, cy, o] of T3) {
    const Y = cy - gh / 2, p = X(o), out = off === k; g.globalAlpha = out ? .45 : 1; zones.push([k, gx - 10, Y - 50, gw + 20, gh + 60]);
    g.strokeStyle = C[k]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...p); g.lineTo(gx - (small ? 8 : 26), cy); g.lineTo(gx - (small ? 3 : 10), cy); g.stroke(); g.fillStyle = C[k]; g.beginPath(); g.arc(...p, small ? 3.5 : 5, 0, 7); g.fill();
    g.font = `700 ${small ? 18 : 25}px "Familjen Grotesk", Inter, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = C[k]; g.fillText(n, gx, Y - (small ? 26 : 14)); const tw = g.measureText(n).width; small ? text(g, v, gx, Y - 8, { s: 13, c: '#fff' }) : text(g, fit(g, v, gw - tw - 12), gx + tw + 12, Y - 15, { s: 15, c: '#fff' });
    if (k === 'power') { const H = gh * (off === 'power' ? .025 : clamp(P.ps / 16)), q = g.createLinearGradient(0, Y, 0, Y + gh); q.addColorStop(0, 'rgba(143,211,232,.55)'); q.addColorStop(1, 'rgba(143,211,232,.08)'); g.fillStyle = q; g.fillRect(gx, Y + gh - H, gw, H); g.strokeStyle = C.power; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= gw; i += 2) { const r = vib ? Math.sin((i / gw * 3 - 0 + ph) * 2 * Math.PI) * 1.4 : 0; i ? g.lineTo(gx + i, Y + gh - H + r) : g.moveTo(gx, Y + gh - H + r); } g.stroke();
      if (ptpNow) { const yy = Y + gh - gh * clamp(ptpNow / 16); g.setLineDash([5, 5]); g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(gx, yy); g.lineTo(gx + gw, yy); g.stroke(); g.setLineDash([]); text(g, small ? 'needed' : 'needed to start the folds', gx + gw - 4, yy - 6, { a: 'right', s: 13 }); } }
    else if (HERO) { const buf = k === 'source' ? HERO.flow : off === 'filter' ? HERO.flow : HERO.out; if (off === 'power') { g.strokeStyle = C[k]; g.lineWidth = 2.6; g.beginPath(); g.moveTo(gx, Y + gh * (k === 'source' ? 1 : .5)); g.lineTo(gx + gw, Y + gh * (k === 'source' ? 1 : .5)); g.stroke(); } else scroll(g, buf, HERO.sr, gx, Y, gw, gh, tt * .006, small ? 16 : 24, C[k]); }
    g.globalAlpha = 1;
  }
}

/* front view */
const dots = Array.from({ length: 190 }, () => ({ u: Math.random() * 2 - 1, y: Math.random(), z: Math.random() }));
let puff = 0, weave = null;
/* cross-cut muscle bundles, drawn once and repeated */
function fibres(g) {
  if (weave) return weave; const n = 300, c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'); let z = 7; const rnd = () => (z = z * 16807 % 2147483647) / 2147483647;
  q.fillStyle = '#d9775f'; q.fillRect(0, 0, n, n);
  for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const x = i * 25 + (j % 2) * 12.5 + rnd() * 5, y = j * 25 + rnd() * 5, a = 11 + rnd() * 2.4, b = 10.4 + rnd() * 2.2, t = rnd() * 3, l = rnd() * 9 - 4;
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { if (x + ox < -20 || x + ox > n + 20 || y + oy < -20 || y + oy > n + 20) continue; q.save(); q.translate(x + ox, y + oy); q.rotate(t); const v = q.createRadialGradient(-3, -4, 1, 0, 0, 14); v.addColorStop(0, `hsl(8 62% ${50 + l * .5}%)`); v.addColorStop(1, `hsl(6 62% ${41 + l * .5}%)`); q.fillStyle = v; q.beginPath(); q.moveTo(a, 0); for (let e = 1; e <= 7; e++) { const f = e / 7 * Math.PI * 2, m = 1 - .09 * ((e * 5 + j + i) % 3); q.lineTo(Math.cos(f) * a * m, Math.sin(f) * b * m); } q.closePath(); q.lineJoin = 'round'; q.lineWidth = 3; q.strokeStyle = v; q.stroke(); q.fill(); q.restore(); } }
  return weave = g.createPattern(c, 'repeat');
}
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
  gr.addColorStop(0, `rgba(143,211,232,${.1 + .42 * pa})`); gr.addColorStop(1, `rgba(143,211,232,${.04 + .2 * pa})`);
  g.fillStyle = gr; g.beginPath(); g.moveTo(cx - wall, h); for (let y = h; y > yL; y -= 6) g.lineTo(cx - widthAt(y)[0], y); for (let y = yL; y < h; y += 6) g.lineTo(cx + widthAt(y)[1], y); g.lineTo(cx + wall, h); g.fill();

  // air
  const flow = am * Math.sqrt(P.ps); puff += (flow - puff) * .2;
  for (const d of dots) {
    let y = d.y * h; const [a, b] = widthAt(y), below = y > yL + 4;
    let v = below ? 26 + flow * 520 : y < yU ? 34 + 900 * flow * (.4 + y / h) : 1500 * flow + 60;
    if (below && am <= 0) v = 26 * clamp((y - yL - 26 * d.z * 3) / 60);
    y -= v * dt * S * 1.5;
    if (am <= 0 && y < yL + 10 && y > yU) y = y > (yL + yU) / 2 ? yL + 12 + d.z * 60 * S : yU - 4 - ((d.z * 37) % 1) * 130 * S;
    if (y < -8) { y = h + Math.random() * 70; d.u = Math.random() * 2 - 1; d.z = Math.random(); }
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
    // muscle bundles, cut across
    g.save(); g.beginPath(); const q = line.map(([x, y], i) => [x + 34 * S, y + (i > 7 ? 26 * S : 0)]); curve(g, q.map(X)); g.lineTo(cx + s * far, q[11][1]); g.lineTo(cx + s * far, h); g.closePath(); g.clip();
    g.save(); g.translate(cx + s * edge(2, k) * .7, 0); g.scale(s * S * .62, S * .62); g.fillStyle = fibres(g); g.fillRect(-60, 0, w / S * 1.7, h / S * 1.7); g.restore();
    const deep = g.createLinearGradient(cx + s * 30 * S, 0, cx + s * w / 2, 0); deep.addColorStop(0, 'rgba(60,8,4,0)'); deep.addColorStop(1, 'rgba(60,8,4,.5)'); g.fillStyle = deep; g.fillRect(0, 0, w, h);
    g.restore();
    // false fold above
    g.beginPath(); curve(g, [[cx + s * wall * 1.62, yU - 52 * S], [cx + s * wall * 1.1, yU - 66 * S], [cx + s * wall * .84, yU - 98 * S], [cx + s * wall * .98, yU - 140 * S], [cx + s * wall * 1.3, -10]]); g.lineTo(cx + s * far, -10); g.lineTo(cx + s * far, yU - 45 * S); g.closePath(); { const q = g.createLinearGradient(cx + s * wall * .84, 0, cx + s * wall * 1.9, 0); q.addColorStop(0, '#c9756a'); q.addColorStop(.35, '#a3524a'); q.addColorStop(1, '#6f322e'); g.fillStyle = q; } g.fill(); g.strokeStyle = '#e8a797'; g.lineWidth = 4 * S; g.beginPath(); curve(g, [[cx + s * wall * 1.62, yU - 52 * S], [cx + s * wall * 1.1, yU - 66 * S], [cx + s * wall * .84, yU - 98 * S], [cx + s * wall * .98, yU - 140 * S], [cx + s * wall * 1.3, -10]]); g.stroke(); text(g, 'False fold', s < 0 ? 18 : w - 18, yU - 84 * S, { a: s < 0 ? 'left' : 'right', s: 13.5, w: 600 });
  }
  // forces on the lower edges
  const f = F.forces(), y = yL + 2 * S, ref = 150 * S / .0046;
  for (const k of [1, 0]) { const s = k ? -1 : 1, x = cx + s * (edge(0, k) + 34 * S); arrow(g, x, y - 13 * S, s * clamp(f.air * ref, 0, 150 * S), INK.air, 7 * S); arrow(g, cx + s * (edge(0, k) + 34 * S + (f.spring < 0 ? clamp(-f.spring * ref, 0, 150 * S) : 0)), y + 15 * S, s * clamp(f.spring * ref, -150 * S, 150 * S), INK.recoil, 7 * S); }
  text(g, 'Right fold', 18, h - 18, { w: 600 }); text(g, 'Left fold', w - 18, h - 18, { w: 600, a: 'right' });
  g.font = '600 14px Inter, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#1b3a43'; g.strokeText('Air from the lungs', cx, h - 14); text(g, 'Air from the lungs', cx, h - 14, { a: 'center', w: 600 });
}
const M_L = 1.4;

/* ---------- the endoscopic view: a real larynx picture moved by the same model ---------- */
let gl = null;
function eye() {
  if (!gl || !gl.ready()) return; const c = $('lab-gl'); if (!c.clientWidth) return;
  const s = F.s, K = 333, g = Math.max(-.01, P.gap) / 2.8, vib = info && info.vib, ph = vib ? clamp((simT - peak) / (1000 / (info.f0 / SPK[spk].rate))) : 0;
  gl.draw({ tex: 'b', Z: 285, C: [666, 345], size: Math.round(clamp(c.clientWidth * Math.min(2, devicePixelRatio || 1), 280, 760) / 20) * 20, ab: [0, 0], bow: [0, 0], amp: [1, 1], wav: [1, 1], mem: vib ? 1 : 0, pg: 1, gain: 1.05, dark: 0, soft: -.4, time: 3, fv: 0, ap: 0, red: 0, cover: 0, lesions: [], samples: [[(g + s[6]) * K, (g + s[2]) * K, (g + s[4]) * K, (g + s[0]) * K, ph]] });
}

/* opening over time */
function area(g, w, h) {
  const span = 34, x = t => w - 24 - (simT - t) / span * (w - 24), y = a => h - 22 - clamp(a / .28) * (h - 54);
  g.fillStyle = '#ffffff12'; let a = null;
  for (const p of hist) { if (p[1] <= 0 && a === null) a = p[0]; if ((p[1] > 0 || p === hist[hist.length - 1]) && a !== null) { g.fillRect(x(a), 34, x(p[0]) - x(a), h - 56); a = null; } }
  g.beginPath(); hist.forEach((p, i) => i ? g.lineTo(x(p[0]), y(p[1])) : g.moveTo(x(p[0]), y(p[1]))); g.strokeStyle = C.source; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
  if (hist.length) { const p = hist[hist.length - 1]; g.beginPath(); g.arc(x(p[0]), y(p[1]), 6, 0, 7); g.fillStyle = '#fff'; g.fill(); }
  text(g, 'Opening between the folds', 20, 24, { w: 600, s: 15 }); text(g, 'Shaded: closed', w - 20, 24, { a: 'right', s: 13.5, c: C.quiet });
}

/* a spectrum as bars: x in Hz, values in dB */
function lines(g, x, y, w, h, top, max, vals, col, f0) { g.strokeStyle = col; g.lineWidth = Math.max(2, Math.min(4, w / 110)); g.lineCap = 'butt'; vals.forEach((v, i) => { const f = (i + 1) * f0; if (f > max) return; const H = clamp((v - top + 60) / 60) * h; if (H < 1) return; const X = x + f / max * w; g.beginPath(); g.moveTo(X, y + h); g.lineTo(X, y + h - H); g.stroke(); }); }
function buzz(g, w, h) {
  text(g, 'Harmonics made by the folds', 20, 24, { w: 600, s: 15 });
  if (!HS.length) { text(g, 'No vibration, no harmonics', w / 2, h / 2 + 12, { a: 'center', c: C.quiet }); return; }
  lines(g, 20, 40, w - 40, h - 66, -8, 5000, HS, C.source, SIG.f0);
  text(g, '0', 20, h - 8, { s: 13, c: C.quiet }); text(g, '5000 Hz', w - 20, h - 8, { s: 13, c: C.quiet, a: 'right' });
}
/* source, filter and their product, side by side */
function sum(g, w, h) {
  const tall = w < 640, n = 3, gap = tall ? 12 : 44, W = tall ? w - 40 : (w - 40 - gap * 2) / n, H = tall ? (h - 30) / 3 - 58 : h - 98, max = 5000, at = f => { const i = clamp(f / 20, 0, curveG.length - 1.01), k = Math.floor(i); return 20 * Math.log10(lerp(curveG[k], curveG[k + 1], i - k)); };
  if (!curveG.length) return; const f0 = SIG && SIG.f0;
  const out = HS.map((v, i) => { const f = (i + 1) * f0; return f > max ? -200 : v + at(f) + 20 * Math.log10(f / 500); }), best = Math.max(...out, -40), A = [['Source', 'the buzz', C.source], ['Filter', 'the vocal tract', C.filter], ['Voice', 'what you hear', '#fff']];
  for (let k = 0; k < 3; k++) {
    const x = 20 + (tall ? 0 : k * (W + gap)), y = tall ? 46 + k * (H + 58) : 58, base = y + H; g.font = '700 20px "Familjen Grotesk", Inter, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = A[k][2]; g.fillText(A[k][0], x, y - 18); text(g, A[k][1], x + g.measureText(A[k][0]).width + 9, y - 18, { c: C.quiet });
    g.strokeStyle = '#ffffff33'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, base + .5); g.lineTo(x + W, base + .5); g.stroke();
    const Y = v => base - clamp((v + 34) / 78) * H, path = () => { g.beginPath(); for (let f = 0; f <= max; f += 20) { const q = [x + f / max * W, Y(at(f))]; f ? g.lineTo(...q) : g.moveTo(...q); } };
    if (k === 0 && f0) lines(g, x, y, W, H, -8, max, HS, C.source, f0);
    if (k === 1) { path(); g.lineTo(x + W, base); g.lineTo(x, base); g.fillStyle = '#ffd1662e'; g.fill(); path(); g.strokeStyle = C.filter; g.lineWidth = 3; g.stroke(); let last = -99; FM.slice(0, 3).forEach((f, i) => { const X = Math.max(x + f / max * W, last + 40); last = X; text(g, 'F' + (i + 1), clamp(X, x + 10, x + W - 10), Math.max(y + 8, Y(at(f)) - 8), { a: 'center', w: 600, s: 13.5 }); }); }
    if (k === 2 && f0) lines(g, x, y, W, H, best, max, out, '#fff', f0);
    if (!f0 && k !== 1) text(g, 'silent', x + W / 2, y + H / 2, { a: 'center', c: C.quiet });
    text(g, '0', x, base + 18, { s: 13, c: C.quiet }); text(g, '5000 Hz', x + W, base + 18, { s: 13, c: C.quiet, a: 'right' });
    if (!tall && k < 2) { g.font = '700 28px "Familjen Grotesk", Inter, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(k ? '=' : '×', x + W + gap / 2, y + H / 2 + 8); }
  }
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
  const s = Math.min(w / 480, h / 640) * T.scale, ox = w / 2 - 292 * s, oy = h - 640 * s; view = { s, x: ox, y: oy };
  g.translate(ox, oy); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  const inn = shape(), out = (1 - T.lips) * 15, tip = inn[36], low = inn[41], drop = clamp(low[1] - 344, 0, 60);
  // head
  g.beginPath();
  curve(g, [[470, 40], [400, 8], [318, 6], [250, 30], [206, 74], [186, 124], [183, 168], [186, 196], [162, 238], [140, 268], [144, 286], [166, 292], [167, 304], [156 - out, 316], [152 - out, 328]]);
  const lx = 156 - out, ly = Math.max(336, low[1] + 3);
  g.lineTo(lx + 8, ly); curve(g, [[lx + 8, ly], [lx, ly + 10], [lx + 7, ly + 27], [170, ly + 42], [164, ly + 64], [174, ly + 90], [206, ly + 108], [258, 470 + drop * .3], [298, 494], [316, 520], [310, 548], [318, 580], [322, 645]], false);
  g.lineTo(520, 645); g.bezierCurveTo(505, 520, 560, 420, 560, 260); g.bezierCurveTo(560, 140, 530, 80, 470, 40); g.closePath(); { const q = g.createLinearGradient(140, 0, 560, 0); q.addColorStop(0, '#2c5863'); q.addColorStop(1, '#1b3d46'); g.fillStyle = q; } g.fill();
  // nasal cavity, separate from the mouth by a raised velum
  g.beginPath(); curve(g, [[172, 276], [214, 236], [280, 222], [346, 228], [388, 250], [370, 246], [316, 240], [270, 240], [228, 252], [190, 280]]); g.fillStyle = '#13303a'; g.fill();
  // airway
  g.beginPath(); g.moveTo(WALL[0].x, 645); WALL.forEach(p => g.lineTo(p.x, p.y)); g.lineTo(150 - out, 328); g.lineTo(lx + 6, ly); for (let i = M.N - 1; i >= 0; i--) g.lineTo(...inn[i]); g.lineTo(inn[0][0], 645); g.closePath(); g.fillStyle = '#081418'; g.fill();
  // sound waves along the airway
  const on = !!playing; wave = (wave + dt * (on ? .42 : .12)) % 1; g.strokeStyle = C.filter;
  g.save(); g.clip();
  for (let k = 0; k < 15; k++) { const u = ((k + wave * 3) / 15 % 1) * (M.N - 1), i = Math.floor(u), a = WALL[i], b = inn[i]; g.globalAlpha = on ? .95 : .4; g.lineWidth = 3; g.beginPath(); g.moveTo(a.x, a.y); const nx = WALL[Math.min(M.N - 1, i + 1)].x - a.x, ny = WALL[Math.min(M.N - 1, i + 1)].y - a.y; g.quadraticCurveTo((a.x + b[0]) / 2 + nx * 1.6, (a.y + b[1]) / 2 + ny * 1.6, ...b); g.stroke(); }
  g.restore();
  for (let k = 0; k < 4; k++) { const u = (k + wave * 4 % 1) / 4; g.globalAlpha = (1 - u) * (on ? .95 : .3); g.lineWidth = 3; g.beginPath(); g.arc(170 - out, 336 + drop * .3, 34 + u * 104, Math.PI - .16 - .42 * T.lips, Math.PI + .16 + .42 * T.lips); g.stroke(); }
  g.globalAlpha = 1;
  // tongue: its surface is the lower side of the airway
  const sur = inn.slice(6, 37).filter((_, i) => i % 2 === 0); 
  g.beginPath(); curve(g, sur); curve(g, [sur[sur.length - 1], [Math.max(206, tip[0] + 14), tip[1] + 24], [226, 420 + drop * .4], [270, 458], [322, 486], sur[0]], false); g.closePath(); { const q = g.createRadialGradient(330, 330, 20, 300, 390, 190); q.addColorStop(0, '#ee7a62'); q.addColorStop(1, '#a8352a'); g.fillStyle = q; } g.fill();
  g.save(); g.clip(); g.strokeStyle = INK.musd; g.lineWidth = 3; for (let i = 7; i < 37; i += 2) { g.beginPath(); g.moveTo(...inn[i]); g.quadraticCurveTo(lerp(inn[i][0], 236, .55) + 12, lerp(inn[i][1], 440, .5) - 6, 236, 436 + drop * .3); g.stroke(); }
  g.strokeStyle = INK.cover; g.lineWidth = 13; g.beginPath(); curve(g, sur); g.stroke(); g.restore();
  // teeth and lips
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(180, 308); g.lineTo(191, 306); g.lineTo(183, 331); g.lineTo(177, 330); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(181, low[1] + 32); g.lineTo(193, low[1] + 34); g.lineTo(185, low[1] + 5); g.lineTo(179, low[1] + 6); g.closePath(); g.fill();
  g.fillStyle = INK.cover; g.beginPath(); curve(g, [[166, 304], [153 - out, 312], [150 - out, 326], [164 - out * .6, 331], [174, 322]]); g.closePath(); g.fill();
  g.beginPath(); curve(g, [[172, ly + 4], [160 - out * .8, ly - 3], [151 - out, ly + 7], [157 - out * .7, ly + 23], [172, ly + 30]]); g.closePath(); g.fill();
  // palate line, epiglottis, folds
  g.strokeStyle = '#f3e3cf'; g.lineWidth = 4; g.beginPath(); curve(g, WALL.slice(22, 39).map(p => [p.x, p.y])); g.stroke();
  const e = inn[6]; g.strokeStyle = INK.cover; g.lineWidth = 8; g.beginPath(); curve(g, [[e[0] - 5, e[1] + 26], [e[0] + 1, e[1]], [e[0] + 15, e[1] - 30]]); g.stroke();
  const b = on ? Math.abs(Math.sin(performance.now() / 45)) * 3.5 : 1; g.lineWidth = 8; g.strokeStyle = '#fff'; const m = (inn[0][0] + WALL[0].x) / 2; g.beginPath(); g.moveTo(inn[0][0] - 4, 562); g.lineTo(m - b, 562); g.moveTo(m + b, 562); g.lineTo(WALL[0].x + 4, 562); g.stroke();
  // handle
  const i = Math.round(clamp(T.place / M.DX - .5, 6, 35)), q = [lerp(inn[i][0], inn[i][0] + WALL[i].nx * 17, 1), inn[i][1] + WALL[i].ny * 17]; hot = q;
  const pu = drag || still ? 0 : (performance.now() / 1700) % 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(...q, 11, 0, 7); g.fill(); g.globalAlpha = 1 - pu; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(...q, 12 + pu * 17, 0, 7); g.stroke(); g.globalAlpha = 1;
  const z = Math.max(15, 13.5 / s); text(g, 'Lips', 92, ly + 52, { w: 600, s: z }); text(g, 'Tongue', 232, 416 + drop * .2, { w: 600, s: z }); text(g, 'Vocal folds', inn[0][0] - 14, 567, { w: 600, s: z, a: 'right' });
}

const fx = (f, w) => 30 + (Math.log(3900) - Math.log(f)) / (Math.log(3900) - Math.log(690)) * (w - 60), fy = (f, h) => 24 + (Math.log(f) - Math.log(240)) / (Math.log(1240) - Math.log(240)) * (h - 74);
let FM = [711, 1090, 2579], curveG = [], trail = [];
function chart(g, w, h) {
  const pt = (v, s = T.scale) => [fx(VOW[v][5] / s, w), fy(VOW[v][4] / s, h)], edge = s => { g.beginPath(); ['i', 'æ', 'ɑ', 'ɔ', 'u'].forEach((v, i) => i ? g.lineTo(...pt(v, s)) : g.moveTo(...pt(v, s))); g.closePath(); };
  if (T.scale < 1) { edge(1); g.strokeStyle = '#ffffff55'; g.setLineDash([5, 5]); g.lineWidth = 1.5; g.stroke(); g.setLineDash([]); const p = pt('u', 1); text(g, 'Man', p[0], p[1] - 10, { a: 'center', c: C.quiet }); }
  edge(); g.fillStyle = '#ffffff14'; g.fill(); const near = nearest();
  for (const v in VOW) { const [x, y] = pt(v); g.beginPath(); g.arc(x, y, 16, 0, 7); g.fillStyle = v === near ? '#fff' : '#35555d'; g.fill(); text(g, v, x, y + 1, { a: 'center', b: 'middle', s: 18, w: 600, c: v === near ? INK.deep : '#fff' }); }
  g.strokeStyle = C.filter; g.lineWidth = 2; g.beginPath(); trail.forEach((p, i) => { const q = [fx(p[1], w), fy(p[0], h)]; i ? g.lineTo(...q) : g.moveTo(...q); }); g.stroke();
  g.beginPath(); g.arc(clamp(fx(FM[1], w), 8, w - 8), clamp(fy(FM[0], h), 8, h - 30), 21, 0, 7); g.lineWidth = 4.5; g.stroke();
  text(g, `F1 ${Math.round(FM[0] / 10) * 10} Hz, F2 ${Math.round(FM[1] / 10) * 10} Hz`, w - 6, 18, { a: 'right', w: 600 });
  text(g, 'Left: higher F2', 4, h - 8, { s: 13.5, c: C.quiet }); text(g, 'Down: higher F1', w - 4, h - 8, { s: 13.5, c: C.quiet, a: 'right' });
}
function nearest() { let b = null, m = .055; for (const v in VOW) { const d = Math.log(FM[0] * T.scale / VOW[v][4]) ** 2 + Math.log(FM[1] * T.scale / VOW[v][5]) ** 2; if (d < m) { m = d; b = v; } } return b; }
let key = '', sigAt = 0;
function tune() {
  const k = [T.place, T.rise, T.lips, T.scale].map(v => v.toFixed(3)).join(); if (k === key) return; key = k;
  const f = M.formants(T); if (f.length > 1) FM = f; const A = M.areas(M.widths(T)); curveG = []; for (let q = 0; q <= 5000; q += 20) curveG.push(M.gain(A, q || 1, M.extra(T), T.scale));
  trail.push(FM); if (trail.length > 70) trail.shift(); send(); clearTimeout(sigAt); sigAt = setTimeout(signals, 90);
}
function labels() {
  const n = nearest(); $('pl-near').textContent = n ? `Closest to /${n}/ as in “${VOW[n][0]}”` : 'Between the usual vowels';
  $('pl-place-o').textContent = T.place > 11 ? 'hard palate' : T.place > 7.4 ? 'soft palate' : T.place > 4 ? 'upper throat' : 'lower throat';
  $('pl-rise-o').textContent = Math.round(T.rise * 100) + '%'; $('pl-lips-o').textContent = T.lips < .4 ? 'rounded' : T.lips < .8 ? 'neutral' : 'open';
}
function vowel(v, keep) { [aim.place, aim.rise, aim.lips] = VOW[v].slice(1, 4); if (!keep) glide = 0; mark(v); knobs(); }
const mark = v => host.querySelectorAll('[data-vow]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vow === v));
const knobs = skip => { for (const k of ['place', 'rise', 'lips']) if (k !== skip) $('pl-' + k).value = aim[k]; };
/* inertance of the air above the folds, summed over the sections */
function inert() {
  const of = (v, straw) => { const [, a, b, c] = VOW[v], t = { place: a, rise: b, lips: c }; let q = 0; for (const S of M.areas(M.widths(t))) q += M.DX * T.scale / S; return q + (straw ? straw[0] / straw[1] : 0); };
  const base = of('ɑ'), R = [['Open vowel /ɑ/', base], ['Close vowel /u/', of('u')], ['Wide straw, 6 mm across, 14 cm long', of('u', [14, .283])], ['Narrow straw, 3 mm across, 14 cm long', of('u', [14, .0707])]], top = R[3][1];
  $('lab-inert').innerHTML = R.map(([n, v]) => `<div><span>${n}</span><i style="width:${Math.max(.6, v / top * 100)}%"></i><b>${v === base ? '1' : (v / base).toFixed(v / base < 10 ? 1 : 0)}×</b></div>`).join('');
}

/* ---------- clock ---------- */
let prev = 0;
function frame(now) {
  raf = 0; if (!live) return;
  const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now;
  if (tab === 'source' && running) {
    const n = Math.max(1, Math.round(speed * dt / .01));
    for (let i = 0; i < n; i++) {
      F.step(.01); simT += .01; if (F.a2 > a2was) rising = true; else if (rising && F.a2 > .02) { peak = simT; rising = false; } a2was = F.a2;
      if (i % 3 === 0) hist.push([simT, Math.max(0, Math.min(F.a1, F.a2))]);
      const p = phaseOf(F); if (p !== phase) { phase = p; if (stopAt === p) { for (let j = 0; j < (p === 2 || p === 3 ? 90 : 34); j++) { const c = phaseOf(F); if (c !== p) break; F.step(.01); simT += .01; if (j % 3 === 0) hist.push([simT, Math.max(0, Math.min(F.a1, F.a2))]); } run(false); stopAt = -1; break; } }
    }
    while (hist.length && hist[0][0] < simT - 34) hist.shift();
  }
  if (tab === 'source') { const on = info && info.vib ? phaseOf(F) : -1; host.querySelectorAll('[data-phase]').forEach(b => b.classList.toggle('on', +b.dataset.phase === on)); eye(); }
  if (glide) { const seq = ['i', 'u', 'ɑ', 'i'], t = (now - glide) / 1500, i = Math.floor(t); if (i >= 3) { glide = 0; vowel('i'); } else { const a = VOW[seq[i]], b = VOW[seq[i + 1]], e = (x => x * x * (3 - 2 * x))(t - i); aim.place = lerp(a[1], b[1], e); aim.rise = lerp(a[2], b[2], e); aim.lips = lerp(a[3], b[3], e); knobs(); mark(); } }
  let moved = false; for (const k in aim) { const d = aim[k] - T[k]; if (Math.abs(d) > 1e-3) { T[k] += d * .22; moved = true; } }
  if (moved) { tune(); labels(); }
  for (const b of boards) if (b.on && b.c.offsetParent) paint(b, still ? 0 : running || !/^pl-(front|area)$/.test(b.c.id) ? dt : 0);
  raf = requestAnimationFrame(frame);
}

/* ---------- tabs ---------- */
const hashBase = () => /^#production/.test(location.hash) ? '#production/' : '#';
const fromHash = () => { const k = location.hash.replace(/^#(production\/?)?/, ''); return TABS.some(t => t[0] === k) ? k : null; };
function go(k, top = true) {
  if (playing) sound(playing); clip();
  tab = k; host.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== k; });
  const gr = groupOf(k)[0]; lastIn[gr] = k;
  host.querySelectorAll('[data-of]').forEach(d => { d.hidden = d.dataset.of !== gr; });
  host.querySelectorAll('[data-group]').forEach(b => { b.setAttribute('aria-expanded', b.dataset.group === gr); b.toggleAttribute('data-on', b.dataset.group === gr); if (b.dataset.group === gr) { const w = b.parentElement; w.scrollLeft = b.offsetLeft - w.offsetLeft - (w.clientWidth - b.offsetWidth) / 2; } });
  host.querySelectorAll('.lab-sub button').forEach(b => { if (b.dataset.tab === k) { b.setAttribute('aria-current', 'page'); const w = b.parentElement; w.scrollLeft = b.offsetLeft - w.offsetLeft - (w.clientWidth - b.offsetWidth) / 2; } else b.removeAttribute('aria-current'); });
  host.querySelectorAll('audio').forEach(a => a.pause());
  try { history.replaceState(null, '', hashBase() + k); } catch (e) {}
  const I = window.ImagingLab, S = window.StrobeLab;
  if (k === 'examine') { if (I) I.enter($('pl-imaging')); } else { if (I) I.leave(); if (S) S.leave(); }
  for (const [t, m] of MODS) { const l = window[m], f = l && l[t === k ? 'enter' : 'leave']; if (f) f(); }
  if (top) scrollTo({ top: k === 'overview' ? 0 : host.querySelector('.lab-tabs').offsetTop, behavior: 'instant' });
}

function build() {
  host = $('v-production'); host.innerHTML = HTML; ready = true;
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tab) go(d.tab);
    else if (d.group) { const g = GROUPS.find(x => x[0] === d.group); go(lastIn[d.group] || g[2][0][0]); }
    else if (d.spk) setSpeaker(d.spk);
    else if ('off' in d) { off = d.off; press('off', off); signals(); heroSay(); send(); }
    else if (d.hear) sound(d.hear);
    else if (d.mouth) { mouth = d.mouth === '1'; press('mouth', d.mouth); send(); }
    else if (d.speed) { speed = +d.speed; press('speed', d.speed); if (!running) run(true); }
    else if (d.phase) { stopAt = +d.phase; running = true; phase = -1; $('pl-run').textContent = 'Pause'; }
    else if (d.pre) { Object.assign(P, PRE[d.pre][1]); press('mus', ''); renew(); folds(); run(true); }
    else if (d.mus) { Object.assign(P, MUS[d.mus][2]); press('mus', d.mus); $('lab-mus').textContent = MUS[d.mus][3]; renew(); folds(); run(true); }
    else if (d.vow) vowel(d.vow);
    else if (b.id === 'pl-run') run(!running);
    else if (b.id === 'pl-glide') { glide = performance.now(); if (playing !== 'vowel') sound('vowel'); }
  });
  for (const k of ['ps', 'q', 'gap', 'asym']) $('pl-' + k).addEventListener('input', e => { P[k] = +e.target.value; press('mus', ''); if (!running) run(true); folds(k); });
  $('pl-q2').addEventListener('input', e => { P.q = +e.target.value; folds('q2'); });
  for (const k of ['place', 'rise', 'lips']) $('pl-' + k).addEventListener('input', e => { aim[k] = +e.target.value; glide = 0; mark(); });
  const c = $('pl-tract'), at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left - view.x) / view.s, (e.clientY - r.top - view.y) / view.s]; };
  const pull = e => { const [x, y] = at(e); let b = 6, m = 1e9; for (let i = 5; i < 35; i++) { const p = WALL[i], v = (x - p.x) * p.nx + (y - p.y) * p.ny, d = Math.abs((x - p.x) * p.ny - (y - p.y) * p.nx) + (v < -20 ? 500 : 0) + Math.abs(v) * .12; if (d < m) { m = d; b = i; } } const p = WALL[b], v = ((x - p.x) * p.nx + (y - p.y) * p.ny - 17) / WALL.px; aim.place = clamp((b + .5) * M.DX, 2, 13.6); aim.rise = clamp((1.55 - v) / 1.38); glide = 0; mark(); knobs(); };
  c.addEventListener('pointerdown', e => { const [x, y] = at(e); if (Math.hypot(x - hot[0], y - hot[1]) > 60) return; drag = true; c.setPointerCapture(e.pointerId); pull(e); });
  c.addEventListener('pointermove', e => drag && pull(e)); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { drag = false; });
  c.addEventListener('touchstart', e => { const [x, y] = at(e.touches[0]); if (Math.hypot(x - hot[0], y - hot[1]) <= 60) e.preventDefault(); }, { passive: false });
  const hc = $('lab-hero'), hit = e => { const r = hc.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return zones.find(z => x > z[1] && x < z[1] + z[3] && y > z[2] && y < z[2] + z[4]); };
  hc.addEventListener('click', e => { const z = hit(e); if (z) go(z[0]); }); hc.addEventListener('pointermove', e => { hc.style.cursor = hit(e) ? 'pointer' : ''; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (playing) sound(playing); clip(); } });
  board('lab-hero', hero); board('pl-front', front); board('pl-area', area); board('lab-src', buzz); board('pl-tract', tract); board('pl-chart', chart); board('lab-sum', sum);
  try { gl = window.ImagingScope && ImagingScope.make($('lab-gl'), 'imaging/'); } catch (e) { console.error(e); }
  if (!gl) $('lab-gl').parentElement.innerHTML = '<img src="imaging/voicing.jpg" alt="Vocal folds during voice">';
  for (const [t, m] of MODS) if (window[m]) try { window[m].build($('lab-' + t), LAB); } catch (e) { console.error(m, e); }
  renew(); tune(); folds(); vowel('ɑ'); labels(); inert();
  addEventListener('hashchange', () => { const k = fromHash(); if (live && k && k !== tab) go(k); });
}
const LAB = { clip, clipAt, decode, audio, M, C, SPK, VOW, P, T, PLAY, WORD, exam, plate, speakers, board, text, arrow, body, clamp, lerp, sound, send, go, still, track, LOW, speaker: () => spk, playing: () => playing };
return {
  enter() { const first = !ready; if (first) build(); live = true; prev = performance.now(); if (!raf) raf = requestAnimationFrame(frame); go(fromHash() || (first ? 'overview' : tab), false); },
  leave() { live = false; for (const l of [window.ImagingLab, window.StrobeLab, ...MODS.map(m => window[m[1]])]) if (l && l.leave) l.leave(); if (playing) sound(playing); clip(); }
};
})();
