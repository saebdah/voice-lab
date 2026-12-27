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
`production-model.js` holds the physics (two-mass vocal fold model after Steinecke & Herzel 1995, and a 43-section vocal tract
with vowels fitted to Peterson & Barney 1952) and doubles as the audio worklet. `production.js` and `production.css` are the page.
The section "How we look at the larynx" is `production-imaging.js` (exam steps, examples, ratings) and `imaging-scope.js` (WebGL camera
view: a real larynx picture moved by the two-mass model). Pictures are in `imaging/`; their authors and licences are in `imaging/README.md`.
When any of these files changes, raise `V` in the `Production` block of `app.js`.
To open it to students, change the check in `Production.enter()` in `app.js` and add a link to the menu.

## Database updates (run in order in the Supabase SQL editor)

`supabase/setup.sql`, `002_recordings.sql`, `003_spot.sql`, `004_measures.sql`,
`005_voice_quality.sql`, `006_measure_assignments.sql`.
