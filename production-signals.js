/* Voice production lab: the signals behind the Assessment part. No drawing here, so it can be tested on its own.
   Perturbation: periods found by waveform matching, then jitter and shimmer (local), following the definitions in Praat's manual.
   EGG: contact area worked out from the lab's two-mass folds. EMG: motor unit potentials added one by one. */
window.VoiceSignals = (() => {
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const seeded = z => () => (z = z * 16807 % 2147483647) / 2147483647;

/* ---------- periods: start at the loudest cycle in the middle and step out both ways, each time to the best match ---------- */
function pulses(d, sr, f0At) { // f0At(sample) gives a rough pitch in Hz, 0 where there is no voice
  const n = d.length, out = [], mid = n >> 1; let f = f0At(mid); if (!f) for (let k = 1; k < n / 2 && !f; k += sr * .01) f = f0At(mid + k | 0) || f0At(mid - k | 0); if (!f) return out;
  let T = sr / f, best = mid, hi = 0, sum = 0; for (let i = Math.max(0, mid - T | 0); i < Math.min(n, mid + T); i++) if (Math.abs(d[i]) > hi) { hi = Math.abs(d[i]); best = i; }
  const at = x => { const i = Math.floor(x), u = x - i; return i < 0 || i + 1 >= n ? 0 : d[i] + (d[i + 1] - d[i]) * u; };
  const match = (t, T, dir) => { // cross-correlate one period around t with the signal one period away
    const h = T / 2, m = Math.max(24, Math.round(T)), st = T / m, ref = []; let e1 = 0; for (let i = 0; i < m; i++) { const v = at(t - h + i * st); ref.push(v); e1 += v * v; }
    const cor = q => { let c = 0, e2 = 0; for (let i = 0; i < m; i++) { const v = at(q - h + i * st); c += ref[i] * v; e2 += v * v; } return c / Math.sqrt(e1 * e2 + 1e-20); };
    let b = -2, bi = 0; const lo = Math.round(T * .8), up = Math.round(T * 1.25), r = {}; for (let k = lo; k <= up; k++) { const c = r[k] = cor(t + dir * k); if (c > b) { b = c; bi = k; } }
    if (bi <= lo || bi >= up) return [bi, b]; const y1 = r[bi - 1], y3 = r[bi + 1], den = y1 - 2 * b + y3; return [bi + (den ? .5 * (y1 - y3) / den : 0), b];
  };
  for (const dir of [-1, 1]) { let t = best, P = T; const q = []; for (let k = 0; k < 4000; k++) { const g = f0At(t | 0); if (g) P = sr / g; const [L, c] = match(t, P, dir); t += dir * L; if (t < P || t > n - P || !f0At(t | 0)) break; if (c < .3) { q.push([t, c]); continue; } q.push([t, c]); } dir < 0 ? out.push(...q.reverse(), [best, 1]) : out.push(...q); }
  return out.map(x => x[0]);
}
/* loudness of one cycle: Hann-weighted RMS that reaches a fifth of the neighbouring periods to each side */
function strength(d, t, p1, p2) { const a = Math.max(0, Math.floor(t - .2 * p1)), b = Math.min(d.length - 1, Math.ceil(t + .2 * p2)); let s = 0, w = 0; for (let i = a; i <= b; i++) { const u = (i - t) / (i < t ? .2 * p1 : .2 * p2), h = .5 + .5 * Math.cos(Math.PI * clamp(u, -1, 1)); s += h * d[i] * d[i]; w += h; } return Math.sqrt(s / (w || 1)); }
/* rough pitch for the steps above. Short gaps are bridged, and a track that sits one octave too high is put right */
function guide(d, sr, track, hop, off = .02) {
  let v = track.map((f, i) => [i, f]).filter(x => x[1] > 0); if (v.length < 8) return null;
  const like = (i, f) => { const L = sr / f, c = Math.round((i * hop + off) * sr), W = Math.round(1.5 * L); let b = -1; for (let l = Math.round(L * .95); l <= L * 1.05; l++) { let x = 0, y = 0, z = 0; for (let j = -W; j < W; j += 2) { const p = d[c + j] || 0, r = d[c + j + l] || 0; x += p * r; y += p * p; z += r * r; } b = Math.max(b, x / Math.sqrt(y * z + 1e-20)); } return b; };
  const every = Math.max(1, Math.floor(v.length / 60)), some = v.filter((_, k) => k % every === 0).map(([i, f]) => f / 2 > 60 && like(i, f / 2) > like(i, f) + .01 ? f / 2 : f).sort((a, b) => a - b), mid = some[some.length >> 1];
  v = v.map(([i, f]) => [i, [f, f / 2, f * 2].reduce((a, b) => Math.abs(Math.log(b / mid)) < Math.abs(Math.log(a / mid)) ? b : a)]).filter(x => Math.abs(Math.log2(x[1] / mid)) < .5); if (v.length < 8) return null;
  const g = new Float32Array(track.length); let k = 0; for (let i = 0; i < g.length; i++) { while (k < v.length - 2 && v[k + 1][0] < i) k++; const a = v[k], b = v[k + 1]; g[i] = i <= a[0] ? a[1] : i >= b[0] ? b[1] : a[1] + (b[1] - a[1]) * (i - a[0]) / (b[0] - a[0]); }
  return i => { const x = (i / sr - off) / hop; return x < -3 || x > g.length + 2 ? 0 : g[clamp(Math.round(x), 0, g.length - 1)]; };
}
function perturb(d, sr, f0At) {
  const t = pulses(d, sr, f0At), T = t.slice(1).map((x, i) => (x - t[i]) / sr); if (T.length < 6) return null;
  let dj = 0, nj = 0; const good = []; for (let i = 1; i < T.length; i++) { const r = T[i] / T[i - 1]; if (T[i] < 1e-4 || T[i] > .02 || r > 1.3 || r < 1 / 1.3) continue; dj += Math.abs(T[i] - T[i - 1]); nj++; good.push(T[i]); }
  const A = t.map((x, i) => i && i < t.length - 1 ? strength(d, x, x - t[i - 1], t[i + 1] - x) : null); let ds = 0, ns = 0; const ga = A.filter(x => x > 0);
  for (let i = 2; i < t.length - 1; i++) { const r = A[i] / A[i - 1]; if (!(r < 1.6 && r > 1 / 1.6)) continue; ds += Math.abs(A[i] - A[i - 1]); ns++; }
  return { t, T, A, jitter: nj ? 100 * dj / nj / avg(good) : null, shimmer: ns ? 100 * ds / ns / avg(ga) : null, skipped: 1 - nj / (T.length - 1), cover: (t[t.length - 1] - t[0]) / d.length };
}

/* ---------- a voice made to order: a train of pulses with known irregularity, through a vowel filter ---------- */
function build({ f0 = 120, jitter = .4, shimmer = 2, noise = 0, sec = 2.2, sr = 44100, F = [730, 1090, 2440, 3400], seed = 7 }) {
  const n = Math.round(sec * sr), x = new Float32Array(n), rnd = seeded(seed), gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
  const env = new Float32Array(n), at = [], T0 = sr / f0; let t = T0 * .5;
  /* independent steps of size s give a mean cycle-to-cycle difference of 2s/sqrt(pi) */
  const sj = jitter / 100 * Math.sqrt(Math.PI) / 2, ss = shimmer / 100 * Math.sqrt(Math.PI) / 2;
  while (t < n - 2) {
    const T = T0 * clamp(1 + sj * gauss(), .6, 1.5), a = clamp(1 + ss * gauss(), .1, 2.2), open = .6 * T, i0 = Math.ceil(t); at.push(t);
    for (let i = i0; i < Math.min(n, t + T); i++) { const u = (i - t) / open; let g = 0; if (u < .67) g = .5 - .5 * Math.cos(Math.PI * u / .67); else if (u < 1) g = Math.cos(Math.PI / 2 * (u - .67) / .33); x[i] += a * g; env[i] = .35 + .65 * g; }
    t += T;
  }
  let p = 0, q = 0, hp = 0; for (let i = 0; i < n; i++) { const v = x[i], w = gauss(); hp += (w - hp) * .5; x[i] = (v - p) * 14 + (w - hp * .7) * env[i] * noise; p = v; q = w; }
  for (let k = 0; k < F.length; k++) { const bw = [80, 95, 130, 190][k] || 200, r = Math.exp(-Math.PI * bw / sr), c = 2 * r * Math.cos(2 * Math.PI * F[k] / sr), g = 1 - c + r * r; let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const y = g * x[i] + c * y1 - r * r * y2; y2 = y1; y1 = y; x[i] = y; } }
  let mx = 1e-9; for (const v of x) mx = Math.max(mx, Math.abs(v)); const fade = sr * .04; for (let i = 0; i < n; i++) x[i] *= .7 / mx * Math.min(1, i / fade, (n - 1 - i) / fade);
  return x;
}
/* the same voice, recorded badly */
function spoil(d, sr, o = {}) {
  let x = Float32Array.from(d); const rnd = seeded(11); let rms = 0; for (const v of x) rms += v * v; rms = Math.sqrt(rms / x.length);
  if (o.room) { const y = Float32Array.from(x, v => v * .5); for (const [ms, g] of [[11, .5], [19, .42], [31, .36], [43, .3], [61, .25], [83, .2], [107, .15]]) { const k = Math.round(ms * sr / 1000); for (let i = k; i < x.length; i++) y[i] += x[i - k] * g * (ms % 2 ? 1 : -1); } x = y; }
  if (o.noise) { let b = 0; const a = rms * (o.level || .16); for (let i = 0; i < x.length; i++) { const w = rnd() * 2 - 1; b += (w - b) * .22; x[i] += (b * 2.4 + .3 * w) * a * 1.7 + a * .5 * Math.sin(2 * Math.PI * 100 * i / sr); } }
  if (o.clip) { let mx = 1e-9; for (const v of x) mx = Math.max(mx, Math.abs(v)); const c = mx * .28; for (let i = 0; i < x.length; i++) x[i] = clamp(x[i], -c, c) * 2.6; }
  return x;
}

/* ---------- EGG: how much of the two folds touches, moment by moment ---------- */
const YS = Array.from({ length: 11 }, (_, i) => (i + .5) / 11), ZS = [0, .17, .33, .5, .67, .83, 1];
function contact(a1, a2, gap) { // a1, a2: opening at the lower and upper edge in cm2, negative when pressed. The folds are joined in front, so they open and close like a zip
  let c = 0; const post = Math.max(0, gap - .055); for (const y of YS) for (const z of ZS) { const a = a1 + (a2 - a1) * z, w = (a > 0 ? a * 1.35 * Math.pow(Math.sin(Math.PI * (.02 + .93 * y)), 2) : a) + post * Math.max(0, y - .35) * 1.6 - .018; c += 1 / (1 + Math.exp(w / .008)); }
  return c / YS.length / ZS.length;
}
/* a settled voice, sampled finely: opening, airflow and contact. ms is the time covered */
function cycle(M, v, ms = 40, dt = .05) {
  const f = new M.Folds(); f.set(v); f.reset(); const h = .01, k = Math.round(dt / h), warm = Math.round(260 / h / (v.rate > 1 ? 1 : 1)), n = Math.round(ms / dt); for (let i = 0; i < warm; i++) f.step(h);
  const mid = []; for (let i = 0; i < 4000; i++) { f.step(h); mid.push(f.a2); } const m = (Math.max(...mid) + Math.min(...mid)) / 2; let p = f.a2; for (let i = 0; i < 6000; i++) { f.step(h); if (p < m && f.a2 >= m) break; p = f.a2; }
  const o = { dt, area: [], flow: [], egg: [], s: [] }; let lp = null; for (let i = 0; i < n; i++) { for (let j = 0; j < k; j++) f.step(h); o.area.push(Math.max(0, Math.min(f.a1, f.a2))); o.flow.push(f.flow * 1000); const c = contact(f.a1, f.a2, v.gap); lp = lp === null ? c : lp + (c - lp) * Math.min(1, dt * (v.rate || 1) * (c > lp ? 7 : 1.5)); /* moist surfaces peel apart more slowly than they meet */ o.egg.push(lp); o.s.push([f.s[6], f.s[2], f.s[4], f.s[0], f.a1, f.a2]); }
  return o;
}
/* share of the cycle in contact: time above a level set as a percentage of each cycle's height */
function quotient(egg, dt, level = .25) {
  const mx = Math.max(...egg), mn = Math.min(...egg); if (mx - mn < .02) return null; const y = mn + (mx - mn) * level, up = [], dn = [];
  for (let i = 1; i < egg.length; i++) { const a = egg[i - 1], b = egg[i], u = (y - a) / (b - a || 1); if (a < y && b >= y) up.push((i - 1 + u) * dt); if (a >= y && b < y) dn.push((i - 1 + u) * dt); }
  const q = []; for (let i = 0; i < up.length - 1; i++) { const e = dn.find(x => x > up[i] && x < up[i + 1]); if (e) q.push((e - up[i]) / (up[i + 1] - up[i])); } return q.length ? { cq: avg(q), y, up, dn, T: (up[up.length - 1] - up[0]) / (up.length - 1) } : null;
}

/* the sound at the lips for a cycle() record: its airflow sent through the vocal tract model. The first skip ms only fill the tube */
function lips(M, o, tract, skip = 30) {
  const tube = new M.Tube(), R = 88200, n = Math.floor(o.flow.length * o.dt / 1000 * R), out = [], x = []; tube.shape(tract, true); let last = 0, k = 0;
  const every = o.dt / 1000 * R; for (let i = 0; i < n; i++) { const t = i / every, j = Math.min(o.flow.length - 2, Math.floor(t)), u = o.flow[j] + (o.flow[j + 1] - o.flow[j]) * (t - j), y = tube.step(u / 1000); out.push(y - last); last = y; }
  for (; k * o.dt < o.flow.length * o.dt - .5; k++) x.push(out[Math.min(n - 1, Math.round(k * every))]); const s = x.slice(Math.round(skip / o.dt)); let mx = 1e-9; for (const v of s) mx = Math.max(mx, Math.abs(v)); return { x: s, peak: mx };
}

/* ---------- cepstrum for the picture behind CPPS: averaged over the recording, with a straight trend line. The number itself comes from the Measure page's Praat-like method ---------- */
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let L = 2; L <= n; L <<= 1) { const a = -2 * Math.PI / L, h = L >> 1; for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += L) { const j = i + h, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; } } } }
function cepstrum(d, sr) {
  const st = Math.max(1, Math.round(sr / 11025)), fs = sr / st, n = Math.floor(d.length / st), x = new Float32Array(n); for (let i = 0; i < n; i++) { let a = 0; for (let j = 0; j < st; j++) a += d[i * st + j]; x[i] = a / st; } for (let i = n - 1; i > 0; i--) x[i] -= .97 * x[i - 1];
  const N = 1024, acc = new Float64Array(N / 2), re = new Float32Array(N), im = new Float32Array(N); let m = 0;
  for (let o = 0; o + N <= n; o += 128) { im.fill(0); for (let i = 0; i < N; i++) re[i] = x[o + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); fft(re, im); for (let i = 0; i < N; i++) { re[i] = Math.log(re[i] * re[i] + im[i] * im[i] + 1e-20); im[i] = 0; } fft(re, im); for (let i = 0; i < N / 2; i++) acc[i] += re[i] * re[i] + im[i] * im[i]; m++; }
  if (!m) return null; const db = [], w = 3; for (let i = 0; i < N / 2; i++) { let s = 0, k = 0; for (let j = Math.max(0, i - w); j <= Math.min(N / 2 - 1, i + w); j++) { s += acc[j]; k++; } db.push(10 * Math.log10(s / k / m + 1e-20)); }
  const a = Math.round(.0025 * fs), b = Math.round(.0167 * fs); let sx = 0, sy = 0, xx = 0, xy = 0, k = 0; for (let i = Math.round(.001 * fs); i < b * 1.4; i++) { sx += i; sy += db[i]; xx += i * i; xy += i * db[i]; k++; } const sl = (k * xy - sx * sy) / (k * xx - sx * sx), ic = (sy - sl * sx) / k; let pk = a; for (let i = a; i <= b; i++) if (db[i] - sl * i > db[pk] - sl * pk) pk = i;
  return { db: db.slice(0, Math.round(b * 1.2)), fs, slope: sl, base: ic, peak: pk };
}

/* ---------- EMG: every firing of every motor unit adds one small wave ---------- */
const ESR = 12000;
/* drive 0 to 1: how hard the brain asks. units: how many motor units still answer. big: size after nerve regrowth. spont: resting discharges of muscle that lost its nerve. Voltages in microvolts are estimates */
function emg({ sec = 3, drive = () => 1, units = 60, big = 1, poly = 0, spont = 0, seed = 5 }) {
  const n = Math.round(sec * ESR), x = new Float32Array(n), rnd = seeded(seed); const fires = [];
  for (let u = 0; u < units; u++) {
    const thr = .06 + .8 * u / Math.max(units, 1) * (units < 12 ? .5 : 1), amp = (130 + 330 * Math.pow(rnd(), 2)) * big * (rnd() < .5 ? -1 : 1) * (.6 + .6 * u / units), dur = (.0032 + .002 * rnd()) * (1 + .7 * poly), ph = 3 + Math.round(poly * (3 + 3 * rnd())), sh = Array.from({ length: ph }, () => .55 + .45 * rnd()), L = Math.round(dur * ESR), w = new Float32Array(L);
    for (let i = 0; i < L; i++) { const q = i / L; w[i] = amp * Math.sin(Math.PI * ph * q) * Math.pow(Math.sin(Math.PI * q), 1.3) * sh[Math.min(ph - 1, Math.floor(q * ph))]; }
    let t = rnd() * .08; while (t < sec) { const g = drive(t); if (g <= thr) { t += .012; continue; } const r = 9 + 24 * clamp((g - thr) / .7) + (units < 12 ? 8 : 0); const i0 = Math.round(t * ESR); for (let i = 0; i < L && i0 + i < n; i++) x[i0 + i] += w[i]; if (u < 12) fires.push([t, u]); t += 1 / r * (1 + .16 * (rnd() - .5) * 2); }
  }
  for (let k = 0; k < spont; k++) { // fibrillation potentials: tiny, short, very regular. Every third one is a positive sharp wave
    const T = .075 + .16 * rnd(), a = 45 + 60 * rnd(), sharp = k % 3 === 2; let t = rnd() * T; while (t < sec) { const i0 = Math.round(t * ESR), L = Math.round((sharp ? .009 : .0022) * ESR); for (let i = 0; i < L && i0 + i < n; i++) { const q = i / L; x[i0 + i] += sharp ? (q < .1 ? -a * 1.5 * q / .1 : q < .32 ? -a * 1.5 * (1 - (q - .1) / .22 * 1.25) : a * .38 * (1 - (q - .32) / .68)) : a * Math.sin(3 * Math.PI * q) * Math.sin(Math.PI * q); } t += T * (1 + .02 * (rnd() - .5)); }
  }
  let b = 0; for (let i = 0; i < n; i++) { b += ((rnd() * 2 - 1) - b) * .6; x[i] += b * 9; }
  return x;
}
/* turns: changes of direction larger than 100 microvolts, for each second */
function turns(x, a = 0, b = x.length) { let n = 0, dir = 0, ext = x[a]; for (let i = a + 1; i < b; i++) { const v = x[i]; if (dir >= 0) { if (v > ext) ext = v; else if (ext - v > 100) { if (dir) n++; dir = -1; ext = v; } } if (dir < 0) { if (v < ext) ext = v; else if (v - ext > 100) { n++; dir = 1; ext = v; } } } return n / ((b - a) / ESR); }
return { lips, cepstrum, guide, pulses, perturb, build, spoil, contact, cycle, quotient, emg, turns, ESR, avg };
})();
