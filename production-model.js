/* Voice Production Lab: the physics. Loaded by the page and, as an audio worklet, by the sound engine.
   Folds: symmetric/asymmetric two-mass model after Steinecke & Herzel (1995), J Acoust Soc Am 97, 1874-1884.
   Tract: tube of short sections; tongue and lips set the area of each one (one-dimensional wave model).
   Units in the fold model: cm, g, ms. 1 cmH2O is about 0.00098 g/(cm ms^2). */
(root => {
const CMH2O = 0.00098, RHO = 0.00113, L = 1.4, D1 = 0.25, D2 = 0.05, M1 = 0.125, M2 = 0.025, K1 = 0.08, K2 = 0.008, KC = 0.025, R = 0.02;

class Folds {
  constructor() { this.set({ ps: 8, q: 1, gap: 0.05, asym: 1, rate: 1, vol: 1 }); this.reset(); }
  /* ps: lung pressure in cmH2O. q: tension. gap: resting glottal area in cm2. asym: tension of the right fold relative to the left.
     rate and vol fit another speaker: a smaller larynx runs the same model faster (rate) and passes less air (vol) */
  set(p) { Object.assign(this, p); }
  reset() { this.s = [0.01, 0, 0.01, 0, 0.01, 0, 0.01, 0]; this.a1 = this.a2 = this.flow = this.p1 = 0; }
  step(dt) {
    dt *= this.rate;
    const s = this.s, a1 = this.gap + L * (s[0] + s[4]), a2 = this.gap + L * (s[2] + s[6]), am = Math.min(a1, a2), P = this.ps * CMH2O;
    const p1 = a1 <= 0 ? 0 : am <= 0 ? P : P * (1 - (am / a1) * (am / a1));
    for (let k = 0; k < 8; k += 4) {
      const q = k ? this.q * this.asym : this.q, m1 = M1 / q, m2 = M2 / q, k1 = K1 * q, k2 = K2 * q, kc = KC * q;
      let f1 = L * D1 * p1 - R * s[k + 1] - k1 * s[k] - kc * (s[k] - s[k + 2]);
      let f2 = -R * s[k + 3] - k2 * s[k + 2] - kc * (s[k + 2] - s[k]);
      if (a1 < 0) f1 -= 3 * k1 * a1 / (2 * L);
      if (a2 < 0) f2 -= 3 * k2 * a2 / (2 * L);
      s[k + 1] += dt * f1 / m1; s[k] += dt * s[k + 1];
      s[k + 3] += dt * f2 / m2; s[k + 2] += dt * s[k + 3];
    }
    this.a1 = a1; this.a2 = a2; this.p1 = p1;
    this.flow = am > 0 ? this.vol * am * Math.sqrt(2 * P / RHO) : 0; // cm3 per ms = litres per second
    return this.flow;
  }
  /* what the lower edge of the left fold feels, for the force arrows */
  forces() { const s = this.s, q = this.q; return { air: L * D1 * this.p1, spring: -(K1 * q * s[0] + KC * q * (s[0] - s[2])) }; }
}

/* run the folds from a small push and describe what they settle into */
function settle(p, ms = 420) {
  const f = new Folds(); f.set(p); f.rate = 1; const rate = p.rate || 1;
  const dt = 0.02, n = Math.round(ms / dt), from = Math.round(n * 0.5), a = [], u = [];
  for (let i = 0; i < n; i++) { f.step(dt); if (i >= from && i % 5 === 0) { a.push(Math.max(0, Math.min(f.a1, f.a2))); u.push(f.flow); } }
  const mx = Math.max(...a), mn = Math.min(...a), mid = (mx + mn) / 2, up = [];
  for (let i = 1; i < a.length; i++) if (a[i - 1] < mid && a[i] >= mid) up.push(i - (a[i] - mid) / (a[i] - a[i - 1]));
  const vib = mx - mn > 0.012 && up.length > 5, T = [];
  for (let i = 1; i < up.length; i++) T.push((up[i] - up[i - 1]) * 0.1);
  const mT = T.reduce((x, y) => x + y, 0) / (T.length || 1);
  let j = 0; for (let i = 1; i < T.length; i++) j += Math.abs(T[i] - T[i - 1]);
  return { vib, f0: vib ? rate * 1000 / mT : 0, jitter: vib && T.length > 1 ? 100 * j / (T.length - 1) / mT : 0, closed: a.filter(x => x <= 1e-4).length / a.length, mean: 1000 * u.reduce((x, y) => x + y, 0) / u.length, min: mn, max: mx };
}
/* lowest lung pressure that keeps these folds moving */
function threshold(p) {
  let lo = 0.5, hi = 30;
  if (!settle({ ...p, ps: hi }, 300).vib) return null;
  for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; settle({ ...p, ps: m }, 300).vib ? hi = m : lo = m; }
  return hi;
}

/* vocal tract, glottis to lips */
const N = 43, DX = 17.1 / N, C = 35000;
/* place: where the tongue comes closest to the wall, cm from the glottis. rise: how close (0 to 1). lips: 0 rounded and nearly shut, 1 open and spread */
function widths(t) {
  const d = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const x = (i + 0.5) * DX;
    let w = 1.55 - 1.38 * t.rise * Math.cos(1.08 * Math.PI * (x - t.place) / 10.5);
    if (x < 5) w = 0.72 + (w - 0.72) * smooth((x - 1.6) / 3.4);
    if (x < 1.7) w = 0.62;
    if (x > 13.6) { const open = 0.28 + 1.5 * t.lips; w += (Math.min(open + 0.25, w * 0.5 + open * 0.6) - w) * smooth((x - 13.6) / 1.6); }
    if (x > 15.7) w = 0.2 + 1.5 * t.lips;
    d[i] = Math.max(0.16, Math.min(2.9, w));
  }
  return d;
}
const smooth = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
const areas = d => Float64Array.from(d, w => 1.55 * Math.pow(w, 1.5));
/* rounding also pushes the lips forward, which lengthens the tube a little */
const extra = t => 1.1 * (1 - t.lips);

/* gain of the tract at one frequency: chain matrices with wall and radiation losses */
function gain(A, f, add = 0, scale = 1) {
  add *= scale;
  const w = 2 * Math.PI * f, k = w / C, al = 0.0009 * Math.sqrt(f / 500);
  let a = [1, 0], b = [0, 0], c = [0, 0], d = [1, 0];
  const mul = (x, y) => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]], plus = (x, y) => [x[0] + y[0], x[1] + y[1]];
  for (let i = 0; i <= N; i++) {
    const S = A[Math.min(i, N - 1)], len = i === N ? add : DX * scale, Z = RHO * C / S, loss = (al + 0.0028 * 500 / (f + 250)) / Math.sqrt(S) * 1.6;
    const g = [loss * len, k * len], ch = [Math.cosh(g[0]) * Math.cos(g[1]), Math.sinh(g[0]) * Math.sin(g[1])], sh = [Math.sinh(g[0]) * Math.cos(g[1]), Math.cosh(g[0]) * Math.sin(g[1])];
    const zs = [sh[0] * Z, sh[1] * Z], ys = [sh[0] / Z, sh[1] / Z];
    [a, b, c, d] = [plus(mul(a, ch), mul(b, ys)), plus(mul(a, zs), mul(b, ch)), plus(mul(c, ch), mul(d, ys)), plus(mul(c, zs), mul(d, ch))];
  }
  const S = A[N - 1], r = Math.sqrt(S / Math.PI), Z = RHO * C / S, zl = [Z * Math.min(1, (k * r) ** 2 / 2), Z * Math.min(1, 8 * k * r / (3 * Math.PI))];
  const den = plus(mul(c, zl), d);
  return 1 / Math.hypot(den[0], den[1]);
}
function formants(t, count = 3) {
  const A = areas(widths(t)), add = extra(t), scale = t.scale || 1, out = []; let p = 0, q = 0;
  for (let f = 120; f < 4600 / scale && out.length < count; f += 10) {
    const g = gain(A, f, add, scale);
    if (q > p && q > g) { const s = (p - g) / (2 * (p - 2 * q + g)); out.push(f - 10 + 10 * s); }
    p = q; q = g;
  }
  return out;
}

/* the tract in time: a travelling-wave tube fed by the airflow of the folds. Two steps for each sound sample.
   scale: tract length relative to an adult man. A shorter tract simply has fewer sections. */
class Tube {
  constructor() { this.n = N + 4; for (const k of ['R', 'L', 'A', 'T']) this[k] = new Float64Array(this.n); this.jr = new Float64Array(this.n + 1); this.jl = new Float64Array(this.n + 1); this.A.fill(2); this.T.fill(2); this.len = N; }
  shape(t, now) {
    const a = areas(widths(t)), s = t.scale || 1, m = Math.max(8, Math.min(N, Math.round(N * s)));
    for (let i = 0; i < this.n; i++) this.T[i] = a[Math.min(N - 1, Math.floor((i + 0.5) / m * N))];
    this.len = Math.min(this.n, m + Math.round(extra(t) * s / DX)); if (now) this.A.set(this.T);
  }
  step(u) {
    const { R, L, jr, jl, A, len: n } = this;
    jr[0] = L[0] * 0.75 + u;
    for (let k = 1; k < n; k++) { const r = (A[k - 1] - A[k]) / (A[k - 1] + A[k]), w = r * (R[k - 1] + L[k]); jr[k] = R[k - 1] - w; jl[k] = L[k] + w; }
    jl[n] = R[n - 1] * -0.86;
    for (let k = 0; k < n; k++) { R[k] = jr[k] * 0.9985; L[k] = jl[k + 1] * 0.9985; }
    return R[n - 1];
  }
  ease() { for (let k = 0; k < this.n; k++) this.A[k] += (this.T[k] - this.A[k]) * 0.0012; }
}
/* a stretch of settled voice for the graphs: airflow at the folds and sound at the lips, ending on whole cycles */
function render(p, t, ms = 60) {
  const sr = 44100, f = new Folds(), tube = new Tube(); f.set(p); tube.shape(t, true);
  let nz = 0; const pre = Math.round(sr * 0.16), n = Math.round(sr * ms / 1000), flow = [], out = []; let last = 0, py = 0;
  for (let i = 0; i < pre + n; i++) { let u = 0, y = 0; for (let h = 0; h < 2; h++) { u = f.step(500 / sr); if (p.whisper) u = nz += (Math.random() - 0.5 - nz) * 0.45; y += tube.step(u); } if (i >= pre) { flow.push(u); out.push(y - py); } py = y; }
  const mx = Math.max(...flow), mn = Math.min(...flow), up = [];
  if (!p.whisper && mx - mn > 0.02 * (p.vol || 1)) for (let i = 1; i < n; i++) if (flow[i - 1] < (mx + mn) / 2 && flow[i] >= (mx + mn) / 2) up.push(i);
  const cyc = up.length - 1; if (cyc < 2) return { vib: false, sr, flow, out, f0: 0, cycles: 0 };
  const a = up[0], b = up[cyc]; return { vib: true, sr, flow: flow.slice(a, b), out: out.slice(a, b), cycles: cyc, f0: sr * cyc / (b - a) };
}
/* strength of each harmonic, in dB */
function harmonics(x, cycles, count) {
  const o = [], n = x.length; let m = 0; for (const v of x) m += v / n;
  for (let h = 1; h <= count; h++) { const w = 2 * Math.PI * h * cycles / n; let a = 0, b = 0; for (let i = 0; i < n; i++) { const v = x[i] - m; a += v * Math.cos(w * i); b += v * Math.sin(w * i); } o.push(20 * Math.log10(2 * Math.hypot(a, b) / n + 1e-9)); }
  return o;
}

root.VoiceModel = { Folds, settle, threshold, widths, areas, gain, formants, extra, render, harmonics, Tube, N, DX, CMH2O, RHO };

/* sound engine */
if (typeof registerProcessor === 'function') {
  registerProcessor('voice-production', class extends AudioWorkletProcessor {
    constructor() {
      super();
      this.f = new Folds(); this.tube = new Tube(); this.on = false; this.g = 0; this.mouth = true; this.whisper = false; this.dc = this.last = this.nz = 0;
      this.port.onmessage = e => {
        const m = e.data;
        /* folds that have stopped need a small push to start again, as any new voice does */
        if (m.folds) { this.f.set(m.folds); const s = this.f.s; if (Math.max(Math.abs(s[1]), Math.abs(s[3]), Math.abs(s[5]), Math.abs(s[7])) < 0.004) this.f.reset(); }
        if (m.tract) this.tube.shape(m.tract);
        if ('whisper' in m) this.whisper = !!m.whisper;
        if ('mouth' in m) this.mouth = m.mouth;
        if ('on' in m) { if (m.on && !this.on && this.g < 0.01) this.f.reset(); this.on = m.on; }
      };
    }
    process(_, out) {
      const o = out[0][0], dt = 500 / sampleRate;
      for (let i = 0; i < o.length; i++) {
        this.g += ((this.on ? 1 : 0) - this.g) * 0.0009;
        if (this.g < 1e-4 && !this.on) { o[i] = 0; continue; }
        let y = 0;
        for (let h = 0; h < 2; h++) {
          let u = this.f.step(dt);
          this.nz += (Math.random() - 0.5 - this.nz) * 0.45;
          const open = Math.max(0, Math.min(this.f.a1, this.f.a2));
          u += this.nz * u * (0.03 + 0.035 * Math.min(0.12, this.f.gap > 0.055 ? this.f.gap - 0.05 : 0) / 0.12) * Math.min(1, open * 12);
          if (this.whisper) u = this.nz * 0.02;
          const v = this.tube.step(u); y += this.mouth ? v : u * 1.4;
        }
        this.tube.ease();
        const d = y - this.last; this.last = y;            // radiation
        this.dc += (d - this.dc) * 0.002;
        o[i] = Math.tanh((d - this.dc) * (this.mouth ? 11 : 10)) * 0.62 * this.g;
      }
      return true;
    }
  });
}
})(globalThis);
