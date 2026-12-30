/* Voice production lab: find the problem. Patient stories are invented; recordings marked as real come from the PVQD. Mounted by production.js. */
window.CasesLab = (() => {
const $ = i => document.getElementById(i);
const PART = { power: 'Power', source: 'Source', filter: 'Filter' };
/* f: fold settings, vc: share of a normal vital capacity, v or t: tract, rec: PVQD recording, im: case in the imaging section */
const CASES = [
 { n: 'Teacher, 41', who: 'woman', say: '“My voice is gone since my thyroid operation. I run out of air when I talk.”', f: { ps: 8, q: .95, gap: .125, asym: .8 }, vc: 100, v: 'ɑ', rec: ['PT026', 'unilateral vocal fold paralysis'], im: 'paralysis', a: ['source'],
   ex: [['Laryngoscopy', 'Ask for sniff and /i/, several times.', 'One fold stays near the middle and does not open or close. A gap remains during voice.', 'Which side moves, the size of the gap, and the level of the two folds.'], ['s/z ratio', 'Time the longest /s/ and /z/.', '/s/ is normal, /z/ is much shorter.', 'The lungs can supply air. The folds waste it.'], ['Spirometry', 'Check if breathlessness continues at rest.', 'Normal vital capacity.', 'It rules out the lungs.']],
   why: 'She says she runs out of air, which sounds like power. But the pressure and lung size are normal and the airflow is high. One fold does not reach the other, so air leaks. The source is the problem, and the short phrases follow from it.' },
 { n: 'Retired driver, 65', who: 'man', say: 'His wife says: “He mumbles and I cannot hear him.” He feels that his voice is normal. He walks slowly and his right hand trembles.', f: { ps: 4.5, q: 1, gap: .075, asym: 1 }, vc: 80, v: 'ʌ', rec: ['PT024', 'Parkinson’s disease'], im: 'atrophy', a: ['power', 'source'],
   ex: [['Loudness', 'Record conversation, then ask him to speak as if across the room.', 'Low intensity that rises clearly when you ask for it.', 'Whether he can make a louder voice, and whether he notices the difference.'], ['/pi/ pressure', 'Record even syllables at comfortable loudness.', 'Low pressure peaks.', 'How much power he uses in normal speech.'], ['Stroboscopy', 'Ask for a held /i/ at soft and loud levels.', 'Thin, bowed edges and a spindle-shaped gap.', 'Closure, and whether loud voice improves it.']],
   why: 'He uses little pressure, and the bowed folds do not close well. Two parts are weak at once. A louder voice raises the pressure and also brings the folds closer, so one target can help both.' },
 { n: 'Student, 24', who: 'woman', say: '“My throat is tight and tired by noon. It feels like I push every word.”', f: { ps: 14, q: 1.1, gap: -.02, asym: 1 }, vc: 100, v: 'ɛ', rec: ['PT003', 'muscle tension dysphonia'], im: 'mtd', a: ['source'],
   ex: [['Feel the neck', 'Feel the space between the hyoid bone and the thyroid cartilage at rest and in voice.', 'A raised larynx, a narrow space, and tenderness.', 'Muscle tension, and whether the voice changes when you lower the larynx gently.'], ['Laryngoscopy', 'Compare breathing, /i/, a cough and connected speech.', 'Healthy folds. The false folds and the front of the larynx squeeze in voice.', 'That there is no lesion or paralysis behind the squeezing.'], ['/pi/ pressure and flow', 'Record even syllables.', 'High pressure with low airflow.', 'High laryngeal resistance.']],
   why: 'The lungs give more pressure than usual, but as an answer to the tight folds. High pressure with low airflow means the resistance is at the larynx. The source is where to start.' },
 { n: 'Singer, 25', who: 'woman', say: '“I lost my high notes. After a concert I am hoarse for days.”', f: { ps: 9, q: 1, gap: .1, asym: .93 }, vc: 100, v: 'ɑ', rec: ['NYU1011', 'vocal fold nodules'], im: 'nodules', a: ['source'],
   ex: [['Stroboscopy', 'Record a held /i/ at low and high pitch, softly.', 'Two small swellings that face each other, and an hourglass gap.', 'Whether the mucosal wave continues over the swelling. Nodules usually stay soft.'], ['Pitch range', 'Glide from the lowest to the highest note, then sing softly up high.', 'The voice breaks or stops at high soft notes.', 'The notes she lost. Repeat it to follow recovery.'], ['Voice use', 'Ask about hours of singing, talking and shouting, and about reflux and hydration.', 'A heavy day with little rest.', 'What keeps the swelling there.']],
   why: 'The swellings meet first and keep the rest of the edges apart. Air leaks around them and their weight disturbs the vibration. The lungs and the tract are healthy.' },
 { n: 'Engineer, 52', who: 'man', say: '“My voice starts fine and fades before I finish a sentence. I also need three pillows to sleep.”', f: { ps: 3.6, q: 1, gap: .05, asym: 1 }, vc: 35, mpt: 5, v: 'ɑ', im: 'normal', a: ['power'],
   ex: [['Watch the breathing', 'Observe quiet breathing, speech, and then lying flat.', 'Short phrases, shoulders that lift, and more effort lying down.', 'Signs of weak breathing muscles. This patient needs an urgent medical referral.'], ['Spirometry', 'Measure sitting and lying, usually with the respiratory team.', 'Low vital capacity that falls further when he lies down.', 'Strength of the diaphragm.'], ['Laryngoscopy', 'Look at movement and closure.', 'Folds that move and close well.', 'That the source is healthy.']],
   why: 'The folds close and vibrate well when there is pressure. The air supply is small and the muscles cannot keep the pressure up, so the voice fades. The problem is power, and the cause may be neuromuscular.' },
 { n: 'Boy, 17', who: 'man', say: 'His father says: “On the phone everyone thinks he is his mother.” He is tall and healthy, and puberty was complete two years ago.', f: { ps: 9, q: 1.95, gap: .06, asym: 1 }, vc: 100, v: 'ɑ', im: 'normal', a: ['source'],
   ex: [['Reflex sounds', 'Ask for a cough, a throat clear and a laugh.', 'A deep, adult sound for a moment.', 'That the folds can make a low voice.'], ['Pressing on the thyroid cartilage', 'Press gently back on the front of the cartilage while he holds /a/.', 'The pitch suddenly drops.', 'That less stretch gives the adult pitch.'], ['Laryngoscopy', 'Look at size, movement and closure.', 'A normal adult larynx, held stretched.', 'That there is no web, paralysis or delayed growth.']],
   why: 'The formants are those of a full-size adult tract, so the filter has grown. Only the pitch is high, because he keeps the folds stretched. This is a source setting, known as puberphonia or mutational falsetto.' },
 { n: 'Clerk, 29', who: 'woman', say: '“People say I talk as if I have hot food in my mouth.” It began with a sore throat, now better. She snores loudly.', f: { ps: 8, q: 1, gap: .05, asym: 1 }, vc: 100, t: { place: 4.9, rise: 1, lips: .42 }, im: 'normal', a: ['filter'],
   ex: [['Oral examination', 'Look at rest and on “ah”.', 'Very large tonsils that nearly touch.', 'How much of the throat they fill. Drooling, fever, a stiff jaw or trouble breathing need emergency care.'], ['Vowels', 'Record /i/, /ɑ/ and /u/ and compare them.', 'Vowels that sound alike, with formants close together.', 'How much the vowel space has shrunk.'], ['Held vowel', 'Listen to pitch and quality only.', 'A clear, steady voice.', 'That the source is healthy.']],
   why: 'Pitch, closure, airflow and pressure are all normal. What changed is the shape of the throat, so the vowels are muffled. The filter is the problem, and treating the voice itself would not help.' },
 { n: 'Nurse, 33', who: 'woman', say: '“I have no complaint. I came with a friend and want to check my voice.”', f: { ps: 7.5, q: 1, gap: .05, asym: 1 }, vc: 100, v: 'ɑ', rec: ['LA1002', 'no voice complaint'], im: 'normal', a: [],
   ex: [['Listening', 'Rate the voice in a vowel, sentences and conversation.', 'Ratings near zero.', 'Whether the voice fits her age and work.'], ['Phonation time', 'Best of three.', 'A time in the normal range.', 'Power and source together.'], ['Voice history', 'Ask about work, water, smoking and reflux.', 'Few risks.', 'What could protect the voice.']],
   why: 'All three parts are working. It is as important to recognise a healthy voice as a disordered one.' }
];
let root, L, i = 0, pick = new Set(), done = false, light = 1;
const solved = new Set();
const cs = () => CASES[i], folds = c => ({ ...c.f, rate: L.SPK[c.who].rate, vol: L.SPK[c.who].vol }), tract = c => { const v = c.t || (([, place, rise, lips]) => ({ place, rise, lips }))(L.VOW[c.v]); return { ...v, scale: L.SPK[c.who].scale }; };
function fig(g, w, h) {
  const s = Math.min(w / 780, h / 1340), x = w / 2 - 480 * s, y = h / 2 - 795 * s, lit = {}, on = k => done ? cs().a.includes(k) : pick.has(k);
  for (const k in PART) lit[k] = on(k) ? 1 : .32; L.body(g, x, y, s, .3, lit);
  for (const [k, px, py] of [['filter', 340, 355], ['source', 482, 590], ['power', 690, 1010]]) { const X = x + px * s, Y = y + py * s; g.fillStyle = L.C[k]; g.strokeStyle = L.C[k]; g.lineWidth = 3; g.beginPath(); g.arc(X, Y, 9, 0, 7); on(k) ? g.fill() : g.stroke(); g.font = '700 21px "Familjen Grotesk", Inter, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineWidth = 5; g.strokeStyle = L.C.bg; g.lineJoin = 'round'; g.strokeText(PART[k], X + 17, Y + 1); g.fillText(PART[k], X + 17, Y + 1); }
}
const zone = e => { const c = $('cs-fig'), r = c.getBoundingClientRect(), y = (e.clientY - r.top) / r.height; return y < .37 ? 'filter' : y < .53 ? 'source' : 'power'; };
function meter(k, name, val, unit, lo, hi, max, txt) { const p = v => Math.min(100, v / max * 100); return `<li><span>${name}</span><b>${txt || val + (unit[0] === '%' ? '' : ' ') + unit}</b><div class="cs-m"><i class="band" style="left:${p(lo)}%;width:${p(hi) - p(lo)}%"></i><i class="dot b-${k}" style="left:${p(val)}%"></i></div></li>`; }
function show() {
  const c = cs(), sp = L.SPK[c.who], s = L.M.settle(folds(c)), t = tract(c), F = L.M.formants(t), vc = sp.vc * c.vc / 100, mpt = c.mpt || .92 * vc * 1000 / s.mean, base = sp.rate * 136.2; if (L.playing() === 'case') L.sound('case');
  root.querySelectorAll('[data-cs]').forEach((b, k) => { b.setAttribute('aria-current', k === i); b.classList.toggle('ok', solved.has(k)); });
  $('cs-n').textContent = c.n; $('cs-say').textContent = c.say;
  $('cs-rec').innerHTML = c.rec ? `<div><b>Real recording</b><audio controls preload="none" src="audio/${c.rec[0]}.mp3"></audio></div>` : '<p class="im-note" style="margin:0">No real recording for this case. Listen to the model.</p>';
  $('cs-num').innerHTML = meter('power', 'Lung pressure', c.f.ps, 'cmH₂O', 5, 10, 20) + meter('power', 'Vital capacity', c.vc, '% of expected', 80, 120, 130) + meter('source', 'Pitch', Math.round(s.f0), 'Hz', base * .82, base * 1.25, 400) + meter('source', 'Closed part of the cycle', Math.round(s.closed * 100), '%', 25, 42, 60) + meter('source', 'Airflow', Math.round(s.mean / 10) * 10, 'mL/s', sp.vol * 170, sp.vol * 290, 600) + meter('source', 'Longest vowel', Math.min(60, mpt), 's', 12, 28, 40, mpt.toFixed(0) + ' s')
    + meter('filter', 'First formant of ' + (c.t ? '/ɑ/' : `/${c.v}/`), Math.round(F[0] / 10) * 10, 'Hz', (c.t ? L.VOW['ɑ'][4] : L.VOW[c.v][4]) / sp.scale * .85, (c.t ? L.VOW['ɑ'][4] : L.VOW[c.v][4]) / sp.scale * 1.15, 1200);
  $('cs-out').hidden = !done; $('cs-pick').querySelectorAll('button[data-p]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === 'none' ? pick.has('none') : pick.has(b.dataset.p))); $('cs-go').disabled = !pick.size;
  if (done) {
    const want = c.a.length ? c.a : ['none'], ok = want.length === pick.size && want.every(k => pick.has(k)), part = !ok && want.some(k => pick.has(k));
    $('cs-res').textContent = ok ? 'Correct.' : part ? 'Partly right.' : 'Not this time.'; $('cs-ans').innerHTML = `<b>${c.a.length ? c.a.map(k => PART[k]).join(' and ') : 'No part is failing'}.</b> ${c.why}`;
    $('cs-ex').innerHTML = '<h3>How you confirm it</h3>' + L.exam(c.ex) + `<div class="lab-row" style="margin-top:16px"><button class="dark" data-look="${c.im}">See this kind of larynx in Endoscopy</button>${i < CASES.length - 1 ? '<button id="cs-next">Next patient</button>' : ''}</div>` + (c.rec ? `<p class="im-note">The recording is from a real speaker listed with ${c.rec[1]} in the Perceptual Voice Qualities Database (Walden, 2020, <a href="https://doi.org/10.17632/9dz247gnyb" target="_blank" rel="noopener">CC BY 4.0</a>). The story and the measurements are invented and do not describe that speaker.</p>` : '');
  }
}
return {
  build(el, lab) {
    root = el; L = lab; el.innerHTML = `<section class="pl-sec first"><h2>Find the problem</h2><p>Read, listen, check the measurements, then decide which part is failing. More than one can be right, and sometimes none.</p>
     <div class="cs-list" role="group" aria-label="Patients">${CASES.map((c, k) => `<button data-cs="${k}">${c.n}</button>`).join('')}</div>
     <div class="pl-stage cs-stage"><canvas id="cs-fig" role="img" aria-label="Head and chest with the three parts of the voice. Use the buttons below to choose."></canvas>
      <div class="cs-side"><h3 id="cs-n"></h3><p id="cs-say"></p><div class="cs-rec"><div id="cs-rec"></div><div><b>Simulated voice</b><button class="pl-hear" data-hear="case">Hear the model</button></div></div>
       <ul id="cs-num" class="cs-num"></ul><p class="cs-key">Measurements are simulated. The pale band marks a typical range, set as a teaching estimate.</p></div></div>
     <div id="cs-pick" class="cs-pick"><b>Which part is failing?</b><span class="pl-chips" role="group" aria-label="Your answer">${Object.keys(PART).map(k => `<button data-p="${k}">${PART[k]}</button>`).join('')}<button data-p="none">None</button></span><button class="pri" id="cs-go">Check</button></div>
     <div id="cs-out" aria-live="polite" hidden><h3 id="cs-res" class="cs-res"></h3><p id="cs-ans" class="cs-ans"></p><div id="cs-ex"></div></div></section>`;
    L.WORD.case = 'Hear the model'; L.PLAY.case = () => ({ folds: folds(cs()), tract: tract(cs()), mouth: true });
    const toggle = k => { if (done) return; if (k === 'none') { pick = new Set(pick.has('none') ? [] : ['none']); } else { pick.delete('none'); pick.has(k) ? pick.delete(k) : pick.add(k); } show(); };
    const open = k => { i = k; pick = new Set(); done = false; show(); };
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.cs) open(+d.cs); else if (d.p) { if (done) { done = false; pick = new Set(); } toggle(d.p); } else if (b.id === 'cs-go') { done = true; solved.add(i); show(); } else if (b.id === 'cs-next') { open(i + 1); $('cs-n').scrollIntoView({ block: 'center' }); }
      else if (d.look) { L.go('examine'); const t = document.querySelector(`#pl-imaging [data-case="${d.look}"]`); if (t) { t.click(); t.scrollIntoView({ block: 'center' }); } } });
    el.addEventListener('play', e => { if (e.target.tagName === 'AUDIO' && L.playing()) L.sound(L.playing()); }, true);
    $('cs-fig').addEventListener('click', e => toggle(zone(e))); L.board('cs-fig', fig); show();
  }
};
})();
