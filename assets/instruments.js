/* ==========================================================
   Strumenti del gioco: campioni calcolati, nessun file audio.
   Ogni nota nasce dai modi di vibrazione dell'oggetto (lama, corda, legno,
   campanella) o da una voce sintetica con corde vocali e formanti.
   Instruments.render(nome, valore) → [canale] oppure [sinistro, destro]
   Matematica pura: non usa la Web Audio API e non riproduce nulla.
   ========================================================== */
'use strict';

const Instruments = (() => {
  const SR = 44100, TAU = Math.PI * 2;

  /* caso ripetibile: lo stesso campione è uguale a ogni avvio */
  let seed = 1;
  const rand = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const rnd = (a, b) => a + rand() * (b - a);
  const logRnd = (a, b) => a * Math.pow(b / a, rand());
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const track = s => new Float32Array(Math.ceil(s * SR));
  const stereo = s => [track(s), track(s)];

  /* curva a punti [[istante, valore], …] con raccordi morbidi */
  function curve(points, t) {
    if (t <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) {
      if (t < points[i][0]) {
        const [t0, a] = points[i - 1], [t1, b] = points[i], k = (t - t0) / (t1 - t0);
        return a + (b - a) * k * k * (3 - 2 * k);
      }
    }
    return points[points.length - 1][1];
  }

  /* ---------- mattoni ---------- */
  /* modi di vibrazione: [frequenza, ampiezza, secondi per spegnersi di 60 dB] */
  function ring(d, at, gain, list) {
    const start = Math.floor(at * SR);
    list.forEach(([f, a, t60]) => {
      if (f > 17000) return;
      const w = TAU * f / SR, r = Math.pow(.001, 1 / (t60 * SR)), c = 2 * r * Math.cos(w), r2 = r * r;
      const end = Math.min(d.length, start + Math.floor(t60 * SR * 1.4));
      let y1 = -Math.sin(w) / r, y2 = -Math.sin(2 * w) / r2;
      for (let i = start; i < end; i++) {
        const y = c * y1 - r2 * y2;
        y2 = y1; y1 = y;
        d[i] += y * a * gain;
      }
    });
  }
  /* rumore filtrato. type: 0 passa basso · 1 passa banda · 2 passa alto */
  function grain(d, at, dur, type, freq, q, gain, attack) {
    const start = Math.floor(at * SR), n = Math.floor(dur * SR), att = Math.max(8, Math.floor((attack || .0006) * SR));
    const g = Math.tan(Math.PI * Math.min(freq, 18000) / SR), k = 1 / q, a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
    let s1 = 0, s2 = 0;
    for (let i = 0; i < n && start + i < d.length; i++) {
      const x = rand() * 2 - 1, v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
      s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
      const y = type === 0 ? v2 : type === 1 ? v1 * k : x - k * v1 - v2;
      const e = i < att ? i / att : Math.pow(1 - (i - att) / (n - att), 2.5);
      d[start + i] += y * e * gain;
    }
  }
  /* toglie la continua, taglia il silenzio, sfuma la fine e porta il picco a .8 */
  function finish(chs) {
    let peak = 0;
    chs.forEach(d => {
      let x1 = 0, y = 0;
      for (let i = 0; i < d.length; i++) {
        y = d[i] - x1 + .9975 * y; x1 = d[i]; d[i] = y;      // passa alto a 18 Hz
        const a = Math.abs(y);
        if (a > peak) peak = a;
      }
    });
    let last = 0;
    chs.forEach(d => { for (let i = d.length - 1; i > last; i--) if (Math.abs(d[i]) > peak * .0005) { last = i; break; } });
    const n = Math.min(chs[0].length, last + 1), fade = Math.min(n >> 2, Math.floor(.02 * SR));
    return chs.map(d => {
      const o = d.slice(0, n);
      for (let i = 0; i < n; i++) o[i] *= .8 / (peak || 1) * (i > n - fade ? (n - 1 - i) / fade : 1);
      return o;
    });
  }

  /* voce: impulsi delle corde vocali + soffio, attraverso le risonanze della bocca */
  function voice(o) {
    const d = track(o.dur + .06), tilt = o.tilt || 1.35, top = o.top || 6500;
    const nF = o.form[0][1].length, bw = o.bw || [80, 100, 150, 220, 280];
    const A = [], B = [], C = [], Y1 = new Float64Array(nF), Y2 = new Float64Array(nF);
    let ph = rand(), f0 = 100, amp = 0, br = 0, K = 1, drift = 0, aim = 0;
    const weights = [];
    for (let k = 1; k < 90; k++) weights[k] = Math.pow(k, -tilt);
    const vib = o.vib || 0, rough = o.rough || 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / SR;
      if (i % 32 === 0) {
        if (i % 1024 === 0) aim = rnd(-1, 1);
        drift += (aim - drift) * .05;
        f0 = curve(o.f0, t) * (1 + .014 * drift + vib * Math.sin(TAU * 5.6 * t));
        amp = curve(o.amp, t);
        br = curve(o.breath, t);
        K = Math.min(88, Math.floor(top / f0));
        const p = o.form[0][1].map((_, j) => curve(o.form.map(([at, F]) => [at, F[j]]), t));
        p.forEach((f, j) => {
          const e = Math.exp(-Math.PI * bw[j] / SR);
          C[j] = -e * e; B[j] = 2 * e * Math.cos(TAU * f / SR); A[j] = 1 - B[j] - C[j];
        });
      }
      ph += f0 / SR;
      if (ph > 2) ph -= 2;
      let x = 0;
      if (amp > .0005) {
        // seni per ricorrenza: nessuna armonica oltre il limite, quindi nessun fischio digitale
        const w = TAU * ph, c = 2 * Math.cos(w);
        let s1 = Math.sin(w), s0 = 0;
        for (let k = 1; k <= K; k++) { x += s1 * weights[k]; const s2 = c * s1 - s0; s0 = s1; s1 = s2; }
        x *= amp * (1 - rough * (.5 + .5 * Math.cos(Math.PI * ph)));
      }
      x += (rand() * 2 - 1) * br * (1 - .5 * amp * (.5 + .5 * Math.sin(TAU * ph)));
      for (let j = 0; j < nF; j++) { const y = A[j] * x + B[j] * Y1[j] + C[j] * Y2[j]; Y2[j] = Y1[j]; Y1[j] = y; x = y; }
      d[i] = x;
    }
    let peak = 0;
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] / peak * 1.5);   // un filo di calore
    return d;
  }
  const mouth = (F, k) => F.map(f => f * k);
  const O = [460, 820, 2450, 3250, 4100], U = [330, 680, 2300, 3200, 4000], I = [330, 2250, 2950, 3600, 4300],
        A_ = [760, 1250, 2550, 3500, 4300], M = [260, 1050, 2200, 3000, 3900], E = [560, 1750, 2500, 3500, 4300];

  /* "ho" di Babbo: soffio della h, attacco di pancia, chiusura morbida */
  const ho = (f, dur, seedN) => {
    seed = seedN;
    return voice({
      dur, tilt: .85, top: 5600, vib: .006, bw: [75, 95, 150, 220, 280],
      f0: [[0, f * .96], [.09, f * 1.12], [dur, f * .74]],
      amp: [[0, 0], [.035, 0], [.085, 1], [dur * .55, .8], [dur, 0]],
      breath: [[0, 0], [.02, .5], [.06, .3], [.1, .05], [dur, .03]],
      form: [[0, mouth(O, .92)], [dur * .6, mouth(O, .9)], [dur, mouth(U, .9)]]
    });
  };
  /* "oh" di delusione, senza h */
  const oh = (f, dur) => voice({
    dur, tilt: .9, top: 5600, vib: .008,
    f0: [[0, f], [.06, f * 1.1], [dur, f * .8]],
    amp: [[0, 0], [.03, 1], [dur * .5, .8], [dur, 0]],
    breath: [[0, 0], [.03, .05], [dur, .03]],
    form: [[0, mouth(O, .92)], [dur, mouth(U, .9)]]
  });
  const join = (gap, parts) => {
    const total = parts.reduce((n, p) => Math.max(n, p[0] + p[1].length / SR), 0), d = track(total + gap);
    parts.forEach(([at, p, g]) => { const s = Math.floor(at * SR); for (let i = 0; i < p.length; i++) d[s + i] += p[i] * (g || 1); });
    return d;
  };

  /* fruscio in movimento: due canali indipendenti, il suono attraversa lo spazio da sinistra a destra */
  function whoosh(dur, freqs, amps, q, texture) {
    const chs = stereo(dur + .02);
    chs.forEach((d, c) => {
      let s1 = 0, s2 = 0, b = 0, g = .1, amp = 0, k = 1 / q, a1 = 0, a2 = 0, a3 = 0, flick = 1, aim = 1;
      for (let i = 0; i < d.length; i++) {
        if (i % 32 === 0) {
          const t = i / d.length;
          if (i % 256 === 0) aim = rnd(1 - texture, 1);
          flick += (aim - flick) * .3;
          g = Math.tan(Math.PI * curve(freqs, t) * (c ? 1.06 : 1) / SR);
          a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
          amp = curve(amps, t) * flick * Math.cos((c ? 1 - t : t) * .9);
        }
        const w = rand() * 2 - 1;
        b = .82 * b + .18 * w;                               // rumore ammorbidito: meno sibilo
        const v3 = b * 2 + w * .25 - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
        s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
        d[i] = (v1 * k + v2 * .25) * amp;
      }
    });
    return chs;
  }
  const SWEEPS = {
    swish: [.85, [[0, 500], [.45, 2300], [1, 700]], [[0, 0], [.4, 1], [1, 0]], .9, .35],
    slide: [.9, [[0, 1500], [.4, 3000], [1, 1300]], [[0, 0], [.12, 1], [.6, .7], [1, 0]], 1.3, .7],
    hop: [.24, [[0, 600], [.5, 1900], [1, 1200]], [[0, 0], [.35, 1], [1, 0]], 1.1, .2],
    takeoff: [.75, [[0, 350], [.5, 1500], [1, 600]], [[0, 0], [.35, 1], [1, 0]], 1, .4],
    launch: [2.8, [[0, 260], [.45, 1300], [1, 3200]], [[0, 0], [.4, 1], [.6, .75], [1, 0]], .9, .3]
  };

  /* ---------- strumenti ---------- */
  const BANK = {
    /* glockenspiel: lama libera d'acciaio e battente duro */
    glock(m) {
      const f = hz(m), T = clamp(2.4 * Math.sqrt(900 / f), .8, 2.8), d = track(Math.min(2.2, T));
      ring(d, 0, 1, [[f, 1, T], [f * 1.0013, .3, T * .85], [f * 2.756, .34, T * .3], [f * 5.404, .16, T * .13], [f * 8.933, .05, T * .06]]);
      grain(d, 0, .006, 1, 5200, 1, .3);
      return [d];
    },
    /* carillon: lamella pizzicata dentro una scatolina di legno */
    box(m) {
      const f = hz(m), T = clamp(1.7 * Math.pow(1000 / f, .4), .6, 2.2), d = track(Math.min(1.9, T));
      ring(d, 0, 1, [[f, 1, T], [f * 1.0022, .32, T * .8], [f * 2.003, .13, T * .45], [f * 3.01, .05, T * .3], [f * 6.27, .15, T * .14], [430, .05, .07], [980, .05, .05]]);
      grain(d, 0, .0035, 2, 3500, .8, .16);
      return [d];
    },
    /* celesta: lama con feltro e risonatore, morbida */
    celesta(m) {
      const f = hz(m), T = clamp(1.5 * Math.pow(700 / f, .45), .5, 2), d = track(Math.min(1.7, T));
      ring(d, 0, 1, [[f, 1, T], [f * 1.001, .25, T * .8], [f * 2, .06, T * .5], [f * 4.02, .2, T * .22], [f * 9.6, .03, T * .07], [310, .1, .05]]);
      grain(d, 0, .008, 1, 1800, .8, .07);
      return [d];
    },
    /* arpa: corda pizzicata, le armoniche alte si spengono prima */
    harp(m) {
      const f = hz(m), T = clamp(2.8 * Math.sqrt(262 / f), .7, 3), d = track(Math.min(2.2, T)), list = [];
      for (let n = 1; n <= 18 && f * n < 9000; n++) list.push([f * n * Math.sqrt(1 + .00014 * n * n), Math.sin(Math.PI * n * .23) / Math.pow(n, 1.15), T / (1 + .32 * (n - 1))]);
      list.push([190, .05, .08], [340, .04, .06]);
      ring(d, 0, 1, list);
      grain(d, 0, .012, 1, 1400, .8, .09, .002);
      return [d];
    },
    /* contrabbasso pizzicato: armoniche forti, si sente anche dal telefono */
    bass(m) {
      const f = hz(m), d = track(1), list = [], amps = [1, .85, .62, .42, .3, .2, .14, .1, .07, .05];
      amps.forEach((a, i) => list.push([f * (i + 1) * (1 + .0002 * i * i), a, 1 / (1 + .3 * i)]));
      list.push([96, .3, .12], [205, .22, .09]);
      ring(d, 0, 1, list);
      grain(d, 0, .02, 1, 700, .8, .25, .002);
      return [d];
    },
    /* xilofono di biscotto: legno intonato */
    xylo(m) {
      const f = hz(m), d = track(.5);
      ring(d, 0, 1, [[f, 1, .4], [f * 3, .38, .13], [f * 6.1, .12, .05], [f * 1.5, .1, .04]]);
      grain(d, 0, .006, 1, 2600, .8, .3);
      return [d];
    },
    /* colpo su legno cavo */
    wood(f) {
      const d = track(.25);
      ring(d, 0, 1, [[f, 1, .13], [f * 1.51, .5, .09], [f * 2.43, .38, .06], [f * 4.2, .16, .03]]);
      grain(d, 0, .007, 1, 1900, .7, .5);
      return [d];
    },
    /* tonfo: il colpo scende di nota, le risonanze medie lo rendono udibile sui telefoni */
    thud(v) {
      seed = 40 + v;
      const d = track(.45);
      let ph = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / SR;
        ph += (88 + 170 * Math.exp(-t / .03)) / SR;
        d[i] = Math.tanh(2.6 * Math.sin(TAU * ph) * Math.exp(-t / .075) * Math.min(1, t / .002)) * .5;
      }
      ring(d, 0, 1, [[196, .4, .14], [337, .42, .1], [524, .28, .07], [810, .12, .04]]);
      grain(d, 0, .09, 0, 900, .7, .9, .001);
      return [d];
    },
    /* sonagli: una cinghia di campanelline, ognuna con la sua nota, i suoi rimbalzi e il suo posto */
    jingle(v) {
      seed = 100 + v * 17;
      const chs = stereo(.7);
      for (let b = 0; b < 15; b++) {
        const f = logRnd(2500, 6800), T = rnd(.12, .42), pan = rand(), hits = 1 + Math.floor(rnd(1, 3.4)), a = rnd(.35, 1) * Math.pow(3200 / f, .35);
        let at = rnd(0, .022), g = 1;
        for (let h = 0; h < hits; h++) {
          const list = [[f, a, T], [f * rnd(1.31, 1.42), a * .55, T * .7], [f * rnd(1.9, 2.15), a * .28, T * .45]];
          ring(chs[0], at, g * Math.cos(pan * 1.57), list);
          ring(chs[1], at + .0003, g * Math.sin(pan * 1.57), list);
          at += rnd(.014, .05); g *= rnd(.35, .7);
        }
      }
      chs.forEach(d => grain(d, 0, .03, 2, 6500, .7, .35, .002));
      return chs;
    },
    /* neve pressata: scricchiolio di tanti cristalli sopra un corpo sordo */
    crunch(v) {
      seed = 300 + v * 13;
      const chs = stereo(.3);
      for (let i = 0; i < 95; i++) {
        const at = Math.pow(rand(), 1.4) * .19, f = logRnd(700, 5200), pan = rand(), g = Math.pow(rand(), 2) * (1 - at * 3.4) * 1.5, dur = rnd(.003, .013), q = rnd(1.5, 5);
        grain(chs[0], at, dur, 1, f, q, g * Math.cos(pan * 1.57));
        grain(chs[1], at, dur, 1, f, q, g * Math.sin(pan * 1.57));
      }
      chs.forEach(d => { grain(d, 0, .15, 0, 420, .8, .5, .012); grain(d, .01, .19, 1, 2100, .6, .1, .03); });
      return chs;
    },
    /* carta regalo */
    paper(v) {
      seed = 500 + v * 13;
      const chs = stereo(.34);
      for (let i = 0; i < 80; i++) {
        const at = rnd(0, .28), swell = .25 + Math.pow(Math.sin(at / .28 * Math.PI * 2), 2), pan = rand(), g = Math.pow(rand(), 2.4) * swell * 1.6, f = logRnd(1900, 7500), dur = rnd(.002, .009);
        grain(chs[0], at, dur, 1, f, 1.6, g * Math.cos(pan * 1.57));
        grain(chs[1], at, dur, 1, f, 1.6, g * Math.sin(pan * 1.57));
      }
      chs.forEach(d => grain(d, 0, .3, 1, 3400, .6, .1, .07));
      return chs;
    },
    /* aghi d'abete che si scuotono */
    needles() {
      seed = 560;
      const chs = stereo(.42);
      for (let i = 0; i < 130; i++) {
        const at = rnd(0, .36), g = Math.pow(rand(), 2) * Math.sin(at / .36 * Math.PI), f = logRnd(3000, 8500);
        grain(chs[i % 2], at, rnd(.003, .012), 1, f, 1.2, g);
      }
      return chs;
    },
    /* lastra di ghiaccio che schiocca */
    ice() {
      seed = 610;
      const d = track(.6);
      for (let i = 0; i < 16; i++) grain(d, Math.pow(rand(), 1.6) * .13, rnd(.001, .006), 2, rnd(2500, 6500), 1, rnd(.2, .9));
      [[1870, .35], [2643, .3], [3411, .22], [4720, .16], [6230, .08]].forEach(([f, a], i) => ring(d, i * .007, 1, [[f, a, rnd(.16, .42)]]));
      return [d];
    },
    /* palline di vetro dell'albero */
    glass(m) {
      const f = hz(m), d = track(1.1);
      ring(d, 0, 1, [[f, 1, 1.1], [f * 1.004, .5, .9], [f * 2.32, .42, .5], [f * 4.25, .2, .22], [f * 6.63, .08, .1]]);
      grain(d, 0, .002, 2, 6000, 1, .3);
      return [d];
    },
    /* schiocco delle redini di cuoio */
    snap() {
      seed = 640;
      const d = track(.16);
      grain(d, 0, .004, 2, 3000, .8, 1, .0003);
      grain(d, .001, .045, 1, 1500, .9, 1.6, .001);
      grain(d, .012, .11, 1, 800, .8, .5, .004);
      return [d];
    },
    /* biscotto che si spezza */
    snack() {
      seed = 670;
      const d = track(.24);
      for (let i = 0; i < 26; i++) { const at = Math.pow(rand(), 2) * .15; grain(d, at, rnd(.002, .01), 1, logRnd(900, 4200), 2.2, rnd(.3, 1) * (1 - at * 4)); }
      ring(d, 0, 1, [[620, .4, .05], [1130, .3, .035]]);
      return [d];
    },
    /* cristalli di magia: grappolo di puntini altissimi nello spazio */
    dust(v) {
      seed = 700 + v * 11;
      const chs = stereo(1.5), scale = [96, 98, 101, 103, 105, 108, 110];
      for (let i = 0; i < 34; i++) {
        const at = rnd(0, 1), f = hz(scale[Math.floor(rand() * 7)]) * rnd(.997, 1.003), pan = rand(), g = Math.pow(rand(), 1.6) * Math.sin(Math.min(1, at + .12) * Math.PI), list = [[f, 1, rnd(.15, .5)], [f * 2.76, .2, .08]];
        ring(chs[0], at, g * Math.cos(pan * 1.57), list);
        ring(chs[1], at, g * Math.sin(pan * 1.57), list);
      }
      return chs;
    },
    whoosh(name) {
      seed = 800 + name.length;
      return whoosh(...SWEEPS[name]);
    },
    /* archi leggeri: "note,durata", tre leggii appena scordati */
    pad(spec) {
      const [notes, len] = spec.split('/'), dur = +len, chs = stereo(dur);
      seed = 900;
      notes.split(' ').forEach(m => [-.0028, .0004, .0031].forEach((det, j) => {
        const f = hz(+m) * (1 + det), l = [.9, .6, .3][j], list = [];
        for (let n = 1; n <= 9 && f * n < 5200; n++) list.push([f * n, Math.pow(n, -1.7) * rnd(.75, 1.2), 30]);
        const lag = rnd(0, .004);
        ring(chs[0], lag, l, list);
        ring(chs[1], lag, 1.2 - l, list);
      }));
      const att = Math.min(.45, dur * .3), rel = Math.min(.8, dur * .45);
      chs.forEach(d => { for (let i = 0; i < d.length; i++) { const t = i / SR, k = Math.min(1, t / att, (dur - t) / rel); d[i] *= Math.sin(clamp(k, 0, 1) * 1.5708); } });
      return chs;
    },

    /* ---------- voci ---------- */
    ho(take) { const T = [[142, .3], [132, .3], [120, .56]][take]; return [ho(T[0], T[1], 21 + take)]; },
    ohoh() { seed = 31; return [join(0, [[0, oh(150, .26)], [.3, oh(112, .52), 1]])]; },
    /* risatina dell'elfo */
    elf() {
      seed = 51;
      const hi = (f, dur) => voice({
        dur, tilt: .55, top: 10000, bw: [90, 140, 200, 280, 340],
        f0: [[0, f * .94], [.03, f * 1.08], [dur, f * .9]],
        amp: [[0, 0], [.018, 0], [.04, 1], [dur * .6, .7], [dur, 0]],
        breath: [[0, 0], [.012, .35], [.035, .08], [dur, .05]],
        form: [[0, mouth(I, 1.22)]]
      });
      return [join(0, [[0, hi(560, .085), .8], [.1, hi(640, .085)], [.2, hi(600, .085), .85], [.3, hi(520, .13), .7]])];
    },
    /* sbuffo della renna: aria e labbra che vibrano */
    snort() {
      seed = 61;
      const d = voice({ dur: .36, f0: [[0, 90]], amp: [[0, 0]], breath: [[0, 0], [.05, 1], [.16, .7], [.36, 0]], bw: [180, 260, 400, 500, 600], form: [[0, [620, 1500, 2600, 3600, 4600]], [.36, [380, 1050, 2300, 3300, 4300]]] });
      for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] *= 1 - .62 * (.5 + .5 * Math.sin(TAU * (31 - 24 * t) * t)) * Math.min(1, t / .05); }
      return [d];
    },
    /* il pupazzo di neve fischietta */
    whistle() {
      seed = 71;
      const d = track(.5);
      let ph = 0, s1 = 0, s2 = 0;
      const F = [[0, 1180], [.05, 1318], [.15, 1318], [.21, 1568], [.33, 1590], [.46, 1420]], A = [[0, 0], [.035, 1], [.14, .75], [.18, .45], [.23, 1], [.34, .8], [.46, 0]];
      for (let i = 0; i < d.length; i++) {
        const t = i / SR, f = curve(F, t) * (1 + .006 * Math.sin(TAU * 6 * t)), a = curve(A, t);
        ph += f / SR;
        const e = Math.exp(-Math.PI * 130 / SR), y = (rand() * 2 - 1) * .05 + 2 * e * Math.cos(TAU * f / SR) * s1 - e * e * s2;
        s2 = s1; s1 = y;
        d[i] = a * (Math.sin(TAU * ph) + .05 * Math.sin(TAU * 2 * ph) + y * .22);
      }
      return [d];
    },
    /* brontolio dell'orso polare */
    bear() {
      seed = 81;
      return [voice({
        dur: .52, tilt: .8, top: 5000, rough: .5, bw: [90, 120, 180, 260, 320],
        f0: [[0, 84], [.16, 104], [.52, 70]],
        amp: [[0, 0], [.07, .8], [.2, 1], [.36, .7], [.52, 0]],
        breath: [[0, .02], [.2, .12], [.52, .02]],
        form: [[0, mouth(M, .9)], [.12, mouth(M, .9)], [.24, mouth(O, .88)], [.52, mouth(U, .86)]]
      })];
    },
    /* gufo: "uh, uh-uuuh" quasi puro, con il soffio */
    owl() {
      seed = 91;
      const hu = (f, dur) => voice({
        dur, tilt: 2.3, top: 2600, vib: .007, bw: [110, 160, 260],
        f0: [[0, f * .9], [dur * .3, f], [dur, f * .88]],
        amp: [[0, 0], [dur * .3, 1], [dur * .65, .85], [dur, 0]],
        breath: [[0, 0], [dur * .25, .1], [dur, 0]],
        form: [[0, [410, 850, 2300]]]
      });
      return [join(0, [[0, hu(392, .15), .7], [.2, hu(392, .12), .6], [.33, hu(415, .36)]])];
    },
    /* l'orsetto di pezza fa "oooh" intenerito */
    teddy() {
      seed = 101;
      return [voice({
        dur: .42, tilt: 1.15, top: 7000, vib: .012, bw: [100, 130, 200, 280, 340],
        f0: [[0, 330], [.14, 440], [.42, 300]],
        amp: [[0, 0], [.05, .8], [.16, 1], [.3, .6], [.42, 0]],
        breath: [[0, 0], [.1, .07], [.42, .02]],
        form: [[0, mouth(U, 1.3)], [.14, mouth(A_, 1.18)], [.42, mouth(U, 1.28)]]
      })];
    },
    /* la volpe ridacchia sotto i baffi: "eh-eh" */
    fox() {
      seed = 111;
      const eh = (f, dur) => voice({
        dur, tilt: .7, top: 8500, bw: [90, 120, 180, 260, 320],
        f0: [[0, f * .82], [dur * .35, f * 1.2], [dur, f * .78]],
        amp: [[0, 0], [.022, .1], [.045, 1], [dur * .55, .7], [dur, 0]],
        breath: [[0, 0], [.016, .4], [.05, .1], [dur, .05]],
        form: [[0, mouth(E, 1.12)], [dur, mouth(I, 1.08)]]
      });
      return [join(0, [[0, eh(330, .13), .85], [.16, eh(385, .19)]])];
    }
  };

  function render(name, arg) {
    seed = 7;
    return finish(BANK[name](arg));
  }

  /* riverbero: una saletta di legno. Prime riflessioni, poi coda che perde gli acuti come nell'aria vera */
  function room(rate) {
    const len = Math.floor(rate * 2), chs = [new Float32Array(len), new Float32Array(len)];
    seed = 2026;
    chs.forEach((d, c) => {
      [[.017, .5], [.023, .42], [.031, .36], [.041, .3], [.053, .22], [.067, .17]].forEach(([t, g], i) => {
        const at = Math.floor((t + (c ? .0023 : 0) * (i % 2 ? 1 : -1)) * rate);
        for (let k = 0; k < 40; k++) d[at + k] += g * (rand() * 2 - 1) * Math.exp(-k / 9);
      });
      let lp = 0, lp2 = 0, hp = 0;
      const pre = Math.floor(.03 * rate), hc = 1 - Math.exp(-TAU * 230 / rate);
      for (let i = pre; i < len; i++) {
        const t = (i - pre) / rate, cut = 1100 + 8200 * Math.exp(-t / .32), a = 1 - Math.exp(-TAU * cut / rate);
        lp += a * (rand() * 2 - 1 - lp);
        lp2 += a * (lp - lp2);
        hp += hc * (lp2 - hp);
        d[i] += (lp2 - hp) * .5 * Math.min(1, t / .02) * Math.exp(-t / .24) * Math.min(1, (len - i) / (rate * .2));
      }
    });
    return chs;
  }

  return { SR, render, room };
})();
/* lo stesso file gira anche come Worker: calcola i campioni senza rallentare le animazioni */
if (typeof importScripts === 'function') onmessage = e => {
  const [name, arg] = e.data.split(':'), chs = Instruments.render(name, isNaN(arg) ? arg : +arg);
  postMessage({ key: e.data, chs: chs }, chs.map(d => d.buffer));
};
