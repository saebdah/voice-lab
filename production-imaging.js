/* Imaging part of the voice production lab. Mounted by production.js. Pictures and their licences: imaging/README.md */
window.ImagingLab = (() => {
const S = window.ImagingScope, B = 'imaging/', $ = i => document.getElementById(i);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };

/* ---------- the exam, step by step ---------- */
const TOOLS = { mirror: 'Mirror', r70: 'Rigid 70°', r90: 'Rigid 90°', flex: 'Flexible' };
const ROUTES = `<figure class="ex-route"><svg viewBox="0 0 600 560" role="img" aria-label="The nose cut across and seen from the front, with two ways for the scope"><image href="${B}nose-front.webp" width="600" height="560"/><g class="ln"><path d="M168 72L234 104M150 206L220 226M128 452L176 440"/></g><g class="rt"><circle cx="356" cy="478" r="18"/><circle cx="365" cy="325" r="18"/></g><g class="rn"><text x="356" y="485">1</text><text x="365" y="332">2</text></g><g class="lb"><text x="300" y="26">Septum</text><text x="118" y="62">Superior turbinate</text><text x="106" y="196">Middle turbinate</text><text x="112" y="476">Inferior turbinate</text><text x="300" y="550">Floor of the nose</text></g></svg><figcaption><b>Two ways past the turbinates</b><ol><li>Low: along the floor, between the septum and the inferior turbinate.</li><li>Higher: between the inferior and the middle turbinate.</li></ol><p>Choose the space that is open. In a trial with 111 patients, both ways worked at the first try about equally often (55% low, 53% higher). The low way left the lining unharmed more often (57% against 36%). If the floor is blocked by a spur or a swollen turbinate, use the higher way.</p><p class="im-note">Drawing, seen from the front, as if you face the patient. Sizes are approximate.</p></figcaption></figure>`;
const FLEX = [
 { at: 0, t: 'Get ready', d: ['Seat the patient upright, head slightly forward, shoulders relaxed, legs not crossed.', 'Ask about nose surgery, nosebleeds, blood thinners and allergy to anaesthetic.', 'Compare the two nostrils and choose the more open one. It can be the right or the left. Ask the patient too.', 'Decongestant and topical anaesthetic follow your clinic’s protocol. Give them time to work, often 5 to 15 minutes.', 'Defog the tip and check focus, light and which way is up.'], s: '“You will feel pressure, not sharp pain. Breathe gently through your nose.”', l: ['Which nostril is wider when the patient sniffs?'] },
 { at: .275, t: 'At the turbinates', d: ['Enter gently and keep the tip level with the floor of the nose, not pointing up.', 'Find three landmarks: the septum on one side, the inferior turbinate on the other, and the middle turbinate above it.', 'Pass beside the turbinates. Never push into one.'], s: '“Keep breathing through your nose. Tell me if you want me to stop.”', l: ['Septum: straight, or with a spur?', 'Inferior turbinate: the long, low shelf. Size and colour?', 'Middle turbinate: higher and further back', 'Mucus, polyps, crusts'], fig: ROUTES },
 { at: .42, t: 'The back of the nose', d: ['Follow the open space backward. Move only when you can see it.', 'The dark opening at the end is the choana, the door to the nasopharynx.'], s: '“You are doing well. Keep breathing through your nose.”', l: ['Back end of the inferior turbinate', 'Choana: open, or filled by swelling or a polyp?'], fig: `<figure class="ex-route one"><img src="${B}nose.jpg" alt="A large polyp fills the back of the left nose" loading="lazy"><figcaption><b>When the way is blocked</b><p>Here a large polyp fills the choana. Do not push past it. Stop, and refer to ENT.</p></figcaption></figure>` },
 { at: .53, t: 'Nasopharynx: find the Eustachian tube', d: ['Stop at the back of the nose and turn the tip to the side wall.', 'Then look up and back for the adenoid.'], s: '“Swallow once for me.” The tube opening moves and can open.', l: ['Opening of the Eustachian tube', 'Torus tubarius, the ridge behind and above it', 'Fossa of Rosenmüller, the recess behind the torus. A mass here needs an ENT opinion.'] },
 { at: .605, t: 'The velopharyngeal valve', d: ['Rest the tip above the soft palate and look down. Four walls meet here: the soft palate in front, the back wall behind, and the two side walls.', 'Press “Say /i/” and watch the soft palate rise and meet the back wall. Press “Breathe” and it drops.', 'Test speech now. The rigid scope can never show you this.'], s: '“Say sss … say pa-pa-pa … say 60, 61, 62.”', l: ['Does the palate touch the back wall?', 'Do the side walls move in?', 'Shape of closure: mostly the palate (coronal), or the side walls too (circular)', 'Bubbles or a gap during /s/ and /p/'] },
 { at: .665, t: 'Through the open valve', d: ['Ask for nose breathing, so the palate drops and the way opens.', 'Bend the tip down with the thumb lever and pass behind the soft palate.', 'Then straighten the tip, so that it does not curl into the uvula. Stay off the back wall to avoid a gag.'], s: '“Breathe in through your nose, like smelling a flower.”', l: ['An open dark space between the soft palate and the back wall', 'If it closes, wait. Ask for another breath through the nose.'] },
 { at: .72, t: 'First look down the throat', d: ['Hold still and get your bearings. The front is at the bottom of the picture.', 'Keep the tip in the middle, between the tonsils.'], s: '“Relax your shoulders and keep breathing.”', l: ['Tonsils and side walls', 'Epiglottis: the curved edge in the lower half', 'The larynx, still far away'] },
 { at: .775, t: 'Behind the tongue', d: ['Move down slowly, above the epiglottis.', 'If the tongue base covers the view, ask the patient to put out the tongue.'], s: '“Put out your tongue, please. Good.”', l: ['Tongue base and valleculae', 'Epiglottis: shape, and does it cover the view?', 'Pooled saliva'] },
 { at: .88, t: 'Home position, above the epiglottis', d: ['Hold here first and look at the whole larynx in steady light.', 'Alternate sniff and /i/ several times to test how the folds open and close.'], s: '“Sniff … say eee … sniff … say eee.”', l: ['Both arytenoids: same speed, same range?', 'Colour, swelling, mucus, masses', 'False folds squeezing in, or front-to-back squeeze'] },
 { at: 1, t: 'Close view of the folds', d: ['Pass over the epiglottis and stop above the folds. Do not touch them, and do not pass between them.', 'Switch on the stroboscope and ask for a steady /i/.', 'Then test connected speech and singing. This is the strength of the flexible scope.', 'When you finish, withdraw slowly along the same way.'], s: '“Say eee at your comfortable pitch and hold it. Now higher. Now louder. Now count to ten.”', l: ['Edges, closure and mucosal wave', 'What changes between a held vowel and speech'] }
];
const HOLD = { at: .02, t: 'Hold the tongue forward', d: ['Wrap the tip of the tongue in gauze. The gauze stops it slipping and protects it from the lower teeth.', 'Pull it forward gently with your free hand, not down onto the teeth.', 'The tongue base and the epiglottis move forward with it, and the way to the larynx opens.'], s: '“Put out your tongue. I will hold it. Breathe through your mouth.”', l: ['Space behind the tongue: watch it open in the side view', 'Lower teeth not cutting into the tongue'] };
const MIRROR = [
 { at: 0, t: 'Get ready', d: ['Seat the patient upright, leaning slightly forward, legs not crossed.', 'Warm the mirror in warm water so that it does not fog. Test it on your own skin first.', 'Point your headlight at the back of the throat.', 'Do not do this if you suspect epiglottitis or a swollen airway.'], s: '“Open wide. I will look at your voice box with a small mirror.”', l: ['How far does the mouth open?', 'Strong gag reflex, noisy breathing'] },
 HOLD,
 { at: .4, t: 'Over the tongue', d: ['Hold the mirror like a pen, glass side down.', 'Slide it in without touching the tongue.'], s: '“Breathe slowly and deeply through your mouth.”', l: ['Uvula in the midline', 'A clear path below the soft palate'], ph: 'mouth' },
 { at: .78, t: 'Rest the mirror on the uvula', d: ['Put the back of the mirror against the uvula and the soft palate, and lift them gently.', 'Tilt the mirror until the light turns down the throat and the larynx appears.', 'Stay off the back wall and the tongue base.'], s: '“Say eee.”', l: ['The picture is a reflection: the front of the larynx is at the top', 'The patient’s right fold is still on your left'] },
 { at: 1, t: 'Look, at rest and with voice', d: ['Move the mirror as little as possible. Turn it a little to each side to see the side walls.', 'Compare quiet breathing with a held /i/.', 'If it fogs, take it out, warm it and try again.'], s: '“Breathe in … say eee … breathe in … say eee.”', l: ['Tongue base, valleculae and epiglottis', 'Arytenoids: do both move?', 'Folds: colour, swelling, masses. Only you see this, and nothing is recorded.'] }
];
const rigid = a => [
 { at: 0, t: 'Get ready', d: ['Seat the patient upright, leaning slightly forward. 70° and 90° are angles of the lens, not of the shaft and not of the head.', 'Take out loose dentures. Warm or defog the lens.', 'Use topical anaesthetic only if the gag reflex needs it, following your clinic’s protocol.'], s: '“Open wide. I will rest this over your tongue. It will not go down your throat.”', l: ['How far does the mouth open?', 'Tonsil size and tongue height: they decide how easy this will be'] },
 HOLD,
 { at: .4, t: 'Over the tongue', d: ['Slide the telescope in along the midline.', 'Keep off the tongue base, the uvula and the back wall.'], s: '“Pant softly, like a dog.” Light panting calms the gag.', l: ['Uvula in the midline', 'A clear path below the soft palate'], ph: 'mouth' },
 { at: .78, t: 'Let the lens look down', d: ['Bring the tip just under the uvula and past the tip of the epiglottis, without touching either.', `The shaft does not bend. The light leaves the lens at ${a}° to it and turns down to the folds.`, 'Switch between 70° and 90° above: the shaft stays where it is, and only the lens and its light change.', 'If the epiglottis hides the front of the folds, ask for /i/.'], s: '“Say eee.” The /i/ brings the epiglottis forward.', l: ['Arytenoids at the top of the picture', 'Anterior commissure at the bottom. ' + (a === 70 ? 'In one study it was seen in 92.6% of patients with this lens, and in 82.6% with 90°.' : 'In one study it was seen in 82.6% of patients with this lens, and in 92.6% with 70°.')] },
 { at: 1, t: 'Hold still and record', d: ['Come closer until the folds fill the picture, then focus.', 'Record sniff and /i/ in steady light first. Then switch to the stroboscope.', 'Ask for at least two to three seconds of steady voice on each task.'], s: '“Say eee, comfortable and steady. Again, higher. Again, louder. Now slide up.”', l: ['Sharp edges and wave detail: the strength of the rigid telescope', 'Remember: the tongue is held, so this is not natural speech'] }
];
const STEPS = { mirror: MIRROR, flex: FLEX, r70: rigid(70), r90: rigid(90) };

/* ---------- examples ---------- */
const src = {
 thomas: ['James P. Thomas', 'CC BY 3.0', 'https://commons.wikimedia.org/wiki/File:Stroboscopy_Normal_Female_Vocal_Cords.webm'], chou: ['Chou, Chen & Chen 2024, Diagnostics 14:270', 'CC BY 4.0', 'https://doi.org/10.3390/diagnostics14030270'],
 cardoso: ['Cardoso López et al. 2026, J Pers Med 16:133', 'CC BY 4.0', 'https://doi.org/10.3390/jpm16030133'], klimza: ['Klimza et al. 2021, Front Oncol 11:772255', 'CC BY 4.0', 'https://doi.org/10.3389/fonc.2021.772255'],
 wang: ['Wang et al. 2011, PLoS ONE 6:e19128', 'CC BY 2.5', 'https://doi.org/10.1371/journal.pone.0019128'], kama: ['Kamarudin et al. 2022, Cureus 14:e27801', 'CC BY 4.0', 'https://doi.org/10.7759/cureus.27801'],
 gran: ['James P. Thomas', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Vocal_cord_granuloma.jpg'], wel: ['Welleschik', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Stimmbandpolyp1.jpg'],
 mel: ['melvil', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Vocal_folds-201611.jpg'], mel2: ['melvil', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Vocal_folds-speaking_201611.jpg'],
 hawke: ['Michael Hawke MD', 'CC BY 4.0', 'https://commons.wikimedia.org/wiki/File:CHOANAL_POLYP_PerfectlyClear.jpg'], lynch: ['Patrick J. Lynch, medical illustrator', 'CC BY 2.5', 'https://commons.wikimedia.org/wiki/File:Head_lateral_mouth_anatomy.jpg']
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
const CH = { ways: ['Ways to see it', 'Ways to see the larynx'], exam: ['Do the exam', 'Do the exam yourself'], tools: ['Compare the tools', 'Which tool, and when?'], strobe: ['Stroboscope', 'The stroboscope'], judge: ['What to judge', 'What to judge in slow motion'], cases: ['Clinical examples', 'Clinical examples'] };
const WAYS = [
 ['mirror', 'Mirror', 'A small mirror at the back of the throat reflects light down and the picture back.', 'A quick first look, with no camera'],
 ['r70', 'Rigid telescope, 70°', 'Lies over the tongue. Its lens looks 70° away from the shaft.', 'Sharp detail. Shows the front of the folds more often'],
 ['r90', 'Rigid telescope, 90°', 'Lies over the tongue. Its lens looks 90° away from the shaft.', 'Sharp detail. The same shaft, a different lens'],
 ['flex', 'Flexible scope', 'Goes through the nose, and its tip bends down behind the palate.', 'Natural speech, singing and swallowing']
];
/* rows of the comparison: mirror, 70, 90, flexible */
const TABLE = [
 ['Way in', '', 'Mouth', 'Mouth', 'Mouth', 'Nose'],
 ['Patient', '', 'Upright, leaning slightly forward, tongue held', 'Upright, leaning slightly forward, tongue held', 'Upright, leaning slightly forward, tongue held', 'Sits naturally, mouth free'],
 ['How it is held', '', 'Glass side down, its back against the uvula', 'Shaft over the tongue. The light leaves the lens at 70° to the shaft.', 'The same shaft in the same place. The light leaves the lens at 90° to it.', 'Thumb lever bends the tip'],
 ['What the patient can do', '', 'Breathing and held vowels', 'Held vowels, mostly /i/. No natural speech.', 'Held vowels, mostly /i/. No natural speech.', 'Speech, singing, swallowing, breathing tasks'],
 ['Picture', '', 'Small and reflected: the front is at the top. No recording.', 'Large, bright and sharp. Best for edges and the mucosal wave.', 'Large, bright and sharp. Best for edges and the mucosal wave.', 'Smaller and wider. Chip-tip scopes are much sharper than fibre scopes.'],
 ['Good for', '', 'A first look at colour, masses and movement', 'Edges and wave, including the front of the folds', 'Edges and wave. Zoom helps with fine detail.', 'Nose, Eustachian tube, soft palate, movement of the folds, muscle tension'],
 ['Anterior commissure seen', '121 patients, both telescopes', 'Not in this study', '92.6%', '82.6%', 'Not in this study'],
 ['Area below the folds seen', 'same study', 'Not in this study', '91.7%', '85.1%', 'Not in this study'],
 ['Laryngeal side of the epiglottis seen', 'same study', 'Not in this study', '94.2%', '84.3%', 'Not in this study'],
 ['Pyriform sinuses seen', 'same study, no clear difference', 'Not in this study', '95.0%', '92.6%', 'Not in this study'],
 ['Complete closure recorded', '21 healthy speakers, low pitch, loud voice', 'Not in this study', '47.6%', '47.6%', '81.0%. The tool itself changes what you see.'],
 ['Hard when', '', 'Strong gag, small mouth opening, noisy breathing', 'Strong gag, small mouth opening, young children', 'Strong gag, small mouth opening, young children', 'Narrow nose, bleeding risk']
];
const HTML = `<h2 id="pl-h3">Endoscopy: look at the larynx</h2>
<ol class="ex-nav" aria-label="Parts of this section">${Object.entries(CH).map(([k, c], i) => `<li><button data-ch="${k}"><i>${i + 1}</i>${c[0]}</button></li>`).join('')}</ol>

<section data-chp="ways"><h3 class="ex-t">${CH.ways[1]}</h3>
<p class="ex-p">You cannot see the larynx straight through the mouth. It lies around a corner, behind and below the tongue. Each tool gets around that corner in its own way.</p>
<div class="ex-ways">${WAYS.map(([k, n, how, best]) => `<button data-way="${k}"><canvas data-mini="${k}" role="img" aria-label="${n} in place"></canvas><b>${n}</b><span>${how}</span><span class="ex-best">${best}</span></button>`).join('')}</div></section>

<section data-chp="exam" hidden><h3 class="ex-t">${CH.exam[1]}</h3>
<p class="ex-p">Choose a tool, then go one step at a time.</p>
<div data-slot="exam"></div><div id="im-card" aria-live="polite"></div><p class="im-note">The moving larynx is simulated: a photograph of a real larynx, moved by the lab’s two-mass model. The way through the nose and throat is a 3D model made for this lab, not a film of a patient.</p></section>

<section data-chp="tools" hidden><h3 class="ex-t">${CH.tools[1]}</h3>
<div class="ex-pick">${seg('col', TOOLS, 'mirror')}</div>
<table class="im-tab" data-show="mirror"><thead><tr><th></th>${Object.entries(TOOLS).map(([k, n]) => `<th data-c="${k}">${n}</th>`).join('')}</tr></thead><tbody>
${TABLE.map(([h, sm, ...c]) => `<tr><th>${h}${sm ? `<small>${sm}</small>` : ''}</th>${c.map((x, i) => `<td data-c="${Object.keys(TOOLS)[i]}">${x}</td>`).join('')}</tr>`).join('')}
</tbody></table></section>

<section data-chp="strobe" hidden><div id="lab-strobe"></div></section>

<section data-chp="judge" hidden><h3 class="ex-t">${CH.judge[1]}</h3>
<p class="ex-p">Take one sign at a time. Compare the normal picture with the changed one.</p>
<div class="pl-chips ex-row">${MEAS.map(([k, n], i) => `<button data-meas="${i}">${n}</button>`).join('')}</div>
<div class="ex-work"><div data-slot="judge"></div><div class="im-meas">${MEAS.map(([k, n, w, ok, d], i) => `<article data-m="${i}" hidden><h4>${n}</h4><div class="pl-chips">${Object.keys(d).map(x => `<button data-demo="${i}|${x}">${x}</button>`).join('')}</div><p>${w}</p><p><b>Expected:</b> ${ok}</p></article>`).join('')}</div></div></section>

<section data-chp="cases" hidden><h3 class="ex-t">${CH.cases[1]}</h3>
<div class="pl-chips ex-row">${Object.entries(CASES).map(([k, c]) => `<button data-case="${k}" aria-pressed="${k === 'normal'}">${c.n}</button>`).join('')}</div>
<div class="ex-work"><div data-slot="cases"></div><div><h4 class="ex-cn" id="im-cn"></h4>${seg('part', { find: 'What you find', real: 'Real pictures', rate: 'Rate it' }, 'find')}
<div data-pt="find" id="im-facts"></div><div data-pt="real" id="im-case" hidden></div>
<div data-pt="rate" hidden><p class="im-note">Watch a few cycles of /i/ under the stroboscope, then rate. The items follow the VALI form (Poburka and colleagues, 2017). The answers are typical teaching values for this simulated larynx, not a scoring key for real patients.</p>
<form id="im-form"></form><p id="im-res" role="status"></p></div></div></div></section>

<div class="ex-end"><button id="ex-prev"></button><button id="ex-next" class="dark"></button></div>

<div class="pl-stage im-stage">
 <div class="pl-bar im-top" data-in="exam">${seg('tool', TOOLS, 'mirror')}<span class="sp"></span><button id="im-lab" aria-pressed="true">Labels</button></div>
 <div class="im-views">
  <figure data-v="side"><canvas id="im-sag" role="img" aria-label="Side view of the head with the scope in place"></canvas></figure>
  <figure data-v="cam" class="im-cam"><div class="im-eye"><canvas id="im-gl"></canvas><canvas id="im-over" role="img" aria-label="Camera picture of the larynx"></canvas></div></figure>
  <button id="im-swap" aria-label="Swap the large and the small picture"></button>
 </div>
 <p id="im-hud" aria-live="polite"></p>
 <div class="pl-bar im-go" data-in="exam"><button id="im-back">Back</button><span id="im-n"></span><button id="im-next" class="pl-hear">Next step</button><label class="im-sl">Position<input type="range" id="im-p" min="0" max="1" step=".002" value="0"></label></div>
 <div class="pl-bar" id="im-tasks"><span class="im-lb" data-in="exam cases">Ask the patient to</span><div data-in="exam cases">${seg('task', { rest: 'Breathe', sniff: 'Sniff', ee: 'Say /i/', talk: 'Count to ten' }, 'rest')}</div><div id="im-light" data-in="exam cases">${seg('light', { white: 'Steady light', strobe: 'Stroboscope' }, 'white')}</div><label class="im-sl">Pitch<input type="range" id="im-pitch" min="0" max="1" step=".05" value=".4"></label><label class="im-sl">Loudness<input type="range" id="im-loud" min="0" max="1" step=".05" value=".4"></label></div>
 <div class="pl-bar" id="im-strobe" hidden><span class="im-lb">Flash</span>${seg('flash', { slow: 'Slow motion', lock: 'Locked' }, 'slow')}<label class="im-sl" id="im-phl">Moment in the cycle<input type="range" id="im-ph" min="0" max="1" step=".01" value="0"></label></div>
</div>

<details class="pl-more"><summary>Sources, picture credits and limits</summary>
<ul><li>The moving picture is a warped frame of one healthy larynx (J. P. Thomas). Lesions are drawn on it. The photographs and films under each example are real patients.</li>
<li>The side view is P. J. Lynch’s medical illustration. For the mirror and the rigid telescopes, his picture was reshaped to open the mouth and bring the tongue and epiglottis forward. For the flexible scope, the septum was taken away and the turbinates and the moving soft palate were painted in, so that you can see the way. The camera pictures from the nose to the epiglottis come from a 3D model built from published anatomy. Shapes and sizes are approximate. The gloved hand, gauze, mirror and scopes were drawn for this lab. Sizes are approximate. The telescope is drawn in one position for both lenses so that you can compare them. In a real exam you adjust the position until the folds are in view.</li>
<li>On a real scope the front of the larynx is at the bottom and the patient’s right is on the left, as here. A mirror, and the operating microscope, show the front at the top.</li>
<li>This page teaches how to look. It does not replace supervised training or a medical diagnosis.</li></ul>
<p class="small mut">Mirror: <a href="https://www.merckmanuals.com/professional/ear-nose-and-throat-disorders/how-to-do-throat-procedures/how-to-do-mirror-laryngoscopy">Merck Manual, How to do mirror laryngoscopy</a>; <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3828097">Ponka &amp; Baddar 2013, Can Fam Physician</a>. Flexible scope: <a href="https://www.msdmanuals.com/en-gb/professional/ear,-nose,-and-throat-disorders/how-to-do-throat-procedures/how-to-do-flexible-laryngoscopy">MSD Manual, How to do flexible laryngoscopy</a>; <a href="https://www.olympusprofed.com/ent/laryngoscopy/809/">Olympus Professional Education</a>. The two ways through the nose: <a href="https://doi.org/10.18787/jr.2024.00032">Bidkar et al. 2024, J Rhinol</a>. Views by angle: <a href="https://jamanetwork.com/journals/jamaotolaryngology/fullarticle/482999">Clinical evaluation of 70° and 90° laryngeal telescopes</a>. A trial with 582 patients found the same direction: <a href="https://jmedsci.com/Jmedsci/article/view/1207">Junaid et al. 2021, J Med Sci</a>. Closure by scope: <a href="https://karger.com/fpl/article/75/5/324/836696/Differences-in-Glottal-Closure-and-Visibility-of">Folia Phoniatr Logop 2023</a>. Ratings: <a href="https://www.sciencedirect.com/science/article/abs/pii/S0892199716303605">Poburka, Patel &amp; Bless 2017, J Voice</a>. How strobe sampling works: Mehta, Deliyski &amp; Hillman 2010, JSLHR.</p>
<ul class="small mut" id="im-cred"></ul></details>`;

/* ---------- state ---------- */
let root, ready = false, live = false, gl = null, tool = 'mirror', ch = 'ways', out = 0, big = 'side', kept = null, meas = 0, light = 'white', flash = 'slow', task = 'rest', cs = 'normal', demo = null, labels = true, p = 0, goal = 0, step = 0;
let show = true, pitch = .4, loud = .4, rec = null, ab = 1, tt = 0, cyc = 0, voice = 0, sq = 0, cov = 0, jit = 0, shown = '';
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
  const tex = 'b', mir = tool === 'mirror';
  const sway = still ? 0 : 1, dx = sway * (Math.sin(tt * .7) * 5 + Math.sin(tt * 1.9) * 2), dy = sway * (Math.cos(tt * .55) * 4 + Math.sin(tt * 2.3) * 1.6);
  const Z = r ? lerp(mir ? 560 : 430, mir ? 400 : 285, near) : lerp(470, 335, near), cy = tex === 'a' ? 345 : 345;
  return { tex, Z, C: [lerp(630, tex === 'a' ? 680 : 666, near) + dx, cy + dy], near, vis: r ? ease((p - .56) / .12) : ease((p - .79) / .02), size: r ? Math.round(clamp(ov.w * Math.min(2, devicePixelRatio || 1), 320, 860) / 20) * 20 : 330 };
}

/* ---------- drawing ---------- */
const img = {}; const pic = n => img[n] || (img[n] = Object.assign(new Image(), { src: B + n + (/^sag|front$|^way/.test(n) ? '.webp' : '.jpg') }));
const text = (g, s, x, y, o = {}) => { g.font = `${o.w || 600} ${o.s || 13.5}px Inter, sans-serif`; g.textAlign = o.a || 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = o.k || 'rgba(20,8,34,.82)'; g.strokeText(s, x, y); g.fillStyle = o.c || '#fff'; g.fillText(s, x, y); };
const SAG = { w: 1428, h: 1834 };
const PATH = [[-90, 905], [40, 790], [170, 700], [330, 648], [600, 630], [850, 624], [1010, 618], [1125, 672], [1196, 790], [1212, 950], [1192, 1160], [1150, 1330], [1112, 1452]];
/* One shaft in one place for both telescopes. Only `look`, the angle at which the light leaves the lens, is different */
const SHAFT = { x: 1176, y: 1135, ang: 14 };
const RIG = { r90: { ...SHAFT, look: 90 }, r70: { ...SHAFT, look: 70 }, mirror: { x: 1078, y: 953, ang: 0, look: 90 } };
const FIELD = Math.PI / 6; // half of the field of view, an estimate
/* what stops the light, with the tongue held forward: back of the epiglottis, front of the airway, back wall, arytenoid region, and last the folds */
const EDGE = [[600, 1030], [764, 1058], [878, 1107], [953, 1171], [990, 1239], [981, 1304], [1028, 1290], [1064, 1189], [1070, 1189], [1079, 1229], [1084, 1264], [1081, 1328], [1066, 1421], [1034, 1500], [998, 1564], [990, 1600]], WALL = [[1253, 880], [1253, 1400], [1262, 1700]], ARY = [[1190, 1700], [1166, 1610], [1166, 1520], [1175, 1497], [1190, 1510], [1215, 1700]], FOLD = [[996, 1606], [1168, 1630]];
const SEG = [[EDGE, 0], [WALL, 0], [ARY, 0], [FOLD, 1]].flatMap(([q, f]) => q.slice(1).map((b, i) => [q[i], b, f]));
let rig = { ...RIG.r70 };
const OPEN = { x: 71.4, y: 842.5, w: 1185.2, h: 771.1, n: 15, pw: 830, ph: 540 }, HAND = { x: -821, y: 942.5, w: 1113.8, h: 685.4 };
let LEN = null;
function along(t) { // point and direction on the path of the flexible scope
  if (!LEN) { const q = []; for (let i = 0; i < PATH.length - 1; i++) for (let k = 0; k < 14; k++) { const a = PATH[i - 1] || PATH[i], b = PATH[i], c = PATH[i + 1], d = PATH[i + 2] || c, u = k / 14; q.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u))); } q.push(PATH[PATH.length - 1]); let s = 0; LEN = q.map((v, i) => { if (i) s += Math.hypot(v[0] - q[i - 1][0], v[1] - q[i - 1][1]); return [v[0], v[1], s]; }); }
  const T = LEN[LEN.length - 1][2] * t; let i = 1; while (i < LEN.length - 1 && LEN[i][2] < T) i++; const a = LEN[i - 1], b = LEN[i], u = clamp((T - a[2]) / (b[2] - a[2] || 1)); return { i, x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
function cone(g, x, y, a, r, half, strobe) {
  const c = strobe ? '190,215,255' : '255,240,190', gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},.85)`); gr.addColorStop(.5, `rgba(${c},.32)`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a - half, a + half); g.closePath(); g.fill();
}
/* mouth open. The tongue comes out, then the gauze takes hold of it */
function tongue(g) {
  const im = pic('sag-tongue'), hd = pic('sag-hand'); if (!im.naturalWidth) return;
  const t = (out < .6 ? .9 * ease(out / .6) : .9 + .1 * ease((out - .6) / .4)) * (OPEN.n - 1), i = Math.round(t), m = 3, q = OPEN.w / OPEN.pw; // m: keep clear of the neighbouring pictures in the strip
  if (i > 0) g.drawImage(im, m, i * OPEN.ph + m, OPEN.pw - 2 * m, OPEN.ph - 2 * m, OPEN.x + m * q, OPEN.y + m * q, OPEN.w - 2 * m * q, OPEN.h - 2 * m * q);
  const k = ease((out - .45) / .5); if (k > 0 && hd.naturalWidth) g.drawImage(hd, HAND.x - (1 - k) * 700, HAND.y + (1 - k) * 160, HAND.w, HAND.h);
}
/* the end of a telescope, drawn along +x with the tip at 0. The face of the lens turns with the angle, the shaft does not */
const face = look => ({ d: 46 * Math.tan((90 - look) * Math.PI / 180), t: (look - 90) * Math.PI / 180 });
function telescope(g, look, len, r) {
  const { d, t } = face(look), m = g.createLinearGradient(0, -r, 0, r); m.addColorStop(0, '#dfe4ec'); m.addColorStop(.3, '#f7f9fc'); m.addColorStop(.55, '#aab3c2'); m.addColorStop(1, '#5d6678'); g.fillStyle = m; g.strokeStyle = '#2b3140'; g.lineWidth = 3; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-len, -r); g.lineTo(-8, -r); g.quadraticCurveTo(2, -r, 2, -r + 9); g.lineTo(2, r - d); g.lineTo(-44, r); g.lineTo(-len, r); g.closePath(); g.fill(); g.stroke();
  g.save(); g.translate(-21, r - d / 2); g.rotate(t); g.fillStyle = '#fffbe0'; g.strokeStyle = '#7f8a9b'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, -1, 19, 6, 0, 0, 7); g.fill(); g.stroke(); g.restore();
}
/* light from the lens, stopped by the tissue it meets. The part of the folds that it reaches is lit */
function shine(g, x, y, va, strobe, k) {
  const N = 72, pts = [], hit = [];
  for (let i = 0; i <= N; i++) {
    const a = va - FIELD + 2 * FIELD * i / N, dx = Math.cos(a), dy = Math.sin(a); let best = 900, f = 0;
    for (const [p1, p2, fold] of SEG) { const ex = p2[0] - p1[0], ey = p2[1] - p1[1], D = dx * ey - dy * ex; if (Math.abs(D) < 1e-6) continue; const t = ((p1[0] - x) * ey - (p1[1] - y) * ex) / D, u = ((p1[0] - x) * dy - (p1[1] - y) * dx) / D; if (t > 4 && t < best && u >= 0 && u <= 1) { best = t; f = fold; } }
    pts.push([x + dx * best, y + dy * best]); if (f) hit.push(pts[i]);
  }
  const c = strobe ? '190,215,255' : '255,238,180', q = g.createRadialGradient(x, y, 0, x, y, 640); q.addColorStop(0, `rgba(${c},.9)`); q.addColorStop(.35, `rgba(${c},.5)`); q.addColorStop(1, `rgba(${c},.3)`);
  g.save(); g.globalAlpha = k; g.fillStyle = q; g.beginPath(); g.moveTo(x, y); for (const v of pts) g.lineTo(...v); g.closePath(); g.fill();
  if (hit.length > 1) { g.lineCap = 'round'; g.lineWidth = 17; g.strokeStyle = strobe ? '#dcebff' : '#ffe27a'; g.shadowColor = `rgb(${c})`; g.shadowBlur = 26; g.beginPath(); g.moveTo(...hit[0]); g.lineTo(...hit[hit.length - 1]); g.stroke(); } g.restore();
  return hit.length;
}
/* the tip, enlarged, so that the angle of the lens is easy to see */
function lensInset(g, w) {
  const R = w < 460 ? 43 : 68, z = R / 68, a = rig.ang * Math.PI / 180, l = rig.look * Math.PI / 180, r = 21, { d } = face(rig.look); g.save(); g.translate(w - R - 9, R + 9); g.fillStyle = '#0b1a1f'; g.strokeStyle = '#ffffffcc'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.stroke(); g.clip(); g.scale(z, z); g.translate(6, -24); g.rotate(a);
  const ox = -21, oy = r - d / 2, q = g.createRadialGradient(ox, oy, 0, ox, oy, 95); q.addColorStop(0, 'rgba(255,238,180,.95)'); q.addColorStop(1, 'rgba(255,238,180,.06)'); g.fillStyle = q; g.beginPath(); g.moveTo(ox, oy); g.arc(ox, oy, 95, l - FIELD, l + FIELD); g.fill(); telescope(g, rig.look, 120, r);
  g.strokeStyle = '#ffd166'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(ox, 0); g.lineTo(60, 0); g.moveTo(ox, 0); g.lineTo(ox + Math.cos(l) * 84, Math.sin(l) * 84); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(ox, 0, 42, 0, l); g.stroke(); g.restore();
  text(g, Math.round(rig.look) + '°', w - R - 9 + 36 * z, R + 9 + 16 * z, { a: 'center', c: '#ffd166', s: w < 460 ? 14 : 18 });
}
/* the soft palate rises and meets the back wall when the patient speaks */
const PAL = { x: 600, y: 410, w: 300, h: 270, n: 9, k: 1.428 };
function palate(g) { const im = pic('sag-palate'), i = Math.round(ease(vel) * (PAL.n - 1)); if (i && im.naturalWidth) g.drawImage(im, 0, i * PAL.h + 1, PAL.w, PAL.h - 2, PAL.x * PAL.k, (PAL.y + 1) * PAL.k, PAL.w * PAL.k, (PAL.h - 2) * PAL.k); }
/* the nose from the front: where the tip lies between the turbinates */
const inNose = () => tool === 'flex' && p >= .17 && p < .475;
function noseInset(g, w) {
  const im = pic('nose-front'); if (!im.naturalWidth) return; const R = w < 460 ? 52 : 84, u = R / 25.5, dot = (X, Y, c, f) => { g.beginPath(); g.arc(X * u, (22.5 - Y) * u, 1.9 * u, 0, 7); if (f) { g.fillStyle = f; g.fill(); } g.strokeStyle = c; g.stroke(); };
  g.save(); g.globalAlpha = clamp((p - .17) * 30) * clamp((.475 - p) * 60); g.translate(w - R - 9, R + 9); g.beginPath(); g.arc(0, 0, R, 0, 7); g.save(); g.clip(); g.drawImage(im, -30 * u, (22.5 - 52) * u, 60 * u, 56 * u); g.lineWidth = 1.6; g.setLineDash([3, 3]); dot(6.5, 19.5, '#ffffffcc'); g.setLineDash([]); g.lineWidth = 2; dot(5.6, 4.2, '#fff', '#ffd166'); g.restore(); g.strokeStyle = '#ffffffdd'; g.lineWidth = 2; g.stroke();
  text(g, 'From the front', 0, R + 14, { a: 'center', w: 500, s: 12 }); g.restore();
}
function sagittal(g, w, h) {
  const r = tool !== 'flex', im = pic(r ? 'sag-open' : 'sag-turb'), s = Math.max(Math.min(w / 1560, h / 1690), h / 1774), ox = w - SAG.w * s + 40 * s, oy = h - SAG.h * s + 60 * s, mini = w < 230; if (!im.complete || !im.naturalWidth) return false;
  g.save(); g.translate(ox, oy); g.scale(s, s); g.drawImage(im, 0, 0, SAG.w, SAG.h); if (r) tongue(g); else palate(g);
  // level of the vocal folds
  g.lineCap = 'round'; g.strokeStyle = '#fff6ec'; g.lineWidth = 17; g.beginPath(); g.moveTo(1000, 1606); g.lineTo(1158, 1628); g.stroke(); g.strokeStyle = '#d9b8a8'; g.lineWidth = 3; g.beginPath(); g.moveTo(1004, 1617); g.lineTo(1156, 1639); g.stroke();
  const fl = light === 'strobe'; let arc = null;
  if (!r) {
    const T = along(p); cone(g, T.x, T.y, T.a, 330, .62, fl);
    g.lineJoin = 'round'; for (const [c, lw] of [['#0d0a12', 40], ['#2f2b38', 32], ['#5b5668', 9]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(-420, 1010); for (let i = 0; i < T.i; i++) g.lineTo(LEN[i][0], LEN[i][1]); g.lineTo(T.x, T.y); g.stroke(); }
    g.save(); g.translate(T.x, T.y); g.rotate(T.a); g.fillStyle = '#c9cfdb'; g.fillRect(-26, -20, 30, 40); g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(4, 0, 9, 0, 7); g.fill(); g.restore();
  } else {
    const back = (1 - ease(p / .8)) * 1400, k = ease((p - .6) / .3);
    if (tool === 'mirror') {
      const X = rig.x - back, Y = rig.y + back * .07, D = Math.PI / 4;
      if (k > .02) { // light in through the mouth, turned down by the glass
        g.globalAlpha = k; const q = g.createLinearGradient(-500, 0, X, 0); q.addColorStop(0, 'rgba(255,240,190,.10)'); q.addColorStop(1, 'rgba(255,240,190,.62)'); g.fillStyle = q; g.beginPath(); g.moveTo(-600, Y - 34); g.lineTo(X - 38, Y - 38); g.lineTo(X + 38, Y + 38); g.lineTo(-600, Y + 34); g.fill();
        cone(g, X, Y - 40, Math.PI / 2, 860, .15, false);
        g.strokeStyle = '#ffd166'; g.lineWidth = 5; g.setLineDash([16, 12]); g.beginPath(); g.moveTo(-600, Y); g.lineTo(X, Y); g.lineTo(X + 4, 1590); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      }
      const hx = X - 66, hy = Y - 66; g.save(); g.translate(hx, hy); g.rotate(-.115); g.lineCap = 'round'; for (const [c, lw] of [['#2b3140', 21], ['#b4bdca', 15], ['#f4f7fb', 5]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(0, 0); g.lineTo(-1700, 0); g.stroke(); } g.restore();
      g.save(); g.translate(X, Y); g.rotate(D); g.fillStyle = '#4a5364'; g.beginPath(); g.ellipse(0, -7, 103, 19, 0, 0, 7); g.fill(); const m = g.createLinearGradient(-100, 0, 100, 0); m.addColorStop(0, '#f6fbff'); m.addColorStop(.45, '#b9d3df'); m.addColorStop(1, '#eaf5fa'); g.fillStyle = m; g.strokeStyle = '#8b95a5'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 4, 100, 15, 0, 0, 7); g.fill(); g.stroke(); g.restore();
    } else {
      const a = rig.ang * Math.PI / 180, X = rig.x - Math.cos(a) * back, Y = rig.y - Math.sin(a) * back, va = a + rig.look * Math.PI / 180, oy2 = 28 - face(rig.look).d / 2, lx = X - Math.cos(a) * 21 - Math.sin(a) * oy2, ly = Y - Math.sin(a) * 21 + Math.cos(a) * oy2;
      if (k > .9) shine(g, lx, ly, va, fl, (k - .9) * 10); if (p > .03 && k < 1) { g.globalAlpha = clamp((1 - k) * 10); cone(g, lx, ly, va, 420, .4, fl); g.globalAlpha = 1; }
      g.save(); g.translate(X, Y); g.rotate(a); telescope(g, rig.look, 1700, 28); g.restore();
      if (k > .5) { g.globalAlpha = (k - .5) * 2; g.strokeStyle = '#ffd166'; g.lineWidth = 5; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * 120, Y + Math.sin(a) * 120); g.moveTo(lx, ly); g.lineTo(lx + Math.cos(va) * 250, ly + Math.sin(va) * 250); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(lx, ly, 92, a, va); g.stroke(); g.globalAlpha = 1; if (mini) arc = [lx - 130, ly + 130]; }
    }
  }
  g.restore();
  if (arc) text(g, Math.round(rig.look) + '°', ox + arc[0] * s, oy + arc[1] * s, { a: 'center', c: '#ffd166', s: mini ? 15 : 17 });
  if (r && tool !== 'mirror' && !mini) lensInset(g, w); if (!mini && inNose()) noseInset(g, w);
  if (labels && !mini) {
    const M = r ? [['Soft palate', 1370, 640, 1130, 830], ['Epiglottis', 1370, 1370, 1090, 1260], ['Vocal folds', 1370, 1690, 1165, 1630], [out > .8 && w > 420 ? 'Tongue, pulled forward' : 'Tongue', 760, 1330, 760, 1330], ...(out > .95 ? [['Gauze', 130, 1410, 160, 1290]] : [])]
      : [['Middle turbinate', 640, 415, 640, 415], ['Inferior turbinate', 610, 570, 610, 570], ...(inNose() ? [] : [['Eustachian tube', 1370, 470, 1104, 604], ['Adenoid', 1370, 330, 1225, 560]]), ['Soft palate', 780, 860, 1080, lerp(760, 690, vel)], ['Epiglottis', 1370, 1130, 1130, 1200], ['Vocal folds', 1370, 1690, 1165, 1630]];
    g.font = '600 13.5px Inter, sans-serif';
    for (const [n, x, y, tx, ty] of M) { const X = Math.min(w - 8, ox + x * s), Y = oy + y * s, right = x > 1200; if (x !== tx || y !== ty) { g.strokeStyle = '#ffffffcc'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X - (right ? g.measureText(n).width * .5 : 0), Y); g.lineTo(ox + tx * s, oy + ty * s); g.stroke(); } text(g, n, X, Y, { a: right ? 'right' : 'center' }); }
  }
  return true;
}
/* the four small pictures on the first page: each tool in place */
function minis() {
  let ok = true; const was = [tool, p, out, light, labels, rig];
  root.querySelectorAll('[data-mini]').forEach(c => {
    const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) { ok = false; return; } if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); tool = c.dataset.mini; p = 1; out = 1; light = 'white'; labels = false; rig = RIG[tool] || rig;
    if (!sagittal(g, w, h) || tool !== 'flex' && !(pic('sag-tongue').naturalWidth && pic('sag-hand').naturalWidth)) ok = false;
  });
  [tool, p, out, light, labels, rig] = was; return ok;
}
/* the way through the nose and throat: pictures of a 3D model made for this lab, 53 along the way, one large one for each step,
   and the closing of the velopharyngeal valve. WPOS says where each label falls in each picture */
const WN = 53, W0 = .18, WD = .0125, WEND = .826, WSTEP = [.275, .42, .53, .605, .665, .72, .775];
const WLAB=[["Septum",0.18,0.3],["Septum",0.35,0.455],["Inferior turbinate",0.18,0.3],["Inferior turbinate",0.35,0.455],["Middle turbinate",0.18,0.31],["Floor of the nose",0.18,0.305],["Floor of the nose",0.36,0.45],["Nasopharynx",0.36,0.462],["Torus tubarius",0.5,0.555],["Eustachian tube opening",0.5,0.555],["Fossa of Rosenmüller",0.5,0.56],["Back wall of the throat",0.585,0.632],["Soft palate",0.585,0.632],["Back wall of the throat",0.65,0.692],["Soft palate",0.65,0.68],["Way down",0.65,0.692],["Back wall of the throat",0.705,0.74],["Tonsil",0.705,0.735],["Tonsil",0.705,0.735],["Tongue base",0.705,0.74],["Epiglottis",0.705,0.74],["Back wall of the throat",0.757,0.8],["Tongue base",0.757,0.79],["Epiglottis",0.757,0.82],["Vocal folds",0.757,0.82],["Arytenoids",0.757,0.82],["Piriform sinus",0.757,0.81]];
const WPOS=[[[0,-0.202,-0.126],[2,0.304,-0.167],[4,0.031,-0.554],[5,-0.045,0.525]],[[0,-0.208,-0.119],[2,0.341,-0.141],[4,0.034,-0.576],[5,-0.042,0.558]],[[0,-0.212,-0.116],[2,0.38,-0.119],[4,0.037,-0.597],[5,-0.039,0.585]],[[0,-0.216,-0.117],[2,0.417,-0.108],[4,0.04,-0.619],[5,-0.036,0.605]],[[0,-0.219,-0.118],[2,0.45,-0.096],[4,0.042,-0.639],[5,-0.033,0.62]],[[0,-0.222,-0.12],[2,0.483,-0.085],[4,0.045,-0.658],[5,-0.03,0.632]],[[0,-0.225,-0.125],[2,0.523,-0.08],[4,0.048,-0.681],[5,-0.027,0.644]],[[0,-0.229,-0.135],[2,0.584,-0.085],[4,0.053,-0.71],[5,-0.023,0.661]],[[0,-0.237,-0.159],[2,0.71,-0.122],[4,0.061,-0.76],[5,-0.016,0.692]],[[0,-0.262,-0.255],[2,1.334,-0.396],[4,0.088,-0.911],[5,0.007,0.777]],[[0,-0.339,-0.497],[4,0.139,-1.219],[5,0.055,0.998]],[[4,0.229,-1.798],[5,0.175,1.705]],[],[[1,-0.089,-0.125],[3,0.135,-0.052]],[[1,-0.096,-0.151],[3,0.158,-0.069],[6,0.017,0.278],[7,-0.005,-0.03]],[[1,-0.106,-0.181],[3,0.185,-0.087],[6,0.023,0.307],[7,-0.002,-0.038]],[[1,-0.121,-0.219],[3,0.221,-0.109],[6,0.03,0.348],[7,0.001,-0.045]],[[1,-0.144,-0.271],[3,0.27,-0.138],[6,0.038,0.406],[7,0.003,-0.053]],[[1,-0.183,-0.353],[3,0.346,-0.182],[6,0.048,0.493],[7,0.005,-0.063]],[[1,-0.259,-0.505],[3,0.485,-0.265],[6,0.063,0.641],[7,0.006,-0.076]],[[1,-0.483,-0.936],[3,0.865,-0.489],[6,0.087,0.966],[7,0.0,-0.097]],[[6,0.185,2.319],[7,-0.024,-0.129]],[[7,-0.068,-0.172]],[[7,-0.132,-0.216]],[],[[8,0.318,-0.369],[9,0.542,0.206],[10,0.131,-0.009]],[[8,0.175,-0.398],[9,0.366,0.209],[10,-0.067,-0.03]],[[8,0.026,-0.44],[9,0.186,0.191],[10,-0.279,-0.07]],[[8,-0.039,-0.463],[9,0.109,0.178],[10,-0.382,-0.095]],[[8,0.128,-0.549],[9,0.279,0.11],[10,-0.205,-0.167]],[[8,0.571,-0.784],[9,0.667,-0.0],[10,0.154,-0.338]],[[8,1.193,-0.831],[9,1.016,0.106],[10,0.517,-0.404]],[[11,-0.166,-0.575],[12,-0.171,0.661]],[[11,-0.047,-0.582],[12,-0.047,0.539]],[[11,0.0,-0.615],[12,0.0,0.47]],[[11,0.0,-0.803],[12,0.0,0.456]],[[11,0.0,-1.405],[12,0.0,0.533]],[[11,0.0,-4.43],[12,0.0,0.76],[13,0.0,-0.433],[14,0.0,0.178],[15,0.0,0.119]],[[13,0.0,-0.608],[14,0.0,0.289],[15,0.0,0.028]],[[13,0.0,-0.917],[14,0.0,0.639],[15,0.0,-0.014]],[[13,0.0,-4.282],[15,0.0,-0.031]],[[15,0.0,-0.039],[16,0.0,-0.376],[17,0.45,0.095],[18,-0.45,0.095],[19,0.0,0.279],[20,0.0,0.07]],[[16,0.0,-0.5],[17,0.584,0.145],[18,-0.584,0.145],[19,0.0,0.382],[20,0.0,0.09]],[[16,0.0,-0.693],[17,0.765,0.226],[18,-0.765,0.226],[19,0.0,0.535],[20,0.0,0.122]],[[16,0.0,-0.973],[17,0.963,0.327],[18,-0.963,0.327],[19,0.0,0.713],[20,0.0,0.156]],[[16,0.0,-1.562],[17,1.217,0.464],[18,-1.217,0.464],[19,0.0,0.946],[20,0.0,0.197]],[[21,0.0,-0.603],[22,0.0,0.526],[23,0.0,0.127],[24,0.0,-0.12],[25,0.0,-0.312],[26,0.36,-0.193]],[[21,0.0,-0.682],[22,0.0,0.634],[23,0.0,0.163],[24,0.0,-0.116],[25,0.0,-0.319],[26,0.382,-0.192]],[[21,0.0,-0.81],[22,0.0,0.796],[23,0.0,0.213],[24,0.0,-0.109],[25,0.0,-0.325],[26,0.409,-0.188]],[[21,0.0,-1.021],[22,0.0,1.052],[23,0.0,0.286],[24,0.0,-0.092],[25,0.0,-0.323],[26,0.44,-0.175]],[[21,0.0,-1.46],[23,0.0,0.387],[24,0.0,-0.066],[25,0.0,-0.314],[26,0.474,-0.154]],[[23,0.0,0.528],[24,0.0,-0.035],[25,0.0,-0.302],[26,0.513,-0.128]],[[23,0.0,0.731],[24,0.0,-0.002],[25,0.0,-0.291]]];
const WAY = { flex: [[.10, .335, 'turb'], [.335, .475, 'choana'], [.475, .565, 'et'], [.565, .64, 'valve'], [.64, .69, 'pass'], [.69, .75, 'oro'], [.75, WEND, 'tongue']], mouth: [[.08, .60, 'mouth']] };
const WSAY = { turb: 'The septum is on the left, the inferior turbinate on the right, and the middle turbinate above.', choana: 'The dark opening ahead is the choana.', et: 'The side wall behind the nose, with the opening of the Eustachian tube.', pass: 'Quiet breathing through the nose keeps the way open.', oro: 'The front is at the bottom. The larynx is ahead, below.', tongue: 'The epiglottis comes first. The vocal folds lie behind and below it.' };
const place = () => WAY[tool === 'flex' ? 'flex' : 'mouth'].find(a => p >= a[0] && p < a[1]);
const wn = i => 'way/f' + String(i).padStart(2, '0'), ok = im => im.complete && im.naturalWidth > 0;
let wayOn = false;
/* load the pictures for the step first, then the rest one after another */
function loadWay() { if (wayOn) return; wayOn = true; WSTEP.forEach((q, i) => pic('way/s' + i)); [1, 2, 3, 4, 5, 6].forEach(i => pic('way/v' + i)); let i = 0; const next = () => { if (i < WN) { const im = pic(wn(i++)); if (im.complete) next(); else im.onload = im.onerror = next; } }; next(); next(); next(); next(); }
function way(g, R, lab) {
  const put = (im, a) => { if (!ok(im) || a <= 0) return false; const q = zoom * R; g.globalAlpha = a * all; g.drawImage(im, -q, -q, 2 * q, 2 * q); return true; };
  /* the last frames grow until the model's glottis has the size of the photograph's, so that one picture turns into the other and no second larynx appears */
  const zoom = lerp(1, 2.4, ease((p - .785) / .027)), all = clamp((p - .10) / .06) * clamp((.823 - p) / .011), f = clamp((p - W0) / WD, 0, WN - 1), i = Math.floor(f), k = WSTEP.findIndex(q => Math.abs(p - q) < .006), near = k < 0 ? 0 : clamp((.006 - Math.abs(p - WSTEP[k])) / .004);
  if (near < 1 || !ok(pic('way/s' + k))) { const a = pic(wn(i)); if (ok(a)) { put(a, 1); if (i + 1 < WN) put(pic(wn(i + 1)), f - i); } else { let q = 0; WSTEP.forEach((v, n) => { if (Math.abs(v - p) < Math.abs(WSTEP[q] - p)) q = n; }); put(pic('way/s' + q), 1); } }
  if (k >= 0) put(pic('way/s' + k), near);
  if (k === 3 && vel > .01) { const e = ease(vel) * 6, n = Math.floor(e), fr = e - n; if (n) put(pic('way/v' + n), near); if (fr > .01 && n < 6) put(pic('way/v' + (n + 1)), near * fr); }
  g.globalAlpha = 1; if (!lab || p > .792) return; const m = Math.round(f), A = WPOS[m], B2 = WPOS[Math.min(WN - 1, i + 1)], A0 = WPOS[i];
  for (const [j, x, y] of A) {
    const [n, lo, hi] = WLAB[j], q0 = A0.find(q => q[0] === j), q1 = B2.find(q => q[0] === j), u = f - i, X = (q0 && q1 ? lerp(q0[1], q1[1], u) : x) * R, Y = (q0 && q1 ? lerp(q0[2], q1[2], u) : y) * R, a = clamp((p - lo + .006) / .006) * clamp((hi + .006 - p) / .006) * clamp((.93 - Math.hypot(X, Y) / R) / .05) * all; if (a <= 0) continue;
    g.font = '600 13.5px Inter, sans-serif'; const tw = g.measureText(n).width / 2 + 8, lim = Math.sqrt(Math.max(0, R * R - (Math.abs(Y) + 9) ** 2)) - tw; if (lim < 0) continue; g.globalAlpha = a; text(g, n, clamp(X, -lim, lim), Y, { a: 'center' });
  }
  if (k === 3) { g.globalAlpha = near; text(g, vel < .5 ? 'Open' : 'Closed', 0, lerp(R * .20, -R * .22, ease(vel)), { a: 'center', c: '#ffd166', s: 15 }); } g.globalAlpha = 1;
}
function flesh(g, R, a, b) { const gr = g.createRadialGradient(0, 0, R * .1, 0, 0, R); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; }
function mouth(g, R, labels) { // tongue below, palate above, uvula ahead
  g.fillStyle = flesh(g, R, '#2a0d0c', '#5a2220'); g.fillRect(-R, -R, 2 * R, 2 * R); const z = lerp(.7, 1.25, ease((p - .15) / .4));
  let gr = g.createLinearGradient(0, -R, 0, -R * .1); gr.addColorStop(0, '#d98b7e'); gr.addColorStop(1, '#9a4641'); g.fillStyle = gr; g.beginPath(); g.moveTo(-R, -R); g.lineTo(R, -R); g.lineTo(R, R * .1); g.bezierCurveTo(R * .72, -R * .42 * z, R * .3, -R * .46 * z, R * .1, -R * .34 * z); g.quadraticCurveTo(R * .07, -R * .02, 0, 0); g.quadraticCurveTo(-R * .07, -R * .02, -R * .1, -R * .34 * z); g.bezierCurveTo(-R * .3, -R * .46 * z, -R * .72, -R * .42 * z, -R, R * .1); g.fill();
  gr = g.createLinearGradient(0, R * .1, 0, R); gr.addColorStop(0, '#a9524b'); gr.addColorStop(1, '#e8a091'); g.fillStyle = gr; g.beginPath(); g.moveTo(-R, R * .45); g.bezierCurveTo(-R * .5, R * .16, R * .5, R * .16, R, R * .45); g.lineTo(R, R); g.lineTo(-R, R); g.fill();
  g.fillStyle = 'rgba(255,225,215,.22)'; for (let i = 0; i < 80; i++) { const a = (i * 137.5) % 360 / 57.3, q = Math.sqrt(i / 80) * R * .8; g.beginPath(); g.arc(Math.cos(a) * q, R * .68 + Math.sin(a) * q * .32, 1.8, 0, 7); g.fill(); }
  if (labels) { text(g, 'Soft palate and uvula', 0, -R * .5, { a: 'center' }); text(g, 'Tongue', 0, R * .6, { a: 'center' }); }
}
let vel = 0;
function over(g, w, h, cam) {
  const R = Math.min(w, h) / 2, mir = tool === 'mirror', labels = show && w > 230; g.save(); g.translate(w / 2, h / 2); g.beginPath(); g.arc(0, 0, R, 0, 7); g.save(); g.clip();
  const st = WAY[tool === 'flex' ? 'flex' : 'mouth'], cur = place();
  if (p < (st[0][0])) { g.fillStyle = '#000'; g.fillRect(-R, -R, 2 * R, 2 * R); if (w > 230) { text(g, tool === 'flex' ? 'Tip outside the nose' : mir ? 'Mirror outside the mouth' : 'Tip outside the mouth', 0, -8, { a: 'center', k: '#000' }); text(g, 'Press “Next step”', 0, 18, { a: 'center', w: 500, s: 13, k: '#000' }); } }
  else if (cur) {
    if (tool === 'flex') { if (p < WEND - .02) { g.fillStyle = '#050203'; g.fillRect(-R, -R, 2 * R, 2 * R); } way(g, R, labels); }
    else { const t = (p - cur[0]) / (cur[1] - cur[0]); g.fillStyle = '#0a0305'; g.fillRect(-R, -R, 2 * R, 2 * R); g.globalAlpha = Math.min(1, t * 8) * (1 - clamp((t - .75) * 4) * .85); mouth(g, R, labels); g.globalAlpha = 1; }
  } else if (labels && cam.vis > .5) {
    const T = S.TEX[cam.tex], M = T.marks, f = ([x, y]) => [(x - cam.C[0]) / cam.Z * R, (y - cam.C[1]) / cam.Z * R * (mir ? -1 : 1)], c = sim(), o = ab * 105; g.globalAlpha = (cam.vis - .5) * 2;
    const put = (n, q, o2) => { const [x, y] = f(q); if (Math.hypot(x, y) < R * .9) { g.font = '600 13.5px Inter, sans-serif'; const tw = g.measureText(n).width / 2 + 6, lim = Math.sqrt(Math.max(0, R * R - y * y)) - tw; text(g, n, clamp(x, -lim, lim), y, { a: 'center', ...o2 }); } };
    put('Right arytenoid', [M.ary[0][0] - o * .5, M.ary[0][1]]); put('Left arytenoid', [M.ary[1][0] + o * .5, M.ary[1][1]]); if (c.fv < .1) { put('False fold', [M.ff[0][0] - 14, M.ff[0][1] - 34], { w: 500 }); put('False fold', [M.ff[1][0] + 14, M.ff[1][1] - 34], { w: 500 }); }
    const r = T.P0[1] + (T.P1[1] - T.P0[1]) * .56, x = T.P0[0]; put('Right vocal fold', [x - 78 - o * .5, r + 14]); put('Left vocal fold', [x + 88 + o * .5, r + 40]);
    if (!mir && (tool === 'r90' ? cov < 20 : true) && (M.ac && tool !== 'flex' || cam.near > .8 && M.ac)) put('Anterior commissure', [M.ac[0], M.ac[1] - 26], { c: '#ffd166' }); 
    if (ab > .5) put('Trachea', [T.P0[0], T.P0[1] + 90], { w: 500 });
  }
  g.restore(); g.globalAlpha = 1; g.strokeStyle = mir ? '#c3ccd8' : '#000'; g.lineWidth = mir ? Math.max(4, R * .045) : 3; g.beginPath(); g.arc(0, 0, R - g.lineWidth / 2, 0, 7); g.stroke();
  if (cam.vis > .5 && !cur && w > 230) { text(g, mir ? 'Front' : 'Back', 0, -R + 16, { a: 'center', w: 500, s: 12.5 }); text(g, mir ? 'Back' : 'Front', 0, R - 16, { a: 'center', w: 500, s: 12.5 }); }
  g.restore();
}
function hud() {
  const at1 = place(), cur = tool === 'flex' && at1 ? at1[2] : '', inside = tool === 'flex' ? p >= WEND : p >= .6; let s;
  if (cur) s = cur === 'valve' ? (task === 'ee' ? 'On /i/ the soft palate rises and closes the valve.' : task === 'talk' ? 'In speech the valve closes, and opens again for nasal sounds.' : 'Quiet breathing. The soft palate is down and the valve is open.') : WSAY[cur];
  else if (!inside) s = tool === 'flex' ? 'The camera is outside.' : (p < .08 ? (tool === 'mirror' ? 'The mirror is outside.' : 'The telescope is outside.') : `The ${tool === 'mirror' ? 'mirror' : 'telescope'} slides over the tongue without touching it.`);
  const v = voicing() || task === 'talk', f = rec && rec.vib ? Math.round(rec.f0) : 0; if (!cur && inside) { const irr = sim().irr;
    s = !v ? 'No voice. ' + (light === 'strobe' ? 'Without a pitch to follow, the stroboscope gives steady light.' : 'Steady light: judge colour and movement.') : light === 'white' ? `Voice at ${f} Hz in steady light. The edges are only a blur.` : irr > .15 ? `About ${f} Hz, but irregular. The flash cannot follow the pitch, so the picture jumps.` : flash === 'lock' ? `Flash locked at ${f} Hz. The picture stands still.` : `Voice at ${f} Hz, shown as about 1 cycle per second.`;
    if (task === 'talk' && light === 'strobe') s = 'Short words are too brief for the stroboscope. Use a held vowel.'; }
  if (inside && tool === 'mirror') s = 'A reflection: the front of the larynx is at the top. ' + (v ? `Voice at ${f} Hz.` : 'No voice.');
  if (s !== shown) { shown = s; $('im-hud').innerHTML = s; }
}

/* ---------- clock ---------- */
const STAGE = { exam: 1, judge: 1, cases: 1 }; let mini = false, miniAt = 0;
let prev = 0, raf = 0, sag, ov, vis = true, slow = 0;
function frame(now) {
  raf = 0; if (!live) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now; if (!vis) return; tt += dt;
  if (ch === 'ways') { if (!mini && now - miniAt > 250) { miniAt = now; mini = minis(); } return; } if (!STAGE[ch]) { loops(now); return; }
  const e = 1 - Math.exp(-dt * 5), R0 = RIG[tool]; if (R0) for (const k in R0) rig[k] = still ? R0[k] : lerp(rig[k], R0[k], e);
  const wantOut = tool !== 'flex' && goal > .01 ? 1 : 0; out = still ? wantOut : clamp(out + (wantOut ? dt : -dt) / 1.5);
  const aim = tool !== 'flex' && out < .97 ? Math.min(goal, .02) : goal; p += (aim - p) * (1 - Math.exp(-dt * 2.6)); if (Math.abs(goal - p) < .0012) p = goal; if (document.activeElement !== $('im-p')) $('im-p').value = p;
  { const shut = task === 'ee' ? 1 : task === 'talk' ? .62 + .38 * Math.sin(tt * 6.1) : 0; vel += (shut - vel) * (1 - Math.exp(-dt * 7)); }
  const c = sim(), v = voicing(), want = v ? 0 : task === 'sniff' ? ((tt * .55 % 1) < .5 ? 1.45 : .28) : .86 + .12 * Math.sin(tt * 1.7);
  ab += (want - ab) * (1 - Math.exp(-dt * (task === 'sniff' ? 9 : 8))); voice += ((v && ab < .12 ? 1 : 0) - voice) * (1 - Math.exp(-dt * 16)); sq += ((v ? 1 : 0) - sq) * (1 - Math.exp(-dt * 6));
  const cam = camera(), wantC = tool === 'r90' ? (v ? 0 : 46) : tool === 'flex' ? lerp(20, v ? 0 : 14, cam.near) : v ? 0 : 10; cov += (wantC + (c.cov || 0) * sq - cov) * .12;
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
  $('im-gl').style.opacity = cam.vis; $('im-gl').style.transform = tool === 'mirror' ? 'scaleY(-1)' : '';
  for (const [b, d] of [[sag, sagittal], [ov, (g, w, h) => over(g, w, h, cam)]]) if (b.w) { b.g.clearRect(0, 0, b.w, b.h); d(b.g, b.w, b.h); }
  hud(); loops(now);
}
let ph0 = 0;
function loops(now) { if (still) return; root.querySelectorAll('.im-loop').forEach(e => { const n = +e.dataset.n, i = Math.floor(now / (n === 6 ? 170 : 140)) % n; e.style.backgroundPosition = `${i / (n - 1) * 100}% 0`; }); }

/* ---------- panels ---------- */
function card() {
  const a = STEPS[tool], s = a[step], li = x => `<ul>${x.map(t => `<li>${t}</li>`).join('')}</ul>`;
  $('im-n').textContent = `Step ${step + 1} of ${a.length}`;
  $('im-card').innerHTML = `<h3>${s.t}</h3><div class="im-3"><div><b>What you do</b>${li(s.d)}</div><div><b>What you say</b><p>${s.s}</p></div><div><b>What you look for</b>${li(s.l)}</div></div>${s.fig || ''}`;
  $('im-back').disabled = step === 0; $('im-next').disabled = step === a.length - 1; bars();
}
/* controls appear only when they can do something */
function bars() {
  const at0 = STEPS[tool][step].at, near = ch !== 'exam' || (tool === 'flex' ? at0 > .8 || at0 === .605 : at0 > .7);
  if (!near && ch === 'exam' && tool === 'flex' && task !== 'rest') setTask('rest');
  $('im-tasks').hidden = !near; $('im-light').hidden = tool === 'mirror' || ch === 'exam' && step < STEPS[tool].length - 1; $('im-strobe').hidden = light !== 'strobe' || !near;
  root.querySelectorAll('.im-stage [data-in]').forEach(e => { if (e.id !== 'im-light') e.hidden = !e.dataset.in.split(' ').includes(ch); }); if (ch === 'judge') $('im-light').hidden = true;
}
function go(i, move = true) { step = clamp(i, 0, STEPS[tool].length - 1); if (move) { goal = STEPS[tool][step].at; if (still) p = goal; } if (step < STEPS[tool].length - 1 && ch === 'exam' && light === 'strobe') setLight('white'); card(); }
/* one part of the section at a time. The stage moves to the part that needs it */
function chapter(k, top = true) {
  const was = ch, keys = Object.keys(CH), i = keys.indexOf(k); ch = k; const work = k === 'judge' || k === 'cases', wasWork = was === 'judge' || was === 'cases';
  root.querySelectorAll('[data-chp]').forEach(e => { e.hidden = e.dataset.chp !== k; }); root.querySelectorAll('[data-ch]').forEach(b => { if (b.dataset.ch === k) { b.setAttribute('aria-current', 'step'); if (top) { const n = b.closest('.ex-nav'); n.scrollLeft = b.offsetLeft - n.offsetLeft - 20; } } else b.removeAttribute('aria-current'); });
  const st = root.querySelector('.im-stage'), slot = root.querySelector(`[data-slot="${k}"]`); st.hidden = !slot; if (slot) slot.append(st); st.classList.toggle('only-cam', work);
  if (work && !wasWork) { kept = { tool, step, light, task, cs }; tool = 'r70'; p = goal = 1; out = 1; step = STEPS.r70.length - 1; setLight('strobe'); setTask('ee'); }
  if (!work && wasWork && kept) { const o = kept; kept = null; tool = o.tool; step = o.step; setLight(o.light); setTask(o.task); p = goal = STEPS[tool][step].at; out = +(tool !== 'flex' && step > 0); if (cs !== 'normal' || demo) setCase('normal'); }
  if (k === 'judge') judge(meas); else if (k === 'cases' && was === 'judge') setCase('normal');
  if (k === 'exam') { toolUi(); card(); } bars(); mini = false; if (k !== 'cases') root.querySelectorAll('video').forEach(v => v.pause());
  const S2 = window.StrobeLab; if (S2) { if (k === 'strobe') S2.enter($('lab-strobe')); else S2.leave(); }
  $('ex-prev').hidden = i === 0; $('ex-next').hidden = i === keys.length - 1; if (i) $('ex-prev').textContent = 'Back: ' + CH[keys[i - 1]][0]; if (i < keys.length - 1) $('ex-next').textContent = 'Next: ' + CH[keys[i + 1]][0];
  if (top) { const y = root.getBoundingClientRect().top + scrollY - 60; if (scrollY > y) scrollTo({ top: y, behavior: 'instant' }); }
}
function judge(i) { meas = i; if (cs !== 'normal') setCase('normal'); press('meas', String(i)); root.querySelectorAll('[data-m]').forEach(a => { a.hidden = +a.dataset.m !== i; }); showDemo(i, Object.keys(MEAS[i][4])[0]); }
function showDemo(i, x) { demo = { ...MEAS[i][4][x] }; tune(); press('demo', `${i}|${x}`); setLight('strobe'); setTask('ee'); setFlash('slow'); }
function part(k) { press('part', k); root.querySelectorAll('[data-pt]').forEach(e => { e.hidden = e.dataset.pt !== k; }); if (k === 'rate') { setLight('strobe'); setTask('ee'); } }
const press = (k, v) => root.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === v));
function toolUi() { press('tool', tool); const b = root.querySelector('[data-task=talk]'); b.disabled = tool !== 'flex'; b.title = tool !== 'flex' ? 'The tongue is held, so natural speech is not possible' : ''; if (b.disabled && task === 'talk') setTask('ee'); }
/* between 70° and 90° the step stays, so only the telescope changes and the head does not */
function setTool(t) { const both = t[0] === 'r' && tool[0] === 'r', mouth = t !== 'flex' && tool !== 'flex'; tool = t; if (t === 'flex') loadWay(); if (t === 'mirror') setLight('white'); toolUi(); if (both) go(step); else { p = goal = 0; if (!mouth) out = 0; if (RIG[t]) rig = { ...RIG[t] }; go(0); } }
function setTask(t) { task = t; press('task', t); }
function setLight(l) { light = l; press('light', l); bars(); }
function setFlash(f) { flash = f; press('flash', f); $('im-phl').hidden = f !== 'lock'; if (f === 'lock') $('im-ph').value = ph0; }
const cite = k => { const c = src[k]; return `<a href="${c[2]}" target="_blank" rel="noopener">${c[0]}</a>, ${c[1]}`; };
function setCase(k) {
  cs = k; demo = null; press('case', k); press('demo', ''); tune(); const c = CASES[k]; $('im-cn').textContent = c.n;
  const m = c.ph.map(x => x[0] === 'v' ? `<figure><video controls muted loop playsinline preload="none" poster="${B + x[2]}.jpg" src="${VID[x[1]]}"></video><figcaption>${x[3]} <span>${cite(x[4])}</span></figcaption></figure>`
    : x[0] === 'loop' ? `<figure><div class="im-loop${x[2] === 6 ? ' wide' : ''}" data-n="${x[2]}" role="img" aria-label="${x[3]}" style="background-image:url(${B + x[1]}.jpg);background-size:${x[2] * 100}% 100%"></div><figcaption>${x[3]} <span>${cite(x[4])}</span></figcaption></figure>`
    : `<figure><img src="${B + x[1]}.jpg" alt="${x[2]}" loading="lazy"><figcaption>${x[2]} <span>${cite(x[3])}</span></figcaption></figure>`).join('');
  $('im-facts').innerHTML = `<div class="im-facts"><div><b>In steady light</b><p>${c.see}</p></div><div><b>With the stroboscope</b><p>${c.st}</p></div><div><b>Choice of scope</b><p>${c.use}</p></div></div>`;
  $('im-case').innerHTML = `${m ? `<div class="im-pics">${m}</div>` : ''}${c.ph.length ? '' : `<p class="im-note">${c.more ? 'No picture that I may copy here was reachable, so see the open-access original: ' + `<a href="${c.more[1]}" target="_blank" rel="noopener">${c.more[0]}</a>.` : 'Only the simulated larynx above shows this one. No openly licensed photograph was found.'}</p>`}`;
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

function build(el) {
  root = el; root.innerHTML = HTML; ready = true; sag = view($('im-sag')); ov = view($('im-over'));
  try { gl = S.make($('im-gl'), B); } catch (e) { console.error(e); }
  if (!gl) $('im-hud').textContent = 'This browser cannot draw the camera picture (WebGL is off).';
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { rootMargin: '200px' }).observe(root);
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (b.id === 'im-swap') { big = big === 'side' ? 'cam' : 'side'; root.querySelector('.im-views').classList.toggle('cam-big', big === 'cam'); return; }
    if (d.ch) return chapter(d.ch); if (d.way) { chapter('exam'); return setTool(d.way); } if (d.col) { press('col', d.col); root.querySelector('.im-tab').dataset.show = d.col; return; } if (d.meas) return judge(+d.meas); if (d.part) return part(d.part);
    if (b.id === 'ex-prev' || b.id === 'ex-next') { const a = Object.keys(CH); return chapter(a[a.indexOf(ch) + (b.id === 'ex-next' ? 1 : -1)]); }
    if (d.tool) setTool(d.tool); else if (d.light) setLight(d.light); else if (d.task) setTask(d.task); else if (d.flash) setFlash(d.flash); else if (d.case) setCase(d.case);
    else if (d.demo) { const [i, x] = d.demo.split('|'); showDemo(+i, x); }
    else if (b.id === 'im-next') go(step + 1); else if (b.id === 'im-back') go(step - 1); else if (b.id === 'im-lab') { show = labels = !labels; b.setAttribute('aria-pressed', labels); }
  });
  $('im-p').addEventListener('input', e => { goal = p = +e.target.value; const a = STEPS[tool]; let i = 0; a.forEach((s, k) => { if (p >= s.at - .06) i = k; }); if (i !== step) go(i, false); });
  $('im-pitch').addEventListener('input', e => { pitch = +e.target.value; tune(); }); $('im-loud').addEventListener('input', e => { loud = +e.target.value; tune(); });
  const F = $('im-form'); F.addEventListener('submit', compare); F.addEventListener('input', e => { if (e.target.type === 'range') e.target.parentElement.querySelector('output').textContent = e.target.value + '%'; });
  $('im-cred').innerHTML = [['Side view of the head', 'lynch'], ['Moving larynx and normal stroboscopy', 'thomas'], ['Polyp in the nose', 'hawke'], ['Breathing', 'mel'], ['Voicing', 'mel2'], ['Nodule, cyst, polyp', 'chou'], ['Polyp in theatre', 'wel'], ['Reinke’s edema', 'cardoso'], ['Paralysis films', 'wang'], ['Bowed left fold', 'kama'], ['Granuloma', 'gran'], ['White patches and cancer', 'klimza']].map(([n, k]) => `<li>${n}: ${cite(k)}. ${/^(lynch|thomas)$/.test(k) ? 'Adapted.' : 'Cropped, some turned.'}</li>`).join('');
  setTool('mirror'); setLight('white'); setFlash('slow'); setCase('normal'); chapter('ways', false); new ResizeObserver(() => { mini = false; }).observe(root); for (const n of ['sag-turb', 'sag-palate', 'nose-front', 'sag-open', 'sag-tongue', 'sag-hand']) pic(n);
}
return {
  enter(el) { if (!ready) build(el); live = true; prev = performance.now(); if (!raf) raf = requestAnimationFrame(frame); if (ch === 'strobe' && window.StrobeLab) StrobeLab.enter($('lab-strobe')); },
  leave() { live = false; if (window.StrobeLab) StrobeLab.leave(); if (root) root.querySelectorAll('video').forEach(v => v.pause()); },
  chapter, peek: () => ({ ch, out, p, step, tool, light, task, cs, f0: rec && rec.f0 }), set: o => { if ('p' in o) goal = p = o.p; }
};
})();
