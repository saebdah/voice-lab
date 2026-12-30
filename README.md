# Voice Listening Lab

A training app for auditory-perceptual voice evaluation (CAPE-V and GRBAS).
Students rate recordings and compare their ratings with expert clinicians.
Designed and developed by **Dr. Soud Ebdah, SLP**, Jordan University of Science and Technology,
for teaching auditory-perceptual voice evaluation in the voice disorders course. © 2026 Soud Ebdah.

Recordings and expert ratings: Walden, P. R. (2020). *Perceptual Voice Qualities Database (PVQD)*
[Dataset]. Mendeley Data. https://doi.org/10.17632/9dz247gnyb — CC BY 4.0.
Created with funding from The Voice Foundation (https://voicefoundation.org).
Audio converted to 96 kbps mono MP3 for streaming; levels unchanged.

Spreadsheet reader: SheetJS Community Edition (Apache-2.0), in `vendor/`.

## Measure page

Equipment-free voice measures recorded in the browser (audio stays on the device; only numbers are saved):
maximum phonation time, CPPS and HNR, s/z ratio, pitch range, speaking F0 with connected-speech CPPS,
and DDK (AMR, SMR, laryngeal; "count in 5 s" or "time 20 syllables").
CPPS follows Praat's PowerCepstrogram method and was checked against Praat 6.1 on PVQD recordings
(275 sustained vowels: r = 0.99, mean difference 0.2 dB). `acoustics.json` holds the app's own CPPS/HNR
for every PVQD recording, used by the chart "Your voice among the PVQD voices".

## Voice production lab (`#production`, instructors only for now)

Opened from the instructor dashboard; the database must list the account as an instructor. Students see no link to it.
The lab has two halves. **How voice works** holds the 3D larynx, power, source and filter. **Assessment** holds one tab for each kind of test. Each tab has its own address, such as `#production/source`.

| File | Part |
|---|---|
| `production.js` | Shell, tabs, shared voice and sound, Overview, Source, Filter |
| `production-larynx.js`, `.css` | 3D larynx: move the muscles, cut a nerve, find the injury, guided tour. Uses `larynx/cartilages.json` and `vendor/three.module.min.js` (three.js r170, MIT), loaded only when the tab opens |
| `production-power.js` | Power: one breath of speech, and lung pressure from /pi pi pi/ |
| `production-strobe.js`, `.css` | The stroboscope part of Endoscopy, opened by `production-imaging.js` |
| `production-imaging.js`, `imaging-scope.js` | Endoscopy (address `#production/examine`), in six parts shown one at a time: ways to see the larynx, the exam step by step (mirror, 70°, 90°, flexible), comparison, stroboscope, what to judge, clinical examples; WebGL camera view of a real larynx picture |
| `production-cases.js` | Find the problem: practice patients |
| `production-assess.js` | Assessment, all tests together: one voice on five instruments. Also the drawing, quiz and microphone helpers used by the other test tabs |
| `production-acoustics.js` | F0, jitter, shimmer, HNR and CPPS for real patients (PVQD), your own voice or a voice you build. F0, HNR and CPPS use the analysis code of the Measure page (`window.VLabMeasure`) |
| `production-aero.js` | Aerodynamics: mask and tube, /pi/ recording with faults to find, measuring, pressure against airflow, MPT and s/z |
| `production-electro.js` | EGG and EMG |
| `production-signals.js` | The numbers behind the test tabs, without any drawing. Jitter and shimmer were checked against Praat on 125 PVQD vowels (r .98 or higher for voices with jitter under 5%) |
| `production-assess.css` | Styles for the two-level menu and the test tabs |
| `production-model.js` | The physics: two-mass vocal fold model (Steinecke & Herzel 1995), vocal tract in 43 sections with vowels fitted to Peterson & Barney (1952), and speaker scaling. Also the audio worklet |
| `production.css` | Styles for the lab |

3D cartilages: HuBMAP reference organs, larynx (https://doi.org/10.48539/HBM563.KGWS.679) and trachea (https://doi.org/10.48539/HBM969.WCCJ.636), Browne & Schlehlein 2023, CC BY 4.0, from the Visible Human Male; smoothed, reduced and adjusted. Muscles, folds, lining and nerves are modelled.

Pictures: `imaging/README.md` and `stages/README.md` list authors and licences.
Picture credits and references do not appear on the pages. They are all in `credits/` of the `saebdah.github.io` repository: `index.html` for open pages, `labs.html` for pages hidden from students. Add every new picture there. When the lab opens to students, move its section from `labs.html` to `index.html`.
When any of these files changes, raise `V` in the `Production` block of `app.js` (and in `production.js` when the model changes).
To open it to students, change the check in `Production.enter()` in `app.js` and add a link to the menu.
Before that, confirm the source and licence of the four device pictures marked **Not confirmed** in `imaging/README.md`, or replace them.
To move it to its own site, copy the files above with `imaging/`, `stages/` and the few recordings named in `production-cases.js` and `production-acoustics.js`, and the `Measure` block of `app.js`; it needs only an element with the id `v-production`, the base styles of `index.html`, and a call to `ProductionLab.enter()`.

## Database updates (run in order in the Supabase SQL editor)

`supabase/setup.sql`, `002_recordings.sql`, `003_spot.sql`, `004_measures.sql`,
`005_voice_quality.sql`, `006_measure_assignments.sql`.
