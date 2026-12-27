/* Imaging part of the voice production lab. Mounted by production.js. Pictures and their licences: imaging/README.md */
window.ImagingLab = (() => {
const S = window.ImagingScope, B = 'imaging/', $ = i => document.getElementById(i);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };

/* ---------- the exam, step by step ---------- */
const TOOLS = { flex: 'Flexible, through the nose', r70: 'Rigid 70°', r90: 'Rigid 90°' };
const FLEX = [
 { at: 0, t: 'Get ready', d: ['Seat the patient upright, head slightly forward.', 'Ask about nose surgery, nosebleeds, blood thinners and allergy to anaesthetic.', 'Compare the two nostrils and choose the wider one. Decongestant and topical anaesthetic follow your clinic’s protocol.', 'Defog the tip and check focus, light and which way is up.'], s: '“You will feel pressure, not sharp pain. Breathe gently through your nose.”', l: ['Which nostril is wider when the patient sniffs?'] },
 { at: .30, t: 'Along the floor of the nose', d: ['Pass low, between the septum and the inferior turbinate.', 'Move only when you can see open space. If it is tight, try above the inferior turbinate, or the other side.'], s: '“Keep breathing through your nose. Tell me if you want me to stop.”', l: ['Septum: straight, or with a spur?', 'Inferior turbinate: size and colour', 'Mucus, polyps, crusts'], ph: 'nose' },
 { at: .50, t: 'Nasopharynx: find the Eustachian tube', d: ['Stop at the back of the nose and turn the tip to the side wall.', 'Then look up and back for the adenoid.'], s: '“Swallow once for me.” The tube opening moves and can open.', l: ['Opening of the Eustachian tube', 'Torus tubarius, the ridge behind and above it', 'Fossa of Rosenmüller, the recess behind the torus. A mass here needs an ENT opinion.'], ph: 'et' },
 { at: .605, t: 'Above the soft palate', d: ['Rest the tip above the soft palate and look down.', 'Test speech now. The rigid scope can never show you this.'], s: '“Say sss … say pa-pa-pa … say 60, 61, 62.”', l: ['Does the palate touch the back wall?', 'Do the side walls move in?', 'Bubbles or a gap during /s/ and /p/'], ph: 'velum' },
 { at: .73, t: 'Behind the tongue', d: ['Ask for nose breathing, so the palate drops and the way opens.', 'Bend the tip down and pass behind the soft palate. Stay off the back wall to avoid a gag.'], s: '“Breathe in through your nose, like smelling a flower.”', l: ['Tongue base and valleculae', 'Epiglottis: shape, and does it cover the view?', 'Pooled saliva'], ph: 'epi' },
 { at: .88, t: 'Home position, above the epiglottis', d: ['Hold here first and look at the whole larynx in steady light.', 'Alternate sniff and /i/ several times to test how the folds open and close.'], s: '“Sniff … say eee … sniff … say eee.”', l: ['Both arytenoids: same speed, same range?', 'Colour, swelling, mucus, masses', 'False folds squeezing in, or front-to-back squeeze'] },
 { at: 1, t: 'Close view of the folds', d: ['Pass over the epiglottis and stop above the folds. Do not touch them.', 'Switch on the stroboscope and ask for a steady /i/.', 'Then test connected speech and singing. This is the strength of the flexible scope.'], s: '“Say eee at your comfortable pitch and hold it. Now higher. Now louder. Now count to ten.”', l: ['Edges, closure and mucosal wave', 'What changes between a held vowel and speech'] }
];
const rigid = a => [
 { at: 0, t: 'Get ready', d: [a === 70 ? 'The patient leans forward from the hips with the chin up (“sniffing” position).' : 'The patient sits upright and close, head nearly level.', 'Take out loose dentures. Warm or defog the lens.', 'Use topical anaesthetic only if the gag reflex needs it, following your clinic’s protocol.'], s: '“Open wide and put out your tongue. I will hold it. Breathe through your mouth.”', l: ['How far does the mouth open?', 'Tonsil size and tongue height: they decide how easy this will be'] },
 { at: .4, t: 'Over the tongue', d: ['Hold the tongue with gauze. Pull it forward gently, not down onto the teeth.', 'Slide the telescope in along the midline. Keep off the tongue base, the uvula and the back wall.'], s: '“Pant softly, like a dog.” Light panting calms the gag.', l: ['Uvula in the midline', 'A clear path below the soft palate'], ph: 'mouth' },
 { at: .78, t: a === 70 ? 'Raise the handle until the folds appear' : 'Keep the telescope level and look down', d: a === 70 ? ['The lens looks 70° from the shaft, so lift the handle until it points down the throat.', 'Raise it a little more to bring the front of the folds into view.'] : ['The lens looks straight down from the shaft, so keep it almost horizontal.', 'If the epiglottis hides the front, ask for /i/ or lift the lens slightly.'], s: '“Say eee.” The /i/ lifts the palate and brings the epiglottis forward.', l: ['Arytenoids at the top of the picture', 'Anterior commissure at the bottom. ' + (a === 70 ? 'This angle usually shows it.' : 'It is more often hidden at this angle.')] },
 { at: 1, t: 'Hold still and record', d: ['Come closer until the folds fill the picture, then focus.', 'Record sniff and /i/ in steady light first. Then switch to the stroboscope.', 'Ask for at least two to three seconds of steady voice on each task.'], s: '“Say eee, comfortable and steady. Again, higher. Again, louder. Now slide up.”', l: ['Sharp edges and wave detail: the strength of the rigid telescope', 'Remember: the tongue is held, so this is not natural speech'] }
];
const STEPS = { flex: FLEX, r70: rigid(70), r90: rigid(90) };

/* ---------- examples ---------- */
const src = {
 thomas: ['James P. Thomas', 'CC BY 3.0', 'https://commons.wikimedia.org/wiki/File:Stroboscopy_Normal_Female_Vocal_Cords.webm'], chou: ['Chou, Chen & Chen 2024, Diagnostics 14:270', 'CC BY 4.0', 'https://doi.org/10.3390/diagnostics14030270'],
 cardoso: ['Cardoso López et al. 2026, J Pers Med 16:133', 'CC BY 4.0', 'https://doi.org/10.3390/jpm16030133'], klimza: ['Klimza et al. 2021, Front Oncol 11:772255', 'CC BY 4.0', 'https://doi.org/10.3389/fonc.2021.772255'],
 wang: ['Wang et al. 2011, PLoS ONE 6:e19128', 'CC BY 2.5', 'https://doi.org/10.1371/journal.pone.0019128'], kama: ['Kamarudin et al. 2022, Cureus 14:e27801', 'CC BY 4.0', 'https://doi.org/10.7759/cureus.27801'],
 gran: ['James P. Thomas', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Vocal_cord_granuloma.jpg'], wel: ['Welleschik', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Stimmbandpolyp1.jpg'], wel1: ['Welleschik', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Larynx_normal1a.jpg'],
 mel: ['melvil', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Vocal_folds-201611.jpg'], mel2: ['melvil', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Vocal_folds-speaking_201611.jpg'],
 hawke: ['Michael Hawke MD', 'CC BY 4.0', 'https://commons.wikimedia.org/wiki/File:CHOANAL_POLYP_PerfectlyClear.jpg'], schr: ['Teschner 2016, GMS Curr Top Otorhinolaryngol 15:Doc05', 'CC BY 4.0', 'https://doi.org/10.3205/cto000132'], lynch: ['Patrick J. Lynch, medical illustrator', 'CC BY 2.5', 'https://commons.wikimedia.org/wiki/File:Head_lateral_mouth_anatomy.jpg']
};
const W = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/', PL = 'Laryngeal-Reinnervation-Using-Ansa-Cervicalis-for-Thyroid-Surgery-Related-Unilateral-Vocal-Fold-pone.0019128.';
const VID = { normal: W + 'f/f0/Stroboscopy_Normal_Female_Vocal_Cords.webm/Stroboscopy_Normal_Female_Vocal_Cords.webm.480p.vp9.webm', pre: `${W}b/ba/${PL}s001.ogv/${PL}s001.ogv.240p.vp9.webm`, post: `${W}2/29/${PL}s002.ogv/${PL}s002.ogv.240p.vp9.webm` };
const L = (side, s, off, type, rx, ry, h, stiff) => ({ side, s, off, type, rx, ry, h, stiff });
/* rate: [amplitude R, L] and [wave R, L] in % of the visible fold width; the rest are choices from FORM */
const CASES = {
 normal: { n: 'Healthy larynx', sim: {}, see: 'Pale, smooth, straight edges. Both arytenoids move together.', st: 'Both folds mirror each other. The wave travels across each fold and the edges close fully, or leave a small gap at the back, which is common in women.', use: 'Any scope. Learn this picture first and compare everything else with it.',
  rate: { amp: [40, 40], wave: [50, 50], stiff: 'None', clo: 'Posterior gap', pha: 'Balanced', sym: 'Always', reg: 'Always', sup: 'None' },
  ph: [['v', 'normal', 'strobe-poster', 'Real stroboscopy of a healthy woman. Watch the edges open from below and the wave roll outward.', 'thomas'], ['loop', 'loop-normal', 6, 'Six moments of the same recording, in order of opening and closing.', 'thomas'], ['i', 'breathing', 'Quiet breathing. Tracheal rings are visible below the folds.', 'mel'], ['i', 'voicing', 'The same person saying a vowel: the arytenoids meet.', 'mel2']] },
 nodules: { n: 'Nodules', sim: { les: [L(-1, .62, 4, 1, 21, 36, .8, .5), L(1, .62, 4, 1, 21, 36, .8, .5)], amp: [.8, .8], wav: [.65, .65], folds: { gap: .07 } }, see: 'Two small, pale swellings facing each other where the front third meets the back two thirds of the folds.', st: 'The nodules touch first, so the gap has an hourglass shape. The wave is smaller over them but usually still there.', use: 'Rigid with stroboscope for the edges. Add a flexible exam to see muscle tension in speech.',
  rate: { amp: [30, 30], wave: [30, 30], stiff: 'Small', clo: 'Hourglass', pha: 'Open too long', sym: 'Mostly', reg: 'Always', sup: 'Mild' },
  ph: [['loop', 'loop-nodule', 10, 'Real stroboscopy, 10 frames. The arrow marks the nodule. The gap keeps an hourglass shape.', 'chou'], ['i', 'nodule', 'White light, 59-year-old factory worker, hoarse for over a year. A smaller reactive lesion faces it.', 'chou'], ['i', 'nodule-strobe', 'Still from the strobe exam while breathing.', 'chou']] },
 polyp: { n: 'Polyp', sim: { les: [L(1, .6, 2, 2, 40, 50, 1, .35)], amp: [.9, .7], wav: [.9, .7], lag: .08, folds: { gap: .06 } }, see: 'Usually one side. A soft, reddish or see-through swelling at the edge, often with a feeding vessel.', st: 'The wave is often still present around it, because the lesion sits in the superficial layer. Its weight makes the two folds move out of step.', use: 'Rigid with stroboscope. In steady light, sniff and /i/ show whether the polyp flips above and below the folds.',
  rate: { amp: [40, 30], wave: [50, 40], stiff: 'None', clo: 'Hourglass', pha: 'Open too long', sym: 'Sometimes', reg: 'Mostly', sup: 'Mild' },
  ph: [['loop', 'loop-polyp', 10, 'Real stroboscopy of a thin, broad polyp in a teacher. The authors judged the wave generally intact.', 'chou'], ['i', 'polyp', 'White light view of the same patient.', 'chou'], ['i', 'polyp-theatre', 'A blood-filled polyp of the left fold, seen in the operating theatre. Here the front is at the top, so the left fold is on the left. Clinic scopes show the opposite.', 'wel']] },
 cyst: { n: 'Cyst', sim: { les: [L(-1, .6, 20, 5, 38, 54, .9, 1)], amp: [.4, 1], wav: [0, .9], lag: .12, folds: { gap: .07 } }, see: 'One side. A round, white or yellow swelling under the surface. The other fold may have a small contact lesion.', st: 'The key sign: the wave stops at the cyst. This is what separates it from a nodule or a polyp that looks similar in steady light.', use: 'Rigid with stroboscope. Without the stroboscope a cyst is easily called a nodule.',
  rate: { amp: [20, 40], wave: [0, 50], stiff: 'Medium', clo: 'Hourglass', pha: 'Open too long', sym: 'Never', reg: 'Mostly', sup: 'Mild' },
  ph: [['loop', 'loop-cyst', 10, 'Real stroboscopy. The authors report no mucosal wave and incomplete closure. The last frames show the folds opening.', 'chou'], ['i', 'cyst', 'Still from the same exam, 41-year-old woman.', 'chou']] },
 reinke: { n: 'Reinke’s edema', sim: { les: [L(-1, .5, 30, 8, 78, 225, .9, .05), L(1, .5, 26, 8, 66, 210, .9, .05)], amp: [1.35, 1.2], wav: [1.5, 1.4], lag: .1, folds: { q: 1, gap: .02 }, low: .72 }, see: 'Both folds are swollen along their length, pale to pink and jelly-like. Smoking is the main cause.', st: 'Large, floppy movement and a large wave. The voice is low. A stiff area inside the swelling is a warning sign.', use: 'Any scope. Check the airway in steady light, and look under the swelling for white patches.',
  rate: { amp: [60, 60], wave: [80, 80], stiff: 'None', clo: 'Complete', pha: 'Closed too long', sym: 'Sometimes', reg: 'Sometimes', sup: 'Mild' },
  ph: [['i', 'reinke-mild', 'Mild to moderate, both sides alike (flexible chip-tip scope).', 'cardoso'], ['i', 'reinke-severe', 'Severe, mainly the right fold, which is on the left of the picture.', 'cardoso'], ['i', 'reinke-leuk', 'Moderate edema with a white patch on the right fold. The authors report that the patch limits the wave.', 'cardoso']] },
 paralysis: { n: 'Paralysis, one side', sim: { par: 1, amp: [1, .75], wav: [.8, .35], bow: [0, 15], lag: .2, irr: .1, folds: { gap: .13, ps: 9 } }, see: 'One arytenoid does not move on sniff or /i/. The fold lies a little off the midline and may look bowed and short.', st: 'A gap along the whole length and movement out of step. If the voice is very breathy, the stroboscope loses the pitch and the picture jumps.', use: 'Flexible first. Movement must be judged with sniff and speech, without the tongue being held. Then stroboscopy for closure.',
  rate: { amp: [40, 30], wave: [40, 15], stiff: 'None', clo: 'Incomplete', pha: 'Open too long', sym: 'Never', reg: 'Sometimes', sup: 'Moderate' },
  ph: [['v', 'pre', 'uvfp-pre', 'Real stroboscopy before surgery: paramedian fold, very incomplete closure, irregular vibration.', 'wang'], ['v', 'post', 'uvfp-post', 'The same patient after reinnervation surgery: the fold is in the midline and closure is complete.', 'wang'], ['i', 'paralysis', 'Left fold bowed and lateral. In this picture the front is at the bottom, so the left fold is on the right.', 'kama']] },
 atrophy: { n: 'Aging folds (bowing)', sim: { bow: [13, 13], amp: [1.1, 1.1], wav: [.8, .8], thin: 1, folds: { gap: .05 } }, see: 'Thin, curved edges. The vocal processes stand out and the ventricles look wide.', st: 'A spindle-shaped gap from front to back, with the open phase too long. Regular movement.', use: 'Either scope with stroboscope. Test loud voice: closure often improves.',
  rate: { amp: [50, 50], wave: [40, 40], stiff: 'None', clo: 'Spindle', pha: 'Open too long', sym: 'Always', reg: 'Mostly', sup: 'Mild' }, ph: [], more: ['Stroboscopic series of a full-length gap before and after treatment (Mackay & Allen 2024, Figs. 6–7)', 'https://doi.org/10.1007/s00405-024-08824-5'] },
 granuloma: { n: 'Granuloma', sim: { les: [L(-1, .08, 8, 7, 60, 64, 1, 0)], folds: { gap: .05 } }, see: 'A pale or yellow-pink mass on the vocal process, at the back. Think of a breathing tube, reflux and hard throat clearing.', st: 'The front of the folds usually vibrates normally, because the lesion sits on cartilage. The voice can be nearly normal.', use: 'Flexible or rigid. Keep the back of the larynx in view, or you will miss it.',
  rate: { amp: [40, 40], wave: [50, 50], stiff: 'None', clo: 'Posterior gap', pha: 'Balanced', sym: 'Always', reg: 'Always', sup: 'Mild' }, ph: [['i', 'granuloma', 'A large granuloma. Turned so that the back is at the top.', 'gran']] },
 papilloma: { n: 'Papilloma', sim: { les: [L(-1, .68, 14, 4, 50, 78, 1, .95), L(1, .8, 6, 4, 44, 58, 1, .95), L(1, .4, 16, 4, 34, 46, 1, .9)], amp: [.35, .35], wav: [.2, .2], lag: .15, irr: .22, folds: { gap: .08 } }, see: 'Clusters like tiny berries with red dots. They can be anywhere in the airway and often come back. Caused by HPV.', st: 'Vibration is reduced or absent wherever the clusters sit.', use: 'Flexible, to see how far they spread, above and below the folds. Watch for noisy breathing.',
  rate: { amp: [15, 15], wave: [10, 10], stiff: 'Large', clo: 'Irregular', pha: 'Open too long', sym: 'Never', reg: 'Sometimes', sup: 'Moderate' }, ph: [], more: ['Endoscopic picture of papillomas on the folds and front commissure (Oliver et al. 2019, Fig. 1c)', 'https://doi.org/10.1186/s13256-019-2153-1'] },
 leuko: { n: 'White patch (leukoplakia)', sim: { les: [L(1, .68, 26, 3, 32, 76, .6, .85), L(1, .4, 34, 3, 20, 34, .6, .6)], amp: [1, .5], wav: [1, .25], lag: .1, folds: { gap: .055 } }, see: 'A white plaque that does not wipe off. The word describes the look, not the diagnosis.', st: 'A thin patch can let the wave pass. A stiff area with no wave is more worrying, but the stroboscope cannot rule out cancer.', use: 'Rigid with stroboscope, and a clear view of the front commissure. Refer to ENT. A biopsy decides.',
  rate: { amp: [40, 20], wave: [50, 15], stiff: 'Medium', clo: 'Irregular', pha: 'Balanced', sym: 'Sometimes', reg: 'Mostly', sup: 'None' },
  ph: [['i', 'leuk-smooth', 'Smooth raised patch. Biopsy: low-grade dysplasia.', 'klimza'], ['i', 'leuk-rough', 'Rough raised patch. Biopsy: high-grade dysplasia.', 'klimza'], ['i', 'leuk-cancer', 'Rough raised patch. Biopsy: invasive carcinoma. In steady light it is hard to tell from the others.', 'klimza']] },
 cancer: { n: 'Cancer', sim: { les: [L(1, .6, 28, 6, 60, 120, 1, 1)], par: .45, amp: [.9, .06], wav: [.7, 0], irr: .16, folds: { gap: .1 } }, see: 'An irregular, rough or ulcerated mass, white and red. The fold may move less or not at all.', st: 'No vibration over the lesion: the tissue is stiff and tied to deeper layers.', use: 'Flexible to judge movement and extent, rigid for the surface. Urgent ENT referral. Voice therapy waits.',
  rate: { amp: [40, 0], wave: [40, 0], stiff: 'Large', clo: 'Irregular', pha: 'Open too long', sym: 'Never', reg: 'Never', sup: 'Moderate' }, ph: [['i', 'leuk-cancer', 'White light: invasive carcinoma under a white patch.', 'klimza'], ['i', 'leuk-cancer-nbi', 'The same lesion in narrow band imaging. Abnormal vessels show as dark dots near the front.', 'klimza']] },
 laryngitis: { n: 'Laryngitis', sim: { red: .9, amp: [.65, .65], wav: [.45, .45], irr: .06, folds: { gap: .06 } }, see: 'Red, swollen folds with sticky mucus. Often after a cold, heavy voice use or irritants.', st: 'Smaller movement and wave on both sides because the cover is swollen. It should recover.', use: 'Either scope. Hoarseness that lasts more than four weeks needs a laryngoscopy.',
  rate: { amp: [25, 25], wave: [25, 25], stiff: 'Small', clo: 'Irregular', pha: 'Open too long', sym: 'Mostly', reg: 'Mostly', sup: 'Mild' }, ph: [] },
 mtd: { n: 'Muscle tension', sim: { fv: .5, ap: .7, squeeze: 1, amp: [.75, .75], wav: [.7, .7], folds: { gap: .0, ps: 11 } }, see: 'The folds look healthy, but the false folds move in and the larynx squeezes from front to back during voice.', st: 'Regular vibration with a long closed phase, or a gap at the back. Often part of the folds is hidden.', use: 'Flexible. Holding the tongue changes the pattern, and you need speech to see it.',
  rate: { amp: [30, 30], wave: [40, 40], stiff: 'None', clo: 'Complete', pha: 'Closed too long', sym: 'Always', reg: 'Always', sup: 'Severe' }, ph: [] }
};
const FORM = { stiff: ['Part of the fold that does not move', ['None', 'Small', 'Medium', 'Large']], clo: ['Shape of the gap at closest contact', ['Complete', 'Posterior gap', 'Anterior gap', 'Hourglass', 'Spindle', 'Irregular', 'Incomplete']], pha: ['Open and closed time', ['Balanced', 'Open too long', 'Closed too long']], sym: ['Do the folds mirror each other?', ['Always', 'Mostly', 'Sometimes', 'Never']], reg: ['Is every cycle the same?', ['Always', 'Mostly', 'Sometimes', 'Never']], sup: ['Squeeze above the folds', ['None', 'Mild', 'Moderate', 'Severe']] };

/* ---------- what stroboscopy measures ---------- */
const MEAS = [
 ['amp', 'Amplitude', 'How far each fold moves sideways from the midline, as a share of its visible width.', 'About a third to a half of the width at comfortable pitch and loudness. Smaller when pitch is high, larger when loud.', { 'Normal': {}, 'Small on the right': { amp: [.3, 1] }, 'Large': { amp: [1.5, 1.5] } }],
 ['wave', 'Mucosal wave', 'The ripple of the cover that rolls outward over the top of the fold after it opens.', 'Crosses about half of the visible fold. It shows that the cover is soft and free over the body.', { 'Normal': {}, 'No wave on the right': { wav: [0, 1], amp: [.75, 1] }, 'Large': { wav: [1.5, 1.5], amp: [1.25, 1.25] } }],
 ['stiff', 'Part that does not vibrate', 'The area of the fold that stays still through the whole cycle.', 'None. A still area means scar, a deep cyst or a growth that has gone deeper.', { 'Normal': {}, 'Still area on the left': { les: [L(1, .62, 40, 3, 1, 1, .1, 1)], amp: [1, .8] } }],
 ['clo', 'Closure pattern', 'The shape left between the folds at the moment of closest contact.', 'Complete. A small gap at the back is common in healthy women.', { 'Complete': { pg: 0, folds: { gap: .03 } }, 'Posterior gap': { pg: 9 }, 'Anterior gap': { agap: 11, pg: 0 }, 'Hourglass': { les: [L(-1, .6, 3, 1, 18, 28, .7, .3), L(1, .6, 3, 1, 18, 28, .7, .3)], folds: { gap: .06 } }, 'Spindle': { bow: [13, 13] }, 'Incomplete': { allgap: 10, pg: 9 } }],
 ['pha', 'Phase closure', 'How the cycle is divided between open and closed.', 'Roughly balanced. Breathy voice stays open too long, pressed voice stays closed too long.', { 'Balanced': {}, 'Open too long': { folds: { gap: .11 } }, 'Closed too long': { folds: { gap: -.03, ps: 12 } } }],
 ['sym', 'Phase symmetry', 'Whether the two folds move as mirror images at the same time.', 'They mirror each other nearly all the time.', { 'Symmetric': {}, 'Left fold late': { lag: .28 } }],
 ['reg', 'Regularity', 'Whether each cycle repeats the last one. With the flash locked to the pitch, a regular voice stands still.', 'Regular. An irregular voice makes the picture jump, and then the other ratings are less reliable.', { 'Regular': {}, 'Irregular': { irr: .3 } }],
 ['sup', 'Supraglottic activity', 'Squeezing of the false folds from the sides, or of the arytenoids toward the epiglottis.', 'Little or none on comfortable voice.', { 'None': {}, 'From the sides': { fv: .5, squeeze: 1 }, 'Front to back': { ap: 1, squeeze: 1, cov: 80 } }],
 ['edge', 'Free edge and level', 'The line of each edge, and whether both folds meet at the same height.', 'Smooth and straight, at the same level. You can judge the edge in steady light too.', { 'Straight': {}, 'Curved': { bow: [14, 14] }, 'Rough': { les: [L(-1, .5, 8, 3, 12, 22, .4, .4), L(-1, .72, 6, 3, 14, 24, .4, .4), L(1, .62, 8, 3, 12, 24, .4, .4)] } }]
];

const seg = (k, o, v) => `<div class="pl-seg" role="group">${Object.entries(o).map(([a, b]) => `<button data-${k}="${a}" aria-pressed="${a === v}">${b}</button>`).join('')}</div>`;
const HTML = `<h2 id="pl-h3">How we look at the larynx</h2>
<p>Do the exam yourself. Choose a scope and a larynx, then guide the scope in. The camera picture is a real larynx, moved by the same two-mass model as above.</p>
<div class="im-pick"><b>Larynx to examine</b><div class="pl-chips">${Object.entries(CASES).map(([k, c]) => `<button data-case="${k}" aria-pressed="${k === 'normal'}">${c.n}</button>`).join('')}</div></div>
<div class="pl-stage im-stage">
 <div class="pl-bar im-top">${seg('tool', TOOLS, 'flex')}<span class="sp"></span>${seg('light', { white: 'Steady light', strobe: 'Stroboscope' }, 'white')}<button id="im-lab" aria-pressed="true">Labels</button></div>
 <div class="im-views">
  <figure><canvas id="im-sag" role="img" aria-label="Side view of the head with the scope in place"></canvas></figure>
  <figure class="im-cam"><div class="im-eye"><canvas id="im-gl"></canvas><canvas id="im-over" role="img" aria-label="Camera picture of the larynx"></canvas></div><p id="im-hud" aria-live="polite"></p></figure>
 </div>
 <div class="pl-bar"><button id="im-back">Back</button><button id="im-next" class="pl-hear">Next step</button><label class="im-sl">Scope position<input type="range" id="im-p" min="0" max="1" step=".002" value="0"></label></div>
 <div class="pl-bar" id="im-tasks"><span class="im-lb">Ask the patient to</span>${seg('task', { rest: 'Breathe', sniff: 'Sniff', ee: 'Say /i/', talk: 'Count to ten' }, 'rest')}<label class="im-sl">Pitch<input type="range" id="im-pitch" min="0" max="1" step=".05" value=".4"></label><label class="im-sl">Loudness<input type="range" id="im-loud" min="0" max="1" step=".05" value=".4"></label></div>
 <div class="pl-bar" id="im-strobe" hidden><span class="im-lb">Flash</span>${seg('flash', { slow: 'Slow motion', lock: 'Locked' }, 'slow')}<label class="im-sl" id="im-phl">Moment in the cycle<input type="range" id="im-ph" min="0" max="1" step=".01" value="0"></label></div>
</div>
<div class="im-guide"><ol id="im-steps"></ol><div id="im-card"></div></div>

<h3 class="im-h">Flexible or rigid? 70° or 90°?</h3>
<div class="im-scroll"><table class="im-tab"><thead><tr><th></th><th>Flexible<small>through the nose</small></th><th>Rigid 70°<small>through the mouth</small></th><th>Rigid 90°<small>through the mouth</small></th></tr></thead><tbody>
<tr><th>Position</th><td>Patient sits naturally, mouth free</td><td>Leans forward, chin up, tongue held</td><td>Upright, head nearly level, tongue held</td></tr>
<tr><th>How it is held</th><td>Thumb lever bends the tip</td><td>Handle raised, lens closer to the folds</td><td>Shaft almost horizontal, lens looks straight down</td></tr>
<tr><th>What the patient can do</th><td>Speech, singing, swallowing, breathing tasks</td><td colspan="2">Held vowels, mostly /i/. No natural speech.</td></tr>
<tr><th>Picture</th><td>Smaller and wider. Chip-tip scopes are much sharper than fibre scopes.</td><td colspan="2">Large, bright and sharp. Best for edges and the mucosal wave.</td></tr>
<tr><th>Best view of</th><td>Nose, Eustachian tube, soft palate, movement of the folds, muscle tension</td><td>Anterior commissure, below the folds, laryngeal side of the epiglottis</td><td>Back of the larynx and the folds from straight above</td></tr>
<tr><th>Anterior commissure seen<small>one clinic study of both telescopes</small></th><td>Not part of that study</td><td>92.6% of patients</td><td>82.6% of patients</td></tr>
<tr><th>Complete closure recorded<small>same speakers, quiet voice</small></th><td>81%</td><td colspan="2">47.6% with each angle. Scope and posture change what you see.</td></tr>
<tr><th>Hard when</th><td>Narrow nose, bleeding risk</td><td colspan="2">Strong gag, small mouth opening, young children</td></tr>
</tbody></table></div>

<h3 class="im-h">What the stroboscope adds</h3>
<div class="im-two"><div><b>Steady light is enough for</b><ul><li>Opening and closing of the folds (sniff and /i/)</li><li>Colour, swelling, mucus, masses</li><li>Squeezing above the folds</li><li>Nose, palate, throat and airway</li></ul></div>
<div><b>You need the stroboscope for</b><ul><li>Anything inside one cycle: the folds move over 100 times a second and steady light only shows a blur</li><li>The mucosal wave, amplitude and closure pattern</li><li>Telling a cyst from a nodule, or finding a stiff scar</li></ul></div></div>
<p class="im-note">The flash fires slightly off the voice’s own pitch, so each flash catches a slightly later moment. The eye joins the moments into slow motion. It is a sample of many cycles, not a film of one, so it works only when the voice is regular and lasts a few seconds. It works the same way on a flexible or a rigid scope.</p>
<div class="im-meas">${MEAS.map(([k, n, w, ok, d], i) => `<article data-m="${i}"><h4>${n}</h4><p>${w}</p><p><b>Expected:</b> ${ok}</p><div class="pl-chips">${Object.keys(d).map(x => `<button data-demo="${i}|${x}">${x}</button>`).join('')}</div></article>`).join('')}</div>

<h3 class="im-h" id="im-ex">Clinical example: <span id="im-cn"></span></h3>
<div id="im-case"></div>
<h4 class="im-h4">Rate it, then compare</h4>
<p class="im-note">Set the stage to the stroboscope and /i/, watch a few cycles, then rate. The items follow the VALI form (Poburka and colleagues, 2017). The answers are typical teaching values for this simulated larynx, not a scoring key for real patients.</p>
<form id="im-form"></form><p id="im-res" role="status"></p>

<details class="pl-more"><summary>Sources, picture credits and limits</summary>
<ul><li>The moving picture is a warped frame of one healthy larynx (J. P. Thomas). Lesions are drawn on it. The photographs and films under each example are real patients.</li>
<li>The head was redrawn from P. J. Lynch’s section: mouth opened, tongue brought forward and chin raised for the rigid scopes. Sizes are approximate.</li>
<li>On a real scope the front of the larynx is at the bottom and the patient’s right is on the left, as here. A mirror, and the operating microscope, show it differently.</li>
<li>This page teaches how to look. It does not replace supervised training or a medical diagnosis.</li></ul>
<p class="small mut">Views by angle: <a href="https://jamanetwork.com/journals/jamaotolaryngology/fullarticle/482999">Clinical evaluation of 70° and 90° laryngeal telescopes</a>. Closure by scope: <a href="https://pubmed.ncbi.nlm.nih.gov/37004509/">Folia Phoniatr Logop 2023</a>. Ratings: <a href="https://www.sciencedirect.com/science/article/abs/pii/S0892199716303605">Poburka, Patel &amp; Bless 2017, J Voice</a>. How strobe sampling works: Mehta, Deliyski &amp; Hillman 2010, JSLHR.</p>
<ul class="small mut" id="im-cred"></ul></details>`;

/* ---------- state ---------- */
let root, ready = false, live = false, gl = null, tool = 'flex', light = 'white', flash = 'slow', task = 'rest', cs = 'normal', demo = null, labels = true, p = 0, goal = 0, step = 0;
let pitch = .4, loud = .4, rec = null, ab = 1, tt = 0, cyc = 0, voice = 0, sq = 0, cov = 0, jit = 0, shown = '';
const base = { amp: [1, 1], wav: [1, 1], bow: [0, 0], les: [], pg: 3, irr: 0, lag: 0, fv: 0, ap: 0, red: 0, par: 0 };
const sim = () => ({ ...base, ...(demo || CASES[cs].sim) });
const voicing = () => task === 'ee' || task === 'talk' && (tt * 1.35 % 1) < .72;

function tune() {
  const c = sim(), f = { q: lerp(.95, 2.15, pitch), ps: lerp(6.5, 13, loud) * (1 + .25 * pitch), gap: .042, asym: 1, ...(c.folds || {}) };
  f.q = lerp(.95, 2.15, pitch) * (c.low || 1); if (c.folds && c.folds.ps) f.ps = c.folds.ps * lerp(.8, 1.25, loud) * (1 + .25 * pitch);
  rec = S.record(f);
}
const at = (c, ph, lag) => { const a = rec.at(c, ((ph % 1) + 1) % 1); if (!lag) return a; const b = rec.at(c, (((ph - lag) % 1) + 1) % 1); return [a[0], b[1], a[2], b[3], a[4]]; };
/* where the camera is and what it can show */
function camera() {
  const r = tool !== 'flex', near = r ? ease((p - .62) / .38) : ease((p - .86) / .14);
  const tex = tool === 'r90' ? 'a' : 'b';
  const sway = still ? 0 : 1, dx = sway * (Math.sin(tt * .7) * 5 + Math.sin(tt * 1.9) * 2), dy = sway * (Math.cos(tt * .55) * 4 + Math.sin(tt * 2.3) * 1.6);
  const Z = r ? lerp(430, tool === 'r70' ? 285 : 300, near) : lerp(470, 335, near), cy = tex === 'a' ? 345 : 345;
  return { tex, Z, C: [lerp(630, tex === 'a' ? 680 : 666, near) + dx, cy + dy], near, vis: r ? ease((p - .56) / .12) : ease((p - .785) / .055), size: r ? Math.round(clamp(ov.w * Math.min(2, devicePixelRatio || 1), 320, 860) / 20) * 20 : 330 };
}

/* ---------- drawing ---------- */
const img = {}; const pic = n => img[n] || (img[n] = Object.assign(new Image(), { src: B + n + (/^sag/.test(n) ? '.webp' : '.jpg') }));
const text = (g, s, x, y, o = {}) => { g.font = `${o.w || 600} ${o.s || 13.5}px Inter, sans-serif`; g.textAlign = o.a || 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = o.k || 'rgba(20,8,34,.82)'; g.strokeText(s, x, y); g.fillStyle = o.c || '#fff'; g.fillText(s, x, y); };
const SAG = { w: 1428, h: 1834 };
const PATH = [[-90, 905], [40, 790], [170, 700], [330, 632], [600, 616], [850, 612], [1010, 612], [1125, 672], [1196, 790], [1212, 950], [1192, 1160], [1150, 1330], [1112, 1452]];
const RIG = { r90: { tip: [1085, 905], ang: -5.8, look: 90, im: 'sag90' }, r70: { tip: [1110, 845], ang: 19.9, look: 70, im: 'sag70' } };
let LEN = null;
function along(t) { // point and direction on the path of the flexible scope
  if (!LEN) { const q = []; for (let i = 0; i < PATH.length - 1; i++) for (let k = 0; k < 14; k++) { const a = PATH[i - 1] || PATH[i], b = PATH[i], c = PATH[i + 1], d = PATH[i + 2] || c, u = k / 14; q.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u))); } q.push(PATH[PATH.length - 1]); let s = 0; LEN = q.map((v, i) => { if (i) s += Math.hypot(v[0] - q[i - 1][0], v[1] - q[i - 1][1]); return [v[0], v[1], s]; }); }
  const T = LEN[LEN.length - 1][2] * t; let i = 1; while (i < LEN.length - 1 && LEN[i][2] < T) i++; const a = LEN[i - 1], b = LEN[i], u = clamp((T - a[2]) / (b[2] - a[2] || 1)); return { i, x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
function cone(g, x, y, a, r, half, strobe) {
  const c = strobe ? '190,215,255' : '255,240,190', gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},.85)`); gr.addColorStop(.5, `rgba(${c},.32)`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a - half, a + half); g.closePath(); g.fill();
}
function sagittal(g, w, h) {
  const r = RIG[tool], im = pic(r ? r.im : 'sag'), s = Math.min(w / 1330, h / 1690), ox = w - SAG.w * s + 40 * s, oy = h - SAG.h * s + 60 * s; if (!im.complete || !im.naturalWidth) return;
  g.save(); g.translate(ox, oy); g.scale(s, s); g.drawImage(im, 0, 0, SAG.w, SAG.h);
  // level of the vocal folds
  g.lineCap = 'round'; const ang = voicing() && p > .7 ? 0 : 1; g.strokeStyle = '#fff6ec'; g.lineWidth = 17; g.beginPath(); g.moveTo(1000, 1606); g.lineTo(1158, 1628); g.stroke(); g.strokeStyle = '#d9b8a8'; g.lineWidth = 3; g.beginPath(); g.moveTo(1004, 1617); g.lineTo(1156, 1639); g.stroke();
  const fl = light === 'strobe';
  if (!r) {
    const T = along(p); cone(g, T.x, T.y, T.a, 330, .62, fl);
    g.lineJoin = 'round'; for (const [c, lw] of [['#0d0a12', 40], ['#2f2b38', 32], ['#5b5668', 9]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(-420, 1010); for (let i = 0; i < T.i; i++) g.lineTo(LEN[i][0], LEN[i][1]); g.lineTo(T.x, T.y); g.stroke(); }
    g.save(); g.translate(T.x, T.y); g.rotate(T.a); g.fillStyle = '#c9cfdb'; g.fillRect(-26, -20, 30, 40); g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(4, 0, 9, 0, 7); g.fill(); g.restore();
  } else {
    // tongue brought out and held with gauze
    const t70 = tool === 'r70'; g.save(); if (t70) { g.translate(392, 846); g.rotate(.32); g.translate(-392, -1106); }
    const tg = g.createLinearGradient(0, 1040, 0, 1220); tg.addColorStop(0, '#e98a7c'); tg.addColorStop(1, '#b9382d'); g.fillStyle = tg; g.strokeStyle = '#8a5a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(470, 1098); g.bezierCurveTo(400, 1050, 300, 1046, 226, 1086); g.bezierCurveTo(176, 1116, 168, 1196, 206, 1218); g.bezierCurveTo(260, 1236, 330, 1168, 440, 1160); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#f7f4ef'; g.strokeStyle = '#cfc8bd'; g.beginPath(); g.roundRect(150, 1062, 116, 168, 26); g.fill(); g.stroke(); g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(152, 1082 + i * 24); g.lineTo(264, 1074 + i * 24); g.stroke(); } g.restore();
    const a = r.ang * Math.PI / 180, back = (1 - ease(p / .8)) * 900, k = ease((p - .6) / .3), X = r.tip[0] - Math.cos(a) * back, Y = r.tip[1] - Math.sin(a) * back + (1 - k) * -0;
    const va = a + r.look * Math.PI / 180; if (p > .02) cone(g, X - Math.cos(a) * 18, Y + 20, va, lerp(520, 860, k), .30, fl);
    g.save(); g.translate(X, Y); g.rotate(a); const m = g.createLinearGradient(0, -32, 0, 32); m.addColorStop(0, '#f3f5f9'); m.addColorStop(.45, '#aab3c2'); m.addColorStop(1, '#6d7688'); g.fillStyle = m; g.strokeStyle = '#3c4354'; g.lineWidth = 4;
    g.beginPath(); g.roundRect(-1500, -32, 1506, 64, [0, 10, 10, 0]); g.fill(); g.stroke(); g.fillStyle = '#fffbe0'; g.beginPath(); g.ellipse(-20, 30, 15, 7, 0, 0, 7); g.fill(); g.restore();
    if (k > .5) { g.globalAlpha = (k - .5) * 2; g.strokeStyle = '#ffd166'; g.lineWidth = 5; g.setLineDash([16, 12]); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * 170, Y + Math.sin(a) * 170); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(X, Y, 120, a, va); g.stroke(); g.globalAlpha = 1; }
  }
  g.restore();
  if (r && p > .7) { const a = r.ang * Math.PI / 180, m = a + r.look * Math.PI / 360; text(g, r.look + '°', ox + (r.tip[0] + Math.cos(m) * 175) * s, oy + (r.tip[1] + Math.sin(m) * 175) * s, { a: 'center', c: '#ffd166', s: 16 }); }
  if (labels) {
    const M = r ? (tool === 'r70' ? [['Soft palate', 1330, 700, 1250, 700], ['Epiglottis', 1330, 1180, 1140, 1160], ['Vocal folds', 1330, 1690, 1165, 1630], ['Tongue, held forward', 760, 1330, 760, 1000]] : [['Soft palate', 1330, 700, 1130, 830], ['Epiglottis', 1330, 1240, 1130, 1220], ['Vocal folds', 1330, 1690, 1165, 1630], ['Tongue, held forward', 760, 1330, 760, 1180]])
      : [['Septum', 640, 360, 640, 440], ['Eustachian tube', 1330, 470, 1104, 604], ['Adenoid', 1330, 330, 1225, 560], ['Soft palate', 780, 860, 1080, 760], ['Epiglottis', 1330, 1130, 1130, 1200], ['Vocal folds', 1330, 1690, 1165, 1630]];
    for (const [n, x, y, tx, ty] of M) { const X = Math.min(w - 8, ox + x * s), Y = oy + y * s, right = x > 1200; g.strokeStyle = '#ffffffcc'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X - (right ? g.measureText(n).width * .5 : 0), Y); g.lineTo(ox + tx * s, oy + ty * s); g.stroke(); text(g, n, X, Y, { a: right ? 'right' : 'center' }); }
  }
}
/* labels on the photographs, in shares of the picture */
const PHOTO = {
 nose: { im: 'nose', by: 'hawke', note: 'Real picture, left nose. Here a large polyp fills the way to the back.', l: [['Septum', .17, .52], ['Inferior turbinate', .76, .2], ['Polyp in the choana', .47, .4], ['Floor of the nose', .47, .86]] },
 et: { im: 'eustachian', by: 'schr', note: 'Real picture, right side, 70° nasal telescope.', l: [['Eustachian tube opening', .27, .56], ['Torus tubarius', .56, .42], ['Fossa of Rosenmüller', .80, .13]] },
 epi: { im: 'epiglottis', by: 'wel1', note: 'Real picture, turned so that the front is at the bottom.', l: [['Epiglottis', .62, .68], ['Vocal folds', .57, .38], ['Arytenoids', .72, .17], ['Vallecula', .42, .77]] }
};
function flesh(g, R, a, b) { const gr = g.createRadialGradient(0, 0, R * .1, 0, 0, R); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; }
function velum(g, R) { // looking down from the nasopharynx: back wall on top, soft palate below
  const shut = voicing() ? 1 : task === 'talk' ? .3 : 0; vel += (shut - vel) * .16;
  const cy = lerp(-R * .10, -R * .30, vel), ry = lerp(R * .40, R * .035, vel), rx = lerp(R * .56, R * .40, vel);
  g.fillStyle = '#c97b70'; g.fillRect(-R, -R, 2 * R, 2 * R);
  let gr = g.createLinearGradient(0, -R, 0, R); gr.addColorStop(0, '#a9544d'); gr.addColorStop(.35, '#c4736a'); gr.addColorStop(.62, '#e6a092'); gr.addColorStop(1, '#b9625a'); g.fillStyle = gr; g.fillRect(-R, -R, 2 * R, 2 * R);
  g.strokeStyle = 'rgba(150,38,40,.32)'; g.lineWidth = 1.5; for (let i = 0; i < 9; i++) { const x = (i - 4) * R * .2, up = i % 2; g.beginPath(); g.moveTo(x, up ? -R * .95 : R * .95); g.bezierCurveTo(x + 18, up ? -R * .82 : R * .8, x - 14, up ? -R * .72 : R * .66, x * .9 + 6, up ? -R * .6 : R * .52); g.stroke(); }
  g.save(); g.translate(0, cy); g.scale(1, ry / rx); gr = g.createRadialGradient(0, 0, rx * .2, 0, 0, rx * 1.9); gr.addColorStop(0, 'rgba(24,6,6,1)'); gr.addColorStop(.36, 'rgba(44,14,13,1)'); gr.addColorStop(.52, 'rgba(96,36,33,.95)'); gr.addColorStop(.72, 'rgba(150,72,66,.45)'); gr.addColorStop(1, 'rgba(180,90,82,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx * 1.9, 0, 7); g.fill(); g.restore();
  // the free edge of the palate and the muscle ridge that lifts when it closes
  const e = cy + ry * .95, my = e + R * (.24 - .05 * vel); g.save(); g.translate(0, my); g.scale(1, .42); gr = g.createRadialGradient(0, -R * .3, R * .05, 0, 0, R * .78); gr.addColorStop(0, '#f6bfb1'); gr.addColorStop(.45, '#e39c8e'); gr.addColorStop(.8, 'rgba(214,136,124,.6)'); gr.addColorStop(1, 'rgba(206,128,118,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * .78, 0, 7); g.fill(); g.restore();
  g.fillStyle = 'rgba(255,244,238,.55)'; for (const [x, y, a, b] of [[-.16, .10, .10, .016], [.10, .15, .05, .012], [.2, .08, .03, .01], [-.05, .22, .07, .012]]) { g.beginPath(); g.ellipse(x * R, e + y * R, a * R, b * R, x * .4, 0, 7); g.fill(); }
  if (labels) { text(g, 'Back wall of the throat', 0, -R * .72, { a: 'center' }); text(g, 'Soft palate', 0, e + R * .34, { a: 'center' }); if (vel < .5) text(g, 'Way down to the larynx', 0, cy, { a: 'center', w: 500 }); else text(g, 'Closed', 0, cy - R * .1, { a: 'center', w: 500 }); }
}
function mouth(g, R) { // tongue below, palate above, uvula ahead
  g.fillStyle = flesh(g, R, '#2a0d0c', '#5a2220'); g.fillRect(-R, -R, 2 * R, 2 * R); const z = lerp(.7, 1.25, ease((p - .15) / .4));
  let gr = g.createLinearGradient(0, -R, 0, -R * .1); gr.addColorStop(0, '#d98b7e'); gr.addColorStop(1, '#9a4641'); g.fillStyle = gr; g.beginPath(); g.moveTo(-R, -R); g.lineTo(R, -R); g.lineTo(R, R * .1); g.bezierCurveTo(R * .72, -R * .42 * z, R * .3, -R * .46 * z, R * .1, -R * .34 * z); g.quadraticCurveTo(R * .07, -R * .02, 0, 0); g.quadraticCurveTo(-R * .07, -R * .02, -R * .1, -R * .34 * z); g.bezierCurveTo(-R * .3, -R * .46 * z, -R * .72, -R * .42 * z, -R, R * .1); g.fill();
  gr = g.createLinearGradient(0, R * .1, 0, R); gr.addColorStop(0, '#a9524b'); gr.addColorStop(1, '#e8a091'); g.fillStyle = gr; g.beginPath(); g.moveTo(-R, R * .45); g.bezierCurveTo(-R * .5, R * .16, R * .5, R * .16, R, R * .45); g.lineTo(R, R); g.lineTo(-R, R); g.fill();
  g.fillStyle = 'rgba(255,225,215,.22)'; for (let i = 0; i < 80; i++) { const a = (i * 137.5) % 360 / 57.3, q = Math.sqrt(i / 80) * R * .8; g.beginPath(); g.arc(Math.cos(a) * q, R * .68 + Math.sin(a) * q * .32, 1.8, 0, 7); g.fill(); }
  if (labels) { text(g, 'Soft palate and uvula', 0, -R * .5, { a: 'center' }); text(g, 'Tongue', 0, R * .6, { a: 'center' }); }
}
let vel = 0;
function over(g, w, h, cam) {
  const R = Math.min(w, h) / 2; g.save(); g.translate(w / 2, h / 2); g.beginPath(); g.arc(0, 0, R, 0, 7); g.save(); g.clip();
  const st = tool === 'flex' ? [[.10, .42, 'nose'], [.42, .555, 'et'], [.555, .665, 'velum'], [.665, .81, 'epi']] : [[.08, .60, 'mouth']];
  const cur = st.find(a => p >= a[0] && p < a[1]);
  if (p < (st[0][0])) { g.fillStyle = '#000'; g.fillRect(-R, -R, 2 * R, 2 * R); text(g, tool === 'flex' ? 'Tip outside the nose' : 'Tip outside the mouth', 0, -8, { a: 'center', k: '#000' }); text(g, 'Press “Next step” or move the scope', 0, 18, { a: 'center', w: 500, s: 13, k: '#000' }); }
  else if (cur) {
    const t = (p - cur[0]) / (cur[1] - cur[0]), fade = Math.min(1, t * 6, (1 - t) * 7 + .15); g.fillStyle = '#0a0305'; g.fillRect(-R, -R, 2 * R, 2 * R); g.globalAlpha = clamp(fade);
    if (PHOTO[cur[2]]) { const o = PHOTO[cur[2]], im = pic(o.im); if (im.complete && im.naturalWidth) { const z = lerp(1.0, 1.22, t), a = im.naturalWidth / im.naturalHeight, H = 2 * R * z * (a < 1.1 ? 1.02 : 1), Wd = H * a; g.drawImage(im, -Wd / 2, -H / 2, Wd, H); if (labels) for (const [n, x, y] of o.l) { g.font = '600 13.5px Inter, sans-serif'; const X = clamp((x - .5) * Wd, -R * .93, R * .93), Y = (y - .5) * H; const tw = g.measureText(n).width / 2 + 6, lim = Math.sqrt(Math.max(0, R * R - Y * Y)) - tw; text(g, n, clamp(X, -Math.max(0, lim), Math.max(0, lim)), Y, { a: 'center' }); } } }
    else (cur[2] === 'velum' ? velum : mouth)(g, R);
    g.globalAlpha = 1;
  } else if (labels && cam.vis > .5) {
    const T = S.TEX[cam.tex], M = T.marks, f = ([x, y]) => [(x - cam.C[0]) / cam.Z * R, (y - cam.C[1]) / cam.Z * R], c = sim(), o = ab * 105; g.globalAlpha = (cam.vis - .5) * 2;
    const put = (n, q, o2) => { const [x, y] = f(q); if (Math.hypot(x, y) < R * .9) { g.font = '600 13.5px Inter, sans-serif'; const tw = g.measureText(n).width / 2 + 6, lim = Math.sqrt(Math.max(0, R * R - y * y)) - tw; text(g, n, clamp(x, -lim, lim), y, { a: 'center', ...o2 }); } };
    put('Right arytenoid', [M.ary[0][0] - o * .5, M.ary[0][1]]); put('Left arytenoid', [M.ary[1][0] + o * .5, M.ary[1][1]]); if (c.fv < .1) { put('False fold', M.ff[0], { w: 500 }); put('False fold', M.ff[1], { w: 500 }); }
    const r = T.P0[1] + (T.P1[1] - T.P0[1]) * .56, x = T.P0[0]; put('Right vocal fold', [x - 78 - o * .5, r + 14]); put('Left vocal fold', [x + 88 + o * .5, r + 40]);
    if (M.ac && tool !== 'flex' || cam.near > .8 && M.ac) put('Anterior commissure', [M.ac[0], M.ac[1] - 26], { c: '#ffd166' }); else if (tool === 'r90') put('Epiglottis hides the front', [M.epi[0], M.epi[1] - 20], { c: '#ffd166' });
    if (ab > .5) put('Trachea', [T.P0[0], T.P0[1] + 90], { w: 500 });
  }
  g.restore(); g.globalAlpha = 1; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R - 1, 0, 7); g.stroke();
  if (cam.vis > .5 && !cur) { text(g, 'Back', 0, -R + 16, { a: 'center', w: 500, s: 12.5 }); text(g, 'Front', 0, R - 16, { a: 'center', w: 500, s: 12.5 }); }
  g.restore();
}
function hud() {
  const inside = tool === 'flex' ? p >= .81 : p >= .6, cur = tool === 'flex' ? (p < .10 ? '' : p < .42 ? 'nose' : p < .555 ? 'et' : p < .665 ? '' : p < .81 ? 'epi' : '') : ''; let s;
  if (cur) { const o = PHOTO[cur], c = src[o.by]; s = `${o.note} <a href="${c[2]}" target="_blank" rel="noopener">${c[0]}</a>, ${c[1]}`; }
  else if (!inside) s = tool === 'flex' ? (p < .10 ? 'The camera is outside.' : 'Drawing. The palate closes on /i/ and on speech sounds, and drops for nose breathing.') : (p < .08 ? 'The camera is outside.' : 'Drawing. The telescope slides over the tongue without touching it.');
  else { const v = voicing() || task === 'talk', f = rec && rec.vib ? Math.round(rec.f0) : 0, irr = sim().irr;
    s = !v ? 'No voice. ' + (light === 'strobe' ? 'Without a pitch to follow, the stroboscope gives steady light.' : 'Steady light: judge colour and movement.') : light === 'white' ? `Voice at ${f} Hz in steady light. The edges are only a blur.` : irr > .15 ? `About ${f} Hz, but irregular. The flash cannot follow the pitch, so the picture jumps.` : flash === 'lock' ? `Flash locked at ${f} Hz. The picture stands still.` : `Voice at ${f} Hz, shown as about 1 cycle per second.`;
    if (task === 'talk' && light === 'strobe') s = 'Short words are too brief for the stroboscope. Use a held vowel.'; }
  if (s !== shown) { shown = s; $('im-hud').innerHTML = s; }
}

/* ---------- clock ---------- */
let prev = 0, raf = 0, sag, ov, vis = true, slow = 0;
function frame(now) {
  raf = 0; if (!live) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now; if (!vis) return; tt += dt;
  p += (goal - p) * (1 - Math.exp(-dt * 2.6)); if (Math.abs(goal - p) < .0012) p = goal; if (document.activeElement !== $('im-p')) $('im-p').value = p;
  const c = sim(), v = voicing(), want = v ? 0 : task === 'sniff' ? ((tt * .55 % 1) < .5 ? 1.45 : .28) : .86 + .12 * Math.sin(tt * 1.7);
  ab += (want - ab) * (1 - Math.exp(-dt * (task === 'sniff' ? 9 : 8))); voice += ((v && ab < .12 ? 1 : 0) - voice) * (1 - Math.exp(-dt * 16)); sq += ((v ? 1 : 0) - sq) * (1 - Math.exp(-dt * 6));
  const cam = camera(), wantC = tool === 'r90' ? (v ? 0 : 74) : tool === 'flex' ? lerp(64, v ? 0 : 14, cam.near) : v ? 0 : 10; cov += (wantC + (c.cov || 0) * sq - cov) * .12;
  if (gl && cam.vis > 0 && gl.ready()) {
    let smp; const strobe = light === 'strobe' && v && task !== 'talk', on = voice > .5 && rec && rec.vib;
    if (!on) smp = [[0, 0, 0, 0, 0].map((x, i) => i < 4 ? (ab > .12 ? 0 : -3) : 0)];
    else if (strobe) { slow += dt; const lost = c.irr > .15; if (slow > 1 / 25) { slow = 0; cyc += 7; jit = c.irr ? (Math.random() - .5) * 2 * c.irr * (lost ? 1.6 : .5) : 0; } if (flash === 'slow') ph0 = (ph0 + dt * 1.0) % 1; smp = [at(cyc, (flash === 'slow' ? ph0 : +$('im-ph').value) + jit, c.lag)]; }
    else { cyc += 5; smp = Array.from({ length: 8 }, (_, i) => at(cyc + i, i / 8 + Math.random() * .06, c.lag)); }
    if (on && voice < .98) smp = smp.map(a => a.map((x, i) => i < 4 ? x * voice : x));
    const O = 118, L1 = ab * O; let A = [L1, L1]; if (c.par) A[1] = c.par === 1 ? lerp(24, 30, clamp(ab)) : lerp(lerp(L1, 34, c.par), L1, .0);
    const q = c.squeeze ? sq : 1;
    gl.draw({ ...cam, ab: A, bow: c.bow, amp: c.amp, wav: c.wav, mem: on ? 1 : 0, pg: lerp(c.pg, 0, clamp(ab * 2)), agap: (c.agap || 0) * sq, allgap: (c.allgap || 0) * sq, fv: c.fv * q, ap: c.ap * q, red: c.red, cover: Math.max(0, cov), gain: strobe ? 1.02 : 1.14, dark: strobe ? 0 : .8, soft: tool === 'flex' ? .4 : -.4, time: tt % 17, samples: smp, lesions: c.les });
  }
  $('im-gl').style.opacity = cam.vis;
  for (const [b, d] of [[sag, sagittal], [ov, (g, w, h) => over(g, w, h, cam)]]) if (b.w) { b.g.clearRect(0, 0, b.w, b.h); d(b.g, b.w, b.h); }
  hud(); loops(now);
}
let ph0 = 0;
function loops(now) { if (still) return; root.querySelectorAll('.im-loop').forEach(e => { const n = +e.dataset.n, i = Math.floor(now / (n === 6 ? 170 : 140)) % n; e.style.backgroundPosition = `${i / (n - 1) * 100}% 0`; }); }

/* ---------- panels ---------- */
function card() {
  const a = STEPS[tool], s = a[step], li = x => `<ul>${x.map(t => `<li>${t}</li>`).join('')}</ul>`;
  $('im-steps').innerHTML = a.map((x, i) => `<li><button data-step="${i}" ${i === step ? 'aria-current="step"' : ''}>${x.t}</button></li>`).join('');
  $('im-card').innerHTML = `<h3>${step + 1}. ${s.t}</h3><div class="im-3"><div><b>What you do</b>${li(s.d)}</div><div><b>What you say</b><p>${s.s}</p></div><div><b>What you look for</b>${li(s.l)}</div></div>`;
  $('im-back').disabled = step === 0; $('im-next').disabled = step === a.length - 1;
}
function go(i, move = true) { step = clamp(i, 0, STEPS[tool].length - 1); if (move) { goal = STEPS[tool][step].at; if (still) p = goal; } card(); }
const press = (k, v) => root.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === v));
function setTool(t) { tool = t; press('tool', t); const b = root.querySelector('[data-task=talk]'); b.disabled = t !== 'flex'; b.title = t !== 'flex' ? 'The tongue is held, so natural speech is not possible' : ''; if (b.disabled && task === 'talk') setTask('ee'); p = goal = 0; go(0); }
function setTask(t) { task = t; press('task', t); }
function setLight(l) { light = l; press('light', l); $('im-strobe').hidden = l !== 'strobe'; }
function setFlash(f) { flash = f; press('flash', f); $('im-phl').hidden = f !== 'lock'; if (f === 'lock') $('im-ph').value = ph0; }
const cite = k => { const c = src[k]; return `<a href="${c[2]}" target="_blank" rel="noopener">${c[0]}</a>, ${c[1]}`; };
function setCase(k) {
  cs = k; demo = null; press('case', k); press('demo', ''); tune(); const c = CASES[k]; $('im-cn').textContent = c.n;
  const m = c.ph.map(x => x[0] === 'v' ? `<figure><video controls muted loop playsinline preload="none" poster="${B + x[2]}.jpg" src="${VID[x[1]]}"></video><figcaption>${x[3]} <span>${cite(x[4])}</span></figcaption></figure>`
    : x[0] === 'loop' ? `<figure><div class="im-loop${x[2] === 6 ? ' wide' : ''}" data-n="${x[2]}" role="img" aria-label="${x[3]}" style="background-image:url(${B + x[1]}.jpg);background-size:${x[2] * 100}% 100%"></div><figcaption>${x[3]} <span>${cite(x[4])}</span></figcaption></figure>`
    : `<figure><img src="${B + x[1]}.jpg" alt="${x[2]}" loading="lazy"><figcaption>${x[2]} <span>${cite(x[3])}</span></figcaption></figure>`).join('');
  $('im-case').innerHTML = `<div class="im-3 im-facts"><div><b>In steady light</b><p>${c.see}</p></div><div><b>With the stroboscope</b><p>${c.st}</p></div><div><b>Choice of scope</b><p>${c.use}</p></div></div>${m ? `<div class="im-pics">${m}</div>` : ''}${c.ph.length ? '' : `<p class="im-note">${c.more ? 'No picture that I may copy here was reachable, so see the open-access original: ' + `<a href="${c.more[1]}" target="_blank" rel="noopener">${c.more[0]}</a>.` : 'Only the simulated larynx above shows this one. No openly licensed photograph was found.'}</p>`}`;
  $('im-case').querySelectorAll('video').forEach(v => v.addEventListener('error', () => { const n = document.createElement('p'); n.className = 'im-note'; n.innerHTML = `The film could not play here. <a href="${v.src}" target="_blank" rel="noopener">Open the film</a>.`; v.after(n); }));
  form();
}
function form() {
  const sl = (k, n) => ['right', 'left'].map((s, i) => `<label>${n}, ${s} fold <output>30%</output><input type="range" name="${k}${i}" min="0" max="100" step="5" value="30"></label>`).join('');
  $('im-form').innerHTML = sl('amp', 'Amplitude') + sl('wave', 'Mucosal wave') + Object.entries(FORM).map(([k, [n, o]]) => `<label>${n}<select name="${k}"><option value="">Choose</option>${o.map(x => `<option>${x}</option>`).join('')}</select></label>`).join('') + '<div><button class="dark" type="submit">Compare with typical values</button></div>'; $('im-res').textContent = '';
}
function compare(e) {
  e.preventDefault(); const f = e.target, r = CASES[cs].rate; let ok = 0, n = 0;
  const note = (el, good, t) => { let s = el.parentElement.querySelector('.im-fb'); if (!s) { s = document.createElement('span'); s.className = 'im-fb'; el.after(s); } s.className = 'im-fb ' + (good ? 'ok' : 'no'); s.textContent = (good ? 'Close. ' : '') + 'Typical: ' + t; n++; ok += good; };
  for (const k of ['amp', 'wave']) [0, 1].forEach(i => { const el = f[k + i]; note(el, Math.abs(el.value - r[k][i]) <= 15, r[k][i] + '%'); });
  for (const k in FORM) { const el = f[k], o = FORM[k][1], a = o.indexOf(el.value), b = o.indexOf(r[k]); note(el, k === 'clo' || k === 'pha' ? a === b : a >= 0 && Math.abs(a - b) <= 1, r[k]); }
  $('im-res').textContent = `${ok} of ${n} ratings are close to the typical values for this larynx.`;
}
function view(c) { const g = c.getContext('2d'), b = { g, w: 0, h: 0 }; new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1); b.w = c.clientWidth; b.h = c.clientHeight; c.width = b.w * d; c.height = b.h * d; g.setTransform(d, 0, 0, d, 0, 0); }).observe(c); return b; }
function strobeView() { if (p < .95 && goal < 1) go(STEPS[tool].length - 1); setLight('strobe'); setTask('ee'); }

function build(el) {
  root = el; root.innerHTML = HTML; ready = true; sag = view($('im-sag')); ov = view($('im-over'));
  try { gl = S.make($('im-gl'), B); } catch (e) { console.error(e); }
  if (!gl) $('im-hud').textContent = 'This browser cannot draw the camera picture (WebGL is off).';
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { rootMargin: '900px' }).observe(root.querySelector('.im-stage'));
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tool) setTool(d.tool); else if (d.light) setLight(d.light); else if (d.task) setTask(d.task); else if (d.flash) setFlash(d.flash); else if (d.step) go(+d.step); else if (d.case) setCase(d.case);
    else if (d.demo) { const [i, x] = d.demo.split('|'); if (cs !== 'normal') setCase('normal'); demo = { ...MEAS[i][4][x] }; tune(); press('demo', d.demo); strobeView(); setFlash('slow'); root.querySelector('.im-stage').scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); }
    else if (b.id === 'im-next') go(step + 1); else if (b.id === 'im-back') go(step - 1); else if (b.id === 'im-lab') { labels = !labels; b.setAttribute('aria-pressed', labels); }
  });
  $('im-p').addEventListener('input', e => { goal = p = +e.target.value; const a = STEPS[tool]; let i = 0; a.forEach((s, k) => { if (p >= s.at - .06) i = k; }); if (i !== step) go(i, false); });
  $('im-pitch').addEventListener('input', e => { pitch = +e.target.value; tune(); }); $('im-loud').addEventListener('input', e => { loud = +e.target.value; tune(); });
  const F = $('im-form'); F.addEventListener('submit', compare); F.addEventListener('input', e => { if (e.target.type === 'range') e.target.parentElement.querySelector('output').textContent = e.target.value + '%'; });
  $('im-cred').innerHTML = [['Side view of the head', 'lynch'], ['Moving larynx and normal stroboscopy', 'thomas'], ['Nose', 'hawke'], ['Eustachian tube', 'schr'], ['Epiglottis', 'wel1'], ['Breathing', 'mel'], ['Voicing', 'mel2'], ['Nodule, cyst, polyp', 'chou'], ['Polyp in theatre', 'wel'], ['Reinke’s edema', 'cardoso'], ['Paralysis films', 'wang'], ['Bowed left fold', 'kama'], ['Granuloma', 'gran'], ['White patches and cancer', 'klimza']].map(([n, k]) => `<li>${n}: ${cite(k)}. ${/^(lynch|thomas)$/.test(k) ? 'Adapted.' : 'Cropped, some turned.'}</li>`).join('');
  setTool('flex'); setLight('white'); setFlash('slow'); setCase('normal'); for (const n of ['sag', 'nose', 'eustachian', 'epiglottis']) pic(n);
}
return {
  enter(el) { if (!ready) build(el); live = true; prev = performance.now(); if (!raf) raf = requestAnimationFrame(frame); },
  leave() { live = false; if (root) root.querySelectorAll('video').forEach(v => v.pause()); },
  peek: () => ({ p, step, tool, light, task, cs, f0: rec && rec.f0 }), set: o => { if ('p' in o) goal = p = o.p; }
};
})();
