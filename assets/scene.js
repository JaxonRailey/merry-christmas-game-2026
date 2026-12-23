/* ==========================================================
   Scena finale: un piccolo livello a scorrimento, disegnato su canvas.
   Babbo esce di casa, corre, salta, scivola sul ghiaccio e raccoglie cinque regali;
   si lancia dalla rampa, atterra sulla slitta e vola via verso destra.
   Poi la slitta rientra, lontana, e rimpicciolisce fino a sparire davanti alla luna.
   - step():  simulazione a passo fisso, sempre uguale (casualità con seme)
   - draw():  disegna lo stato, senza modificarlo
   - una simulazione a vuoto ricava in anticipo durata e suoni (cues)
   Unità del mondo: terra a y = 0, y negativa verso l'alto. Babbo è alto circa 73.
   ========================================================== */
'use strict';

const SantaScene = (() => {
  const DT = 1 / 120, TAU = Math.PI * 2;
  const INK = '#30406a', WHITE = '#fff';

  /* ---------- matematica ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const c01 = v => clamp(v, 0, 1);
  const lerp = (a, b, u) => a + (b - a) * u;
  const sm = u => { u = c01(u); return u * u * (3 - 2 * u); };
  const ramp = (t, a, b) => sm((t - a) / (b - a));
  const bump = (t, a, b) => t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0;
  const ease = (v, to, k) => v + (to - v) * (1 - Math.exp(-k * DT));      // avvicinamento dolce
  const backOut = u => { u = c01(u) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; };
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, u) => { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], u))).join() + ')'; };
  const mix3 = (k, n) => n < .5 ? mix(k[0], k[1], n * 2) : mix(k[1], k[2], n * 2 - 1);   // giorno, tramonto, notte
  // matrici 2D [a b c d e f]
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const inv = (m, x, y) => { const d = m[0] * m[3] - m[1] * m[2]; x -= m[4]; y -= m[5]; return [(m[3] * x - m[2] * y) / d, (m[0] * y - m[1] * x) / d]; };
  const move = (x, y) => [1, 0, 0, 1, x, y];
  const turn = a => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0];
  const size = (x, y) => [x, 0, 0, y, 0, 0];

  /* ---------- il livello ---------- */
  const FRAME = .23;                                // slitta ferma: quanto sta a sinistra del centro, in parti di inquadratura
  const RUN = 142, GU = 820, GD = 1250;             // corsa; gravità in salita e in discesa (più forte: salti scattanti)
  const ICE = { a: 458, b: 600 }, HILL = { a: 655, b: 800, h: 58 };
  const SLED_X = 930, SLED_K = 1.16, SEAT = [32, -21];
  const DEER = [116, 178], DEER_K = .7;             // distanza delle renne dalla slitta
  const FLY_X = 1250, SLOPE = .42;                   // dove la slitta stacca da terra e quanto sale

  function groundY(x) {
    if (x > HILL.a && x <= HILL.b) { const u = (x - HILL.a) / (HILL.b - HILL.a); return -HILL.h * u * u * (1.6 - .6 * u); }
    if (x > HILL.b && x < HILL.b + 14) return -HILL.h * (1 - sm((x - HILL.b) / 14));
    return 0;
  }
  const slopeAt = x => Math.atan2(groundY(x + 2) - groundY(x - 2), 4);

  const JUMPS = [
    { x0: 118, x1: 207, h: 42 },                     // un balzo per il primo regalo
    { x0: 340, x1: 443, h: 42 },                     // un balzo per il secondo
    { x0: 797, x1: SLED_X + SEAT[0], h: 82, y1: -4, last: true }
  ].map(j => {
    const y0 = groundY(j.x0), y1 = j.y1 === undefined ? groundY(j.x1) : j.y1;
    const tu = Math.sqrt(2 * j.h / GU), td = Math.sqrt(2 * (y1 - y0 + j.h) / GD);
    return Object.assign(j, { y0, y1, tu, vy: -GU * tu, vx: (j.x1 - j.x0) / (tu + td) });
  });
  const arcY = (j, x) => { const t = (x - j.x0) / j.vx; return t < j.tu ? j.y0 + j.vy * t + .5 * GU * t * t : j.y0 - j.h + .5 * GD * (t - j.tu) * (t - j.tu); };
  const GIFTS = [
    { x: 178, y: arcY(JUMPS[0], 164) - 61, c: '#f0545d', r: '#fff3c4' },
    { x: 402, y: arcY(JUMPS[1], 388) - 61, c: '#7cb843', r: '#ffffff' },
    { x: 540, y: -23, c: '#5c98cf', r: '#ffd98a' },
    { x: 742, y: groundY(742) - 40, c: '#a678d0', r: '#ffe9a8' },
    { x: 890, y: arcY(JUMPS[2], 876) - 60, c: '#f6b82f', r: '#e2434f' }
  ];
  const GRAB = 20, TOSS = .52, HOLD = .16;           // distanza della presa; durata del lancio nel sacco e quota in cui il regalo resta in mano
  // gli abitanti aspettano lungo la strada e fanno il tifo quando Babbo è vicino: tutti e nove, a distanza uguale dalla casa alla slitta
  const FANS = ['elf', 'fox', 'owl', 'tree', 'polar', 'ginger', 'snowman', 'reindeer', 'teddy'].map((id, i) => [id, 104 + i * 90]);

  /* percorso della slitta: neve, poi una salita che diventa dritta */
  const FLAT = 260, K = SLOPE / FLAT / 2;
  function flight(x) {
    const d = x - FLY_X;
    if (d <= 0) return { y: 0, a: 0 };
    return d < FLAT ? { y: -K * d * d, a: -Math.atan(2 * K * d) } : { y: -K * FLAT * FLAT - SLOPE * (d - FLAT), a: -Math.atan(SLOPE) };
  }

  /* ---------- scala e figura di Babbo (coordinate locali: bacino all'origine) ---------- */
  const SC = .72, HIP = 23, THIGH = 14, SHIN = 14, ARM1 = 11.5, ARM2 = 11.5;
  const HO = [.62, .96, 1.3], T_GO = 2.25, T_AWAY = 1.7, T_OUT = 3.7;   // secondi dopo l'atterraggio; poi dopo la partenza
  const T_BACK = 3.9, T_MOON = 8.1, T_END = 8.7;     // rientro da lontano, arrivo alla luna, fine

  /* ---------- stato ---------- */
  function newState(view) {
    return {
      view, t: 0, slow: 1, stop: 0, rnd: rng(2026), cues: [], done: false,
      mode: 'door', x: 0, y: 0, vx: 0, vy: 0, ph: 0, jump: 0, lean: 0, turn: 0, q: 0, qv: 0, hip: HIP,
      airT: 0, seatT: 0, joy: 0, hand: null, land: 0,
      tip: null, tipV: [0, 0], sack: null, sackV: [0, 0], sackQ: 0, sackQV: 0, full: 0,
      gifts: GIFTS.map(g => ({ got: 0, x: g.x, y: g.y })), fans: FANS.map(() => 0),
      sled: { d: 0, v: 0, dip: 0, dipV: 0, tilt: 0, tiltV: 0, ph: 0 },
      cam: { x: 22, y: -30, w: 178, vx: 0, vy: 0, shake: 0 }, parts: [], prints: []
    };
  }
  const cue = (s, name, n) => s.cues.push([s.t, name, n]);
  function part(s, o) { s.parts.push(Object.assign({ age: 0, life: .6, vx: 0, vy: 0, g: 0, drag: 0, r: 3, kind: 'puff' }, o)); }
  function puffs(s, x, y, n, power) {
    for (let i = 0; i < n; i++) {
      const a = Math.PI + s.rnd() * Math.PI, v = power * (.4 + s.rnd() * .8);
      part(s, { x: x + (s.rnd() - .5) * 10, y: y - 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .55, g: 60, drag: 3, r: 2 + s.rnd() * 3.4, life: .35 + s.rnd() * .35 });
    }
  }
  function stars(s, x, y, n, power) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + s.rnd() * .4, v = power * (.6 + s.rnd() * .6);
      part(s, { kind: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3.4, g: 90, r: 2.4 + s.rnd() * 3, life: .5 + s.rnd() * .4, c: i % 3 ? '#ffd95e' : '#fff' });
    }
  }

  /* posizione del convoglio: ogni pezzo segue la stessa strada con il suo distacco, come un trenino */
  function riding(s, off) {
    const x = SLED_X + s.sled.d + off, f = flight(x);
    return mul(move(x, f.y), turn(f.a));
  }
  function sledBody(s) {
    return mul(riding(s, 0), mul(move(0, s.sled.dip), turn(s.sled.tilt)));
  }

  /* matrici del corpo */
  function body(s) {
    let hip;
    if (s.mode === 'seat') hip = mul(sledBody(s), mul(move(SEAT[0], SEAT[1] + 5 * bump(s.seatT, 0, .16)), size(SC, SC)));
    else {
      const k = s.mode === 'door' ? lerp(.6, 1, ramp(s.t, .75, 1.3)) : 1;
      hip = mul(move(s.x, s.y - s.hip * SC * k), size(SC * k, SC * k));
    }
    const ho = s.mode === 'seat' ? HO.reduce((m, h) => Math.max(m, bump(s.seatT, h, h + .28)), 0) : 0;
    const q = s.q + .06 * ho;
    const torso = mul(hip, mul(turn(s.lean), size(1 - .6 * q, 1 + q)));
    const nod = -.65 * s.lean + (s.look || 0) - .14 * ho;
    const head = mul(torso, mul(move(0, -34), mul(turn(nod), move(-32, -48))));
    return { hip, torso, head, ho };
  }

  /* ---------- simulazione: un passo ---------- */
  function step(s) {
    s.t += DT;
    // rallentatore in cima all'ultimo salto; fermo immagine brevissimo a ogni presa
    s.stop = Math.max(0, s.stop - DT);
    const inLast = s.mode === 'air' && JUMPS[s.jump].last;
    const slow = inLast ? lerp(1, .3, bump(s.x, 832, 922)) : 1;
    s.slow = ease(s.slow, slow, 26);
    const dt = DT * s.slow * (s.stop > 0 ? .12 : 1);

    const x0 = s.x;
    if (s.mode === 'door') stepDoor(s);
    else if (s.mode === 'run') stepRun(s, dt);
    else if (s.mode === 'air') stepAir(s, dt);
    else stepSeat(s, dt);

    collect(s, dt);

    // busto elastico
    const w = TAU * 4.2;
    s.qv += (-w * w * s.q - 2 * .34 * w * s.qv) * dt; s.q = clamp(s.q + s.qv * dt, -.24, .2);
    s.joy = Math.max(0, s.joy - dt);

    // punta del cappello e sacco: molle nel mondo, quindi restano indietro quando corre
    const B = body(s);
    const tipTo = at(B.head, lerp(49.6, 11, s.turn), lerp(9.8, 15, s.turn));
    follow(s, 'tip', tipTo, 4.4, .34, 11, dt);
    const sat = s.mode === 'seat' ? ramp(s.seatT, 0, .28) : 0;
    const back = at(B.torso, lerp(-15, -25, s.turn), -22 - s.full * .8), stow = at(sledBody(s), -29, -33);
    follow(s, 'sack', [lerp(back[0], stow[0], sat), lerp(back[1], stow[1], sat) - 16 * Math.sin(Math.PI * sat)], sat > .9 ? 12 : 5.5, .42, 10, dt);
    const ws = TAU * 5;
    s.sackQV += (-ws * ws * s.sackQ - 2 * .24 * ws * s.sackQV) * dt; s.sackQ += s.sackQV * dt;

    // tifosi
    FANS.forEach(([, fx], i) => { const near = Math.abs(fx - s.x) < 105 || (s.mode === 'seat' && fx > 820 && s.seatT < 4); s.fans[i] = ease(s.fans[i], near ? 1 : 0, 9); });

    // particelle
    for (let i = s.parts.length - 1; i >= 0; i--) {
      const p = s.parts[i];
      p.age += dt;
      if (p.age > p.life) { s.parts.splice(i, 1); continue; }
      const f = Math.exp(-p.drag * dt);
      p.vx *= f; p.vy = p.vy * f + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    camera(s);
    s.speed = (s.x - x0) / DT;
  }

  function follow(s, key, to, freq, damp, max, dt) {
    const w = TAU * freq, v = s[key + 'V'];
    if (!s[key]) { s[key] = to.slice(); return; }
    const p = s[key];
    for (let i = 0; i < 2; i++) { v[i] += (w * w * (to[i] - p[i]) - 2 * damp * w * v[i]) * dt; p[i] += v[i] * dt; }
    const dx = p[0] - to[0], dy = p[1] - to[1], d = Math.hypot(dx, dy);
    if (d > max) { p[0] = to[0] + dx * max / d; p[1] = to[1] + dy * max / d; }
  }

  function stepDoor(s) {
    const t = s.t;
    if (!s.doorCue && t > .42) { s.doorCue = 1; cue(s, 'door'); }
    s.y = lerp(-3, 0, ramp(t, .75, 1.3));
    s.ph = t > .75 && t < 1.3 ? (t - .75) / .55 * 1.5 : 0;
    s.turn = ramp(t, 1.42, 1.6);
    // si china, carica le gambe, scatta
    s.hip = HIP - 5 * bump(t, 1.5, 1.86) - .8 * Math.abs(Math.sin(s.ph * TAU));
    s.lean = -.16 * bump(t, 1.5, 1.86);
    if (t > 1.8) { s.mode = 'run'; s.vx = 40; s.qv += 1.6; s.ph = .1; puffs(s, -6, 0, 9, 90); cue(s, 'hop'); }
  }

  function stepRun(s, dt) {
    const ice = s.x > ICE.a && s.x < ICE.b;
    if (ice && !s.ice) { s.ice = 1; s.vx = 178; s.slideT = 0; cue(s, 'slide'); }
    if (ice) { s.slideT += dt; s.vx = lerp(s.vx, 150, 1 - Math.exp(-1.2 * dt)); }
    else s.vx += clamp(RUN - s.vx, -300 * dt, 460 * dt);
    s.x += s.vx * dt;
    s.y = groundY(s.x);
    s.land = Math.max(0, s.land - dt);
    const sl = slopeAt(clamp(s.x, 0, HILL.b - 3));
    s.lean = ease(s.lean, ice ? -.24 + .1 * Math.sin(s.slideT * 11) : .15 + clamp((RUN - s.vx) * .002, 0, .2) - sl * .35, 12 * s.slow);
    if (ice) {
      s.hip = ease(s.hip, HIP - 5, 14);
      s.ph = .25;
      if (s.rnd() < dt * 60) part(s, { kind: 'star', x: s.x - 6, y: -1, vx: -40 - 60 * s.rnd(), vy: -20 - 50 * s.rnd(), g: 160, r: 1.2 + 1.6 * s.rnd(), life: .35, c: '#e8f7ff' });
    } else {
      const p0 = s.ph;
      s.ph += s.vx * dt / 61;                        // un ciclo di passo ogni 61 unità: i piedi non scivolano
      s.hip = ease(s.hip, HIP - 1 - 3 * Math.cos(2 * TAU * (s.ph - .45)) * -1 * .8 - 7 * s.land / .16, 40);
      if (Math.floor(p0 * 2) !== Math.floor(s.ph * 2)) {
        const fx = s.x + 9;
        cue(s, 'step'); puffs(s, fx - 6, groundY(fx), 3, 38);
        s.prints.push([fx, groundY(fx)]);
      }
    }
    const j = JUMPS[s.jump];
    if (j && s.x >= j.x0) {
      s.mode = 'air'; s.airT = 0; s.x = j.x0; s.y = j.y0; s.vx = j.vx; s.vy = j.vy;
      s.qv += j.last ? 5 : 3.6; puffs(s, s.x - 4, s.y, j.last ? 14 : 7, 80);
      cue(s, j.last ? 'takeoff' : 'hop');
    }
  }

  function stepAir(s, dt) {
    const j = JUMPS[s.jump];
    s.airT += dt;
    s.x += s.vx * dt;
    s.y = arcY(j, s.x);
    s.vy = (arcY(j, s.x + .5) - arcY(j, s.x - .5)) * j.vx;
    s.lean = ease(s.lean, clamp(.16 - s.vy * -.0003, -.1, .3), 9);
    s.hip = ease(s.hip, HIP, 20);
    if (s.x < j.x1) return;
    s.x = j.x1; s.y = j.y1; s.jump++; s.land = .16; s.qv -= 4.2;
    if (!j.last) { s.mode = 'run'; s.ph = .08; s.vx = Math.min(s.vx, 165); s.cam.shake = 1.4; puffs(s, s.x + 4, s.y, 9, 85); cue(s, 'land'); return; }
    // seduto: la slitta affonda, la neve schizza, le renne sobbalzano
    s.mode = 'seat'; s.seatT = 0; s.qv -= 2.5; s.sled.dipV += 105; s.sled.tiltV += .9; s.cam.shake = 4;
    puffs(s, SLED_X - 40, 0, 10, 120); puffs(s, SLED_X + 50, 0, 10, 120); stars(s, s.x, s.y - 34, 12, 120);
    cue(s, 'jump');
  }

  function stepSeat(s, dt) {
    const L = s.sled, p = s.seatT;
    s.seatT += dt;
    const t = s.seatT, go = t - T_GO;
    if (p < HO[0] - .02 && t >= HO[0] - .02) cue(s, 'hoho');
    if (p < T_GO - .5 && t >= T_GO - .5) cue(s, 'reins');
    if (p < T_GO && t >= T_GO) { cue(s, 'launch'); puffs(s, SLED_X - 60, 0, 12, 110); s.cam.shake = 2; }
    const wd = TAU * 3.6, wt = TAU * 2.6;
    L.dipV += (-wd * wd * L.dip - 2 * .3 * wd * L.dipV) * dt; L.dip = clamp(L.dip + L.dipV * dt, -4, 5);
    L.tiltV += (-wt * wt * L.tilt - 2 * .24 * wt * L.tiltV) * dt; L.tilt += L.tiltV * dt;
    // un attimo indietro, poi lo strappo
    if (go > 0) L.v = 350 * ramp(go, -.15, 1.35);
    L.d += L.v * dt;
    L.ph += Math.max(L.v, 0) * dt / 105;
    s.x = SLED_X + SEAT[0] + L.d;
    s.y = flight(s.x).y;
    s.turn = t < .5 ? 1 : t < T_GO - .55 ? ease(s.turn, .12, 12) : go < 1 ? ease(s.turn, 1, 12) : ease(s.turn, .35, 8);
    s.lean = ease(s.lean, go > 0 && go < .7 ? -.24 : go > .7 ? -.05 : 0, 10);
    // neve dai pattini, poi polvere di stelle
    if (go > 0) {
      const m = riding(s, -66), fly = m[5] < -4;
      if (!fly && s.rnd() < dt * 50) puffs(s, m[4], m[5], 1, 90);
      if (go > .5 && go < T_OUT && s.rnd() < dt * 75) part(s, { kind: 'star', x: m[4] + s.rnd() * 60, y: m[5] - 2 - s.rnd() * 14, vx: L.v * .12, vy: 10 - 20 * s.rnd(), g: 26, r: 1.8 + 3.4 * s.rnd(), life: .9 + .7 * s.rnd(), c: s.rnd() < .6 ? '#ffd95e' : '#fff' });
      if (go > T_OUT && go - dt <= T_OUT) cue(s, 'away');
      if (go > T_MOON && go - dt <= T_MOON) cue(s, 'moon');
      if (go > T_END) s.done = true;
    }
  }

  function collect(s, dt) {
    s.reach = 0;
    let look = 0;
    GIFTS.forEach((g, i) => {
      const o = s.gifts[i];
      if (!o.got) {
        const d = g.x - GRAB - s.x;
        if (d < 52 && d > -4 && s.mode !== 'seat') { s.reach = ramp(52 - d, 0, 40); s.reachTo = [g.x, g.y]; look = s.reach * (g.y - s.y < -40 ? -.2 : .16); }
        if (d <= 0) {
          o.got = 1e-6; o.from = [g.x - s.x, g.y - s.y]; s.stop = .055; s.joy = .62; s.full++; s.qv += .8;
          stars(s, g.x, g.y, 9, 130); part(s, { kind: 'ring', x: g.x, y: g.y, r: 26, life: .3 });
          cue(s, 'collect', i);
        }
      }
      if (o.got && o.got < 1) {                      // in mano un istante, poi un lancio sopra il cappello fin dentro il sacco
        o.got = Math.min(1, o.got + dt / TOSS);
        const u = c01((o.got - HOLD) / (1 - HOLD)), v = 1 - u, dip = 5 * bump(o.got, 0, HOLD * 1.6);
        const [ax, ay] = o.from, bx = s.sack[0] - s.x, by = s.sack[1] - 12 - s.y, top = -200 - .5 * (ay + by);
        o.x = s.x + v * v * ax + 2 * u * v * 8 + u * u * bx;
        o.y = s.y + v * v * ay + 2 * u * v * top + u * u * by + dip;
        o.spin = -TAU * sm(u);
        // la mano accompagna il regalo e poi lo lascia andare
        const hold = 1 - ramp(o.got, .28, .62);
        if (hold > s.reach) { s.reach = hold; s.reachTo = [o.x, o.y]; }
        look = -.22 * (1 - ramp(o.got, .6, .95));
        if (o.got === 1) { s.sackQV += 6; s.qv -= .9; stars(s, s.sack[0], s.sack[1] - 14, 6, 70); }
      }
    });
    s.look = ease(s.look || 0, look, 14);
  }

  function camera(s) {
    const c = s.cam;
    if (s.mode === 'seat' && s.seatT - T_GO > T_OUT) {      // la slitta è uscita: l'inquadratura rallenta e si ferma sulla luna
      const f = Math.exp(-2.2 * DT);
      c.vx *= f; c.vy *= f; c.x += c.vx * DT; c.y += c.vy * DT;
      return;
    }
    const px = c.x, py = c.y;
    let x, y, w;
    if (s.mode === 'door') { x = 22 + 14 * ramp(s.t, 1, 1.8); y = -34; w = 178 + 24 * ramp(s.t, .8, 1.8); }
    else if (s.mode !== 'seat') {
      const last = JUMPS.length - 1, u = s.jump === last ? ramp(s.x, 720, 900) : 0;
      // ultimo salto: l'inquadratura arriva prima di Babbo e lo aspetta ferma sulla slitta
      x = lerp(s.x + lerp(38, 26, u), SLED_X + FRAME * 236, s.jump === last ? ramp(s.x, 815, 935) : 0); y = -34 + s.y * (s.view.h > s.view.w ? .55 : .36); w = lerp(236, 214, u);
      if (s.mode === 'air' && s.jump === last && s.x > 890) w = 236;
    } else {
      /* La slitta sullo schermo può solo stare ferma o avanzare: la sua distanza dal centro, in
         proporzione all'inquadratura, resta quella dell'atterraggio e poi cresce verso destra. */
      const go = s.seatT - T_GO, half = s.view.half(340), out = c01(go / T_OUT);
      if (c.keep === undefined) c.keep = (c.x - SLED_X) / c.w;
      w = lerp(236, 250, ramp(s.seatT, 0, 1)) + 90 * ramp(go, 0, 1.7);
      c.w = ease(c.w, w, 4);
      x = SLED_X + s.sled.d + c.keep * c.w - (half + c.keep * 340 + 145) * out * out;
      c.x = x; y = -38 + flight(SLED_X + s.sled.d + 74).y * .74;
    }
    const k = s.mode === 'door' ? 20 : 6.5;
    c.x = ease(c.x, x, k); c.y = ease(c.y, y, 5); c.w = ease(c.w, w, 4);
    c.vx = (c.x - px) / DT; c.vy = (c.y - py) / DT;
    c.shake = ease(c.shake, 0, 8);
  }

  /* ================= DISEGNO ================= */
  const P = d => new Path2D(d);
  const HEAD = {
    beard: P('M17.2 32.4Q14.6 40.4 17.8 47Q17.2 52.8 22 55Q23.4 60.4 28.2 60.4Q32 64 35.8 60.4Q40.6 60.4 42 55Q46.8 52.8 46.2 47Q49.4 40.4 46.8 32.4Q44 43.6 38 44.2Q32 41.6 26 44.2Q20 43.6 17.2 32.4Z'),
    curls: P('M24.6 51Q26 55.6 29.4 57.6M39.4 51Q38 55.6 34.6 57.6M32 52V58'),
    stache: P('M32 41.4Q28 38.8 24.4 40.4Q21.2 42 22.4 44.8Q26 43.2 28.6 44.2Q31 44.6 32 42.8Q33 44.6 35.4 44.2Q38 43.2 41.6 44.8Q42.8 42 39.6 40.4Q36 38.8 32 41.4Z')
  };
  const SLED = {
    run: P('M164 336H268Q284 336 284 318'), legs: P('M186 336V322M250 336V322'),
    back: P('M172 304H262Q270 304 274 292L284 294Q281 322 262 326H182Q168 326 172 304Z'),
    front: P('M174 314H268Q266 326 258 326H184Q174 326 174 314Z')
  };
  const STAR = P('M0 -6L1.7 -1.7 6 0 1.7 1.7 0 6 -1.7 1.7 -6 0 -1.7 -1.7Z');
  const BOW = P('M10 1Q3 -6 6 0Q8 2 10 1Q12 2 14 0Q17 -6 10 1Z');
  let ctx = null, art = null;

  function shape(path, fill, line, width) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
    if (line !== null) { ctx.strokeStyle = line || INK; ctx.lineWidth = width || 1.7; ctx.stroke(path); }
  }
  function ball(x, y, rx, ry, fill, line) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, TAU);
    ctx.fillStyle = fill; ctx.fill();
    if (line !== null) { ctx.strokeStyle = INK; ctx.lineWidth = line || 1.7; ctx.stroke(); }
  }
  const within = (m, fn) => { ctx.save(); ctx.transform(...m); fn(); ctx.restore(); };
  function gloss(x, y, r, a, b, c) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, a); g.addColorStop(.62, b); g.addColorStop(1, c); return g; }

  /* due segmenti: dal punto a al punto b, con il gomito o ginocchio dalla parte di `side` */
  function joint(a, b, l1, l2, side) {
    let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || .01;
    const max = (l1 + l2) * .995;
    if (d > max) { b = [a[0] + dx / d * max, a[1] + dy / d * max]; dx = b[0] - a[0]; dy = b[1] - a[1]; d = max; }
    const u = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)) * side;
    return [[a[0] + dx / d * u + dy / d * h, a[1] + dy / d * u - dx / d * h], b];
  }
  function limb(a, k, b, w, color) {
    ctx.beginPath(); ctx.moveTo(...a);
    ctx.quadraticCurveTo(lerp(a[0], k[0], .75), lerp(a[1], k[1], .75), ...[lerp(k[0], lerp(a[0], b[0], .5), .12), lerp(k[1], lerp(a[1], b[1], .5), .12)]);
    ctx.lineTo(...b);
    ctx.strokeStyle = INK; ctx.lineWidth = w + 3.4; ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
  }
  function cuff(k, b, w) {                            // polsino bianco di traverso
    const a = Math.atan2(b[1] - k[1], b[0] - k[0]);
    within(mul(move(...b), turn(a)), () => { ctx.beginPath(); ctx.roundRect(-3.4, -w / 2, 5, w, 2.2); shapeNow(WHITE, 1.5); });
  }
  function shapeNow(fill, w) { ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = w || 1.7; ctx.stroke(); }

  /* bend: quanto si vede il ginocchio (0 di fronte: gamba dritta; 1 di profilo) */
  function leg(hx, hy, foot, dark, bend, flip) {
    const [knee, b] = joint([hx, hy], [foot[0], foot[1] - 5], THIGH, SHIN, 1);
    const k = [lerp((hx + b[0]) / 2, knee[0], bend), lerp((hy + b[1]) / 2, knee[1], bend)];
    limb([hx, hy], k, b, 9.4, dark ? '#c93b49' : '#ea4f59');
    within(mul(move(...b), mul(turn(foot[2]), size(flip ? -1 : 1, 1))), () => {
      ctx.beginPath(); ctx.moveTo(-5.5, -3); ctx.lineTo(5, -3); ctx.quadraticCurveTo(5.4, .2, 9.6, .8); ctx.quadraticCurveTo(12.6, 1.6, 12, 5); ctx.lineTo(-5, 5); ctx.quadraticCurveTo(-6.4, 1, -5.5, -3); ctx.closePath();
      shapeNow(dark ? '#2c3559' : '#3a466e');
      ctx.beginPath(); ctx.roundRect(-6.8, -5.8, 13.2, 4.8, 2.3); shapeNow(WHITE, 1.5);
    });
  }
  /* posizione del piede nel ciclo di corsa: appoggio (.4) all'indietro, poi volo con il tallone che sale */
  function stride(p, reach) {
    p = (p % 1 + 1) % 1;
    if (p < .4) { const u = p / .4; return [lerp(reach, -reach, u), 0, u < .2 ? -.35 * (1 - u * 5) : u > .6 ? (u - .6) * 1.5 : 0]; }
    const u = (p - .4) / .6;
    return [lerp(-reach, reach, sm(u)), -13 * Math.sin(Math.PI * Math.pow(u, .75)), lerp(.75, -.35, sm(u))];
  }
  function feet(s) {                                  // [vicino, lontano]
    const h = s.hip, spread = lerp(7, 1.5, s.turn);
    if (s.mode === 'seat') return [[17, 13, -.1], [21, 12, -.1]];
    if (s.mode === 'door') return [0, .5].map((o, i) => [i ? spread : -spread, h - 7 * Math.max(0, Math.sin((s.ph + o) * TAU)), 0]);
    if (s.mode === 'run' && s.x > ICE.a && s.x < ICE.b) return [[-7 + 2 * Math.sin(s.slideT * 13), h, 0], [16, h - 1.5, -.18]];
    const f = [0, .5].map(o => { const q = stride(s.ph + o, 17); return [q[0] + 1, h + q[1], q[2]]; });
    if (s.mode === 'run') return f;
    // in aria: slancio con una gamba avanti, raccolta, poi si allunga per atterrare
    const j = JUMPS[s.jump], u = (s.x - j.x0) / (j.x1 - j.x0), up = ramp(u, 0, .22), dn = ramp(u, .62, .96);
    const tuck = [[-14, h - 9, .75], [13, h - 11, -.1]], open = j.last ? [[13, h - 9, -.2], [19, h - 11, -.25]] : [[10, h - 1, -.2], [-3, h - 5, .2]];
    return tuck.map((a, i) => a.map((v, n) => lerp(lerp(f[i][n], v, up), open[i][n], dn)));
  }

  function mitten(b, k) {
    const a = Math.atan2(b[1] - k[1], b[0] - k[0]);
    within(mul(move(...b), turn(a)), () => { ball(3.6, 0, 4.9, 4.6, '#3a466e'); });
  }
  function arm(sh, to, side, dark) {
    const [k, b] = joint(sh, to, ARM1, ARM2, side);
    limb(sh, k, b, 8, dark ? '#c93b49' : '#f0545d');
    cuff(k, b, 9.6); mitten(b, k);
  }

  function drawSanta(s, B, part) {
    const seat = s.mode === 'seat', go = s.seatT - T_GO, T = s.turn;
    const toHip = (m, x, y) => inv(B.hip, ...at(m, x, y));
    const near = toHip(B.torso, lerp(-15, -8, T), -28), far = toHip(B.torso, lerp(15, 9, T), -28);
    const ice = s.mode === 'run' && s.x > ICE.a && s.x < ICE.b;
    // mano libera
    const sw = Math.sin(s.ph * TAU);
    let fh = [far[0] + 4 + 12 * -sw, far[1] + 15 - 5 * Math.abs(sw)];
    if (s.mode === 'door') fh = [far[0] + 3, far[1] + 21];
    if (s.mode === 'air') { const j = JUMPS[s.jump], u = (s.x - j.x0) / (j.x1 - j.x0); fh = [far[0] + 15, far[1] + lerp(4, -15, bump(u, -.2, 1.2))]; }
    if (ice) fh = [far[0] + 15 + 4 * Math.cos(s.slideT * 17), far[1] - 6 + 9 * Math.sin(s.slideT * 17)];
    if (seat) fh = [far[0] + 12 - 5 * bump(s.seatT, T_GO - .5, T_GO - .1), far[1] + 11 - 13 * bump(s.seatT, T_GO - .55, T_GO - .15)];
    if (s.reach) { const g = inv(B.hip, ...s.reachTo); fh = [lerp(fh[0], g[0] - 5, s.reach), lerp(fh[1], g[1] + 3, s.reach)]; }
    // mano del sacco: stringe il laccio davanti alla spalla; da seduto saluta o tiene le redini
    let nh = s.mode === 'door' ? [near[0] - 4 + 7 * T, near[1] + 14 * (1 - T) + 5] : [near[0] + 3, near[1] + 7];
    if (seat) {
      const wave = Math.max(ramp(s.seatT, .35, .55) * (1 - ramp(go, -.75, -.55)), ramp(go, .9, 1.15));
      // angolo e distanza dalla spalla: così il braccio resta disteso e non si annoda passando da redini a saluto
      const flick = bump(s.seatT, T_GO - .55, T_GO - .15), reins = .2 - .35 * flick, hello = 3.93 + .3 * Math.sin(s.seatT * 13);
      const a = lerp(reins, hello, wave), r = ARM1 + ARM2;
      nh = [near[0] + r * Math.cos(a), near[1] + r * Math.sin(a)];
    }
    s.handN = at(B.hip, ...nh);
    const f = feet(s);

    ctx.save(); ctx.transform(...B.hip);
    arm(far, fh, -1, true);
    const bend = s.mode === 'door' ? T : 1;
    leg(lerp(7, 4, T), 0, f[1], T > .5, bend);
    leg(lerp(-7, -3, T), 0, f[0], false, bend, s.mode === 'door' && T < .5);     // di fronte le punte guardano in fuori
    ctx.restore();

    within(B.torso, () => {
      ctx.beginPath(); ctx.moveTo(-19, -3); ctx.quadraticCurveTo(-21.5, -20, -16, -34); ctx.quadraticCurveTo(0, -40, 16, -34); ctx.quadraticCurveTo(lerp(21.5, 23, T), -18, 19, -3); ctx.quadraticCurveTo(0, 4, -19, -3); ctx.closePath();
      shapeNow(gloss(-6, -28, 34, '#ff8a8a', '#f0545d', '#cc3442'));
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#3a466e'; ctx.fillRect(-24, -18, 48, 6.6); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-24, -18, 48, 6.6);
      ctx.restore();
      const bx = 6.5 * T;
      ctx.beginPath(); ctx.roundRect(bx - 5.2, -19.4, 10.4, 9.2, 2.3); shapeNow('#f8c04a', 1.6);
      ctx.beginPath(); ctx.roundRect(bx - 2.2, -16.5, 4.4, 3.4, 1); shapeNow('#fff1b0', 1);
      ctx.beginPath(); ctx.moveTo(-20, -6); ctx.quadraticCurveTo(0, 1.4, 20, -6); ctx.quadraticCurveTo(22.4, -2, 20, 1); ctx.quadraticCurveTo(0, 8, -20, 1); ctx.quadraticCurveTo(-22.4, -2, -20, -6); ctx.closePath();
      shapeNow('#fdfeff');
    });
    drawHead(s, B);
    ctx.save(); ctx.transform(...B.hip); arm(near, nh, -1, false); ctx.restore();
  }

  function drawHead(s, B) {
    const T = s.turn, tip = inv(B.head, ...s.tip);
    const happy = Math.max(B.ho, c01(s.joy * 5)), effort = s.mode === 'air' && s.joy <= 0 ? .55 : 0;
    const ice = s.mode === 'run' && s.x > ICE.a && s.x < ICE.b && s.joy <= 0;
    within(B.head, () => {
      if (T > .3) ball(18.5, 38, 4.4 * T, 6.5, '#eef4fb', 1.5);                       // capelli sulla nuca
      ball(32 + 1.2 * T, 34.4, 14.8, 12.2, gloss(28, 30, 22, '#ffe9d2', '#fcd2ae', '#efb486'));
      ctx.save(); ctx.translate(3 * T, 0);
      shape(HEAD.beard, gloss(26, 42, 26, '#ffffff', '#f6faff', '#d5e3f2')); shape(HEAD.curls, null, '#c6d6e8', 1.4);
      ctx.restore();
      ctx.save(); ctx.translate(6 * T, 0);
      const m = Math.max(happy, effort, ice ? .9 : 0);
      ctx.beginPath(); ctx.ellipse(32, 46 + 1.6 * m, 2.7 + 1.5 * m, 1.2 + 3.4 * m, 0, 0, TAU); ctx.fillStyle = '#7a2639'; ctx.fill();
      if (m > .3) { ctx.beginPath(); ctx.ellipse(32, 47.6 + 3 * m, 1.9 + m * .7, 1.5 * m, 0, 0, TAU); ctx.fillStyle = '#ff7b8b'; ctx.fill(); }
      shape(HEAD.stache, '#fbfdff', INK, 1.6);
      ball(25, 38.4, 2.9, 1.9, 'rgba(255,120,130,.45)', null); ball(39.5, 38.4, 2.4, 1.9, 'rgba(255,120,130,.45)', null);
      ball(32 + 1.4 * T, 37.6, 3.4, 3.3, '#f2937f', 1.6); ball(31 + 1.4 * T, 36.6, 1, 1, 'rgba(255,255,255,.7)', null);
      // occhi: aperti, socchiusi (battito) o felici
      const blink = s.t % 2.7 < .1 ? .12 : 1, wide = ice ? 1.22 : 1;
      [26.4, 37.4 - .6 * T].forEach((x, i) => {
        if (happy > .35) { ctx.beginPath(); ctx.arc(x, 33.6, 2.7, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = '#1e2947'; ctx.lineWidth = 1.9; ctx.stroke(); return; }
        const rx = 2.3 * wide * (i ? 1 - .14 * T : 1), gx = .5 * T, gy = s.reach ? clamp((s.reachTo[1] - s.y + 45) * .05, -1, 1) : 0;
        ball(x + gx, 32.4 + gy, rx, 2.75 * wide * blink, '#1e2947', null);
        if (blink === 1) { ball(x + gx - .5, 31.4 + gy, .95, .95, '#fff', null); ball(x + gx + .8, 33.5 + gy, .45, .45, 'rgba(255,255,255,.8)', null); }
      });
      ctx.restore();
      // cappello: la punta è un punto fisico, la stoffa la segue
      ctx.save();
      const flip = tip[0] > 32, tx = flip ? 64 - tip[0] : tip[0], ty = tip[1];
      if (flip) { ctx.translate(64, 0); ctx.scale(-1, 1); }
      ctx.beginPath(); ctx.moveTo(47.4, 28); ctx.bezierCurveTo(47, 13, 38, 5, 29, 5.4);
      ctx.bezierCurveTo(22, 5.6, lerp(tx, 24, .4), ty - 6, tx, ty - 2.5); ctx.lineTo(tx + 1.5, ty + 2.5);
      ctx.bezierCurveTo(lerp(tx, 20, .6), lerp(ty, 15, .5), 18, 18, 16.8, 28); ctx.closePath();
      shapeNow(gloss(30, 12, 26, '#ff8a8a', '#f0545d', '#cc3442'));
      ctx.restore();
      ctx.beginPath(); ctx.roundRect(14.4 + .6 * T, 23.8, 35.2, 7.8, 3.9); shapeNow('#fdfeff');
      ball(tip[0], tip[1], 5, 5, '#fdfeff');
    });
  }

  function drawSack(s) {
    const [x, y] = s.sack, f = s.full, r = 11 + f * 1.9, q = s.sackQ;
    const lean = clamp(s.sackV[0] * .0009, -.3, .3);
    // laccio dalla mano
    if (s.mode !== 'seat' && s.handN) { ctx.beginPath(); ctx.moveTo(...s.handN); ctx.quadraticCurveTo(x + 8, y - r * 1.1, x + 2, y - r * .8); ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.stroke(); ctx.strokeStyle = '#e9b86b'; ctx.lineWidth = 1.6; ctx.stroke(); }
    within(mul(move(x, y), mul(turn(lean + (s.mode === 'seat' ? 0 : -.25)), size(1 + q * .5, 1 - q * .5))), () => {
      // i regali presi spuntano dall'apertura
      for (let i = 0; i < f; i++) if (s.gifts[i].got === 1 && i > f - 4) within(mul(move((i % 3 - 1) * r * .42, -r * .95 - (i % 2) * 2), turn((i % 3 - 1) * .4)), () => gift(GIFTS[i], .62));
      ctx.beginPath(); ctx.moveTo(-r * .45, -r * .85); ctx.quadraticCurveTo(-r * 1.3, -r * .3, -r * 1.12, r * .5); ctx.quadraticCurveTo(-r * .9, r * 1.08, 0, r * 1.05); ctx.quadraticCurveTo(r * .95, r * 1.08, r * 1.12, r * .45); ctx.quadraticCurveTo(r * 1.25, -r * .3, r * .45, -r * .85); ctx.closePath();
      shapeNow(gloss(-r * .3, -r * .3, r * 1.7, '#e0a765', '#c4864a', '#95602f'), 1.3);
      ctx.beginPath(); ctx.moveTo(-r * .2, -r * .5); ctx.quadraticCurveTo(-r * .5, 0, -r * .42, r * .5); ctx.moveTo(r * .3, -r * .5); ctx.quadraticCurveTo(r * .55, -r * .1, r * .5, r * .3); ctx.strokeStyle = 'rgba(90,50,20,.4)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-r * .62, -r * 1.02, r * 1.24, r * .3, r * .15); shapeNow('#f3d3a0', 1.2);
      ctx.save(); ctx.translate(0, r * .22); ctx.scale(r * .06, r * .06); shape(STAR, '#ffd95e', '#7d4f24', 1); ctx.restore();
    });
  }

  function gift(g, k) {
    ctx.save(); ctx.scale(k, k); ctx.translate(-10, -10);
    ctx.beginPath(); ctx.roundRect(0, 0, 20, 20, 3); ctx.fillStyle = g.c; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(1, 1, 18, 5);
    ctx.fillStyle = g.r; ctx.fillRect(8.4, 0, 3.2, 20); ctx.fillRect(0, 8.6, 20, 3.2);
    ctx.beginPath(); ctx.roundRect(0, 0, 20, 20, 3); ctx.strokeStyle = INK; ctx.lineWidth = 1.7; ctx.stroke();
    shape(BOW, g.r, INK, 1.3);
    ctx.restore();
  }

  /* renna: corpo e testa sono i disegni originali, zampe a due segmenti al galoppo */
  function drawDeer(s, i) {
    const seat = s.mode === 'seat', go = seat ? s.seatT - T_GO : -9, m0 = riding(s, DEER[i]);
    const jolt = seat ? bump(s.seatT, .04 + .07 * i, .34 + .07 * i) : 0;
    const rear = bump(go, -.42 + .05 * i, .12 + .05 * i), amp = ramp(go, 0, .35), ph = s.sled.ph + (i ? .22 : 0);
    const bob = -7 * jolt - 4.5 * amp * Math.abs(Math.sin(ph * TAU));
    const breathe = .5 * Math.sin(s.t * 3 + i);
    const rot = -.3 * rear + amp * .07 * Math.sin(ph * TAU + .8);
    const m = mul(m0, mul(size(DEER_K, DEER_K), mul(move(-14, -30), mul(turn(rot), move(14, bob)))));
    const paw = i === 1 ? bump(s.seatT, 1.35, 1.75) + bump(s.seatT, 1.75, 2.1) : 0;
    const LEGS = [[-13, .1, 1], [19, .6, 1], [-19, 0, 0], [13, .5, 0]];
    const one = ([hx, o, dark]) => {
      const f = stride(ph + o, 17), front = hx > 0;
      let fx = hx + f[0] * amp + (front ? 1 : -1), fy = 30 - 3 * jolt - bob + f[1] * amp * .9;
      if (front) { fx += 9 * rear; fy -= 13 * rear; if (!dark) { fx += 8 * paw; fy -= 9 * paw; } } else fy += 6 * rear;
      const a = [hx, 4], [k, b] = joint(a, [fx, fy - 4], 11.6, 11.6, front ? 1 : -1);
      limb(a, k, b, 5.6, dark ? '#a8683a' : '#c08250');
      within(mul(move(...b), turn(f[2] * amp)), () => { ctx.beginPath(); ctx.moveTo(-3.6, -1.6); ctx.lineTo(3.6, -1.6); ctx.lineTo(5.2, 4); ctx.lineTo(-3.8, 4); ctx.closePath(); shapeNow('#3a466e', 1.5); });
    };
    within(m, () => {
      LEGS.slice(0, 2).forEach(one);
      art.draw('deerBody', -40, -35, 80, 55);
      LEGS.slice(2).forEach(one);
      within(mul(move(24, -26), mul(turn(-.5 * rot + .05 * breathe - .12 * jolt + amp * .08 * Math.sin(ph * TAU + 2)), move(-24, 26))), () => {
        art.draw('deerHead', -5, -65, 60, 55);
      });
    });
    s.noses = s.noses || []; s.noses[i] = at(m, 45, -29); (s.collars = s.collars || [])[i] = at(m, 12, -12);
  }

  function drawSled(s, front) {
    const base = mul(riding(s, 0), mul(size(SLED_K, SLED_K), move(-220, -338)));
    const box = mul(sledBody(s), mul(size(SLED_K, SLED_K), move(-220, -338)));
    ctx.lineCap = 'round';
    if (!front) {
      within(base, () => { shape(SLED.run, null, INK, 6.6); shape(SLED.legs, null, INK, 6); shape(SLED.run, null, '#f8c04a', 3.8); shape(SLED.legs, null, '#f8c04a', 3.2); });
      within(box, () => { shape(SLED.back, '#d8434f'); });
    } else within(box, () => {
      ctx.beginPath(); ctx.moveTo(172, 309); ctx.quadraticCurveTo(220, 313, 262, 309); ctx.quadraticCurveTo(275, 306, 279, 293); ctx.lineTo(284, 294); ctx.quadraticCurveTo(281, 322, 262, 326); ctx.lineTo(182, 326); ctx.quadraticCurveTo(170, 325, 172, 309); ctx.closePath();
      shapeNow(gloss(210, 308, 80, '#ff8a8a', '#f0545d', '#cc3442'));
      ctx.beginPath(); ctx.moveTo(180, 320); ctx.quadraticCurveTo(222, 324, 256, 320); ctx.quadraticCurveTo(271, 317, 275, 304); ctx.strokeStyle = '#ffd95e'; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); ctx.translate(208, 316.5); shape(STAR, '#ffd95e', null); ctx.restore();
    });
  }

  function reins(s) {
    if (!s.collars) return;
    const snap = s.mode === 'seat' ? bump(s.seatT, T_GO - .45, T_GO) : 0, hand = s.mode === 'seat' && s.seatT > .4 ? at(body(s).hip, 21, -14 - 13 * bump(s.seatT, T_GO - .55, T_GO - .15)) : at(sledBody(s), 62, -46);
    ctx.beginPath(); ctx.moveTo(...hand);
    const tight = s.mode === 'seat' ? ramp(s.seatT, T_GO - .1, T_GO + .3) : 0;
    let p = hand;
    s.collars.forEach((c, i) => { const sag = lerp(12, 2, tight) - (i ? 8 : 26) * snap; ctx.quadraticCurveTo((p[0] + c[0]) / 2, (p[1] + c[1]) / 2 + sag, ...c); p = c; });
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke(); ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.2; ctx.stroke();
  }

  /* ---------- fondali ---------- */
  const SKY = [['#8fc6ee', '#5a4f9c', '#0e1742'], ['#c4e2f8', '#d583a8', '#26397a'], ['#eef8ff', '#ffd0a6', '#5a72ba']];
  function pine(x, y, h, color) {
    ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < 3; i++) { const top = y - h + i * h * .24, w = h * (.17 + i * .07), b = top + h * .42; ctx.moveTo(x, top); ctx.lineTo(x + w, b); ctx.lineTo(x - w, b); ctx.closePath(); }
    ctx.rect(x - h * .035, y - h * .14, h * .07, h * .14);
    ctx.fill();
  }
  const FOREST = [0, 1, 2].map(l => { const r = rng(40 + l); return Array.from({ length: 26 }, (_, i) => [i * 46 + r() * 30, 44 + r() * 46]); });
  const NIGHT = (() => { const r = rng(7); return Array.from({ length: 90 }, () => [r(), r() * .66, .5 + r() * 1.3, r() * 9]); })();
  const FLAKES = (() => { const r = rng(9); return Array.from({ length: 90 }, () => [r(), r(), r(), r()]); })();

  const moonAt = (W, gy, n) => [W * .62, lerp(gy * 1.05, gy * .4, ramp(n, .35, 1))];
  function backdrop(s, W, H, k, gy, n) {
    const g = ctx.createLinearGradient(0, 0, 0, gy);
    SKY.forEach((c, i) => g.addColorStop([0, .62, 1][i], mix3(c, n)));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const u = Math.min(W, H) / 390, dark = ramp(n, .55, 1);
    if (dark > 0) {
      ctx.fillStyle = '#fff';
      NIGHT.forEach(([x, y, r, o]) => { ctx.globalAlpha = dark * (.35 + .65 * Math.abs(Math.sin(s.t * 1.3 + o))); ctx.beginPath(); ctx.arc(x * W, y * gy * 1.05, r * u, 0, TAU); ctx.fill(); });
      ctx.globalAlpha = 1;
    }
    // luna: sale dietro le montagne
    const mr = 34 * u, [mx, my] = moonAt(W, gy, n);
    ctx.globalAlpha = ramp(n, .35, .6);
    const halo = ctx.createRadialGradient(mx, my, mr * .8, mx, my, mr * 3.4); halo.addColorStop(0, 'rgba(255,246,214,.5)'); halo.addColorStop(1, 'rgba(255,246,214,0)');
    ctx.fillStyle = halo; ctx.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    ball(mx, my, mr, mr, '#fff8dc', null);
    [[-.35, -.25, .2], [.32, .3, .15], [.22, -.42, .1], [-.42, .38, .12]].forEach(c => ball(mx + c[0] * mr, my + c[1] * mr, c[2] * mr, c[2] * mr, 'rgba(226,212,160,.7)', null));
    ctx.globalAlpha = 1;
    // stella cadente mentre Babbo ride
    const sh = s.mode === 'seat' ? (s.seatT - .9) / .9 : -1;
    if (sh > 0 && sh < 1) {
      const x = W * (.95 - .75 * sh), y = gy * (.12 + .22 * sh), l = 90 * u * Math.sin(Math.PI * sh), a = Math.atan2(gy * .22, -W * .75);
      const g2 = ctx.createLinearGradient(x, y, x - Math.cos(a) * l, y - Math.sin(a) * l); g2.addColorStop(0, '#fff'); g2.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g2; ctx.lineWidth = 2.4 * u; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a) * l, y - Math.sin(a) * l); ctx.stroke();
      ctx.save(); ctx.translate(x, y); ctx.scale(1.1 * u, 1.1 * u); ctx.rotate(sh * 5); ctx.fillStyle = '#fff6c9'; ctx.fill(STAR); ctx.restore();
    }
    // montagne, boschi: più sono lontani, meno si muovono
    const cx = s.cam.x * k, lift = (y, f) => gy - (s.cam.y + 34) * k * f + y * k;
    const M = ['#cfe2f3', '#8d78b8', '#33458c'], M2 = ['#f3f9fe', '#e2b3cb', '#7f93d4'];
    const span = 300 * k;
    for (let i = -1; i < W / span + 2; i++) {
      const x = i * span - (cx * .08 % span + span) % span, b = lift(6, .1);
      ctx.fillStyle = mix3(M, n); ctx.beginPath(); ctx.moveTo(x - 20 * k, b); ctx.lineTo(x + 78 * k, b - 128 * k); ctx.lineTo(x + 128 * k, b - 74 * k); ctx.lineTo(x + 196 * k, b - 150 * k); ctx.lineTo(x + 326 * k, b); ctx.fill();
      ctx.fillStyle = mix3(M2, n);
      [[78, 128], [196, 150]].forEach(([px, h]) => { ctx.beginPath(); ctx.moveTo(x + px * k, b - h * k); ctx.lineTo(x + (px + 27) * k, b - (h - 29) * k); ctx.lineTo(x + (px + 11) * k, b - (h - 24) * k); ctx.lineTo(x + (px + 1) * k, b - (h - 34) * k); ctx.lineTo(x + (px - 9) * k, b - (h - 23) * k); ctx.lineTo(x + (px - 22) * k, b - (h - 29) * k); ctx.fill(); });
    }
    const C = [['#b6d3ea', '#745fa3', '#2c3d80'], ['#8fb8d8', '#574a8c', '#22316c']];
    [.2, .42].forEach((f, l) => {
      const w = 26 * 46 * k, b = lift(5, f), z = l ? 1.25 : .9;
      ctx.fillStyle = mix3(C[l], n); ctx.fillRect(0, b - 6 * k, W, H);
      FOREST[l].forEach(([px, h]) => { let x = (px * k - cx * f) % w; if (x < -60 * k) x += w; if (x < W + 60 * k) pine(x, b, h * z * k, mix3(C[l], n)); });
    });
  }

  /* ---------- la slitta in lontananza: rientra da destra e va verso la luna ----------
     È lo stesso convoglio che galoppa fuori schermo, ridisegnato piccolo e specchiato.
     Posizione e grandezza calano insieme, come per chi si allontana davvero. */
  function farAt(go, W, gy, u) {
    const p = c01((go - T_BACK) / (T_MOON - T_BACK)), q = 1 - p, e = 1 - Math.pow(q, 1.9), z = .7 * u * Math.pow(q, 1.2);
    const [mx, my] = moonAt(W, gy, 1), ax = W + 100 * u;
    // salita dolce: il dislivello dipende dalla strada da fare, quindi l'inclinazione è simile su ogni schermo
    const rise = Math.min(.25 * (ax - mx), gy * .3), A = [ax, my + rise], C = [lerp(ax, mx, .5), my + rise * .62], B = [mx, my];
    const bez = i => (1 - e) * (1 - e) * A[i] + 2 * e * (1 - e) * C[i] + e * e * B[i];
    const dir = i => (1 - e) * (C[i] - A[i]) + e * (B[i] - C[i]);
    return { x: bez(0), y: bez(1) + 5 * z * Math.sin(go * 3.4), z, pitch: Math.atan2(-dir(1), -dir(0)) };
  }
  function farSled(s, B, W, H, gy) {
    const go = s.seatT - T_GO, u = Math.min(W, H) / 390;
    if (s.mode !== 'seat' || go < T_BACK) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // scia di stelle: ognuna nasce dietro i pattini e resta lì a spegnersi
    for (let i = Math.floor(go / .045), n = 0; n < 34; i--, n++) {
      const born = i * .045, age = (go - born) / 1.5;
      if (born < T_BACK || born > T_MOON || age > 1) continue;
      const f = farAt(born, W, gy, u), r = i * 12.9898, a = Math.sin(r) * .5, b = Math.sin(r * 1.7);
      const back = (118 + 26 * a) * f.z, k = (.5 + .35 * b + 1.9 * f.z / u) * u * .62 * (1 - age * age) * Math.min(1, .25 + f.z * 6 / u);
      ctx.save(); ctx.translate(f.x + Math.cos(f.pitch) * back, f.y + Math.sin(f.pitch) * back + (16 + 16 * b) * f.z + 10 * u * age * f.z);
      ctx.rotate(age * 4 + r); ctx.scale(k, k); ctx.fillStyle = i % 3 ? '#ffd95e' : '#fff'; ctx.fill(STAR); ctx.restore();
    }
    if (go < T_MOON) {
      const f = farAt(go, W, gy, u), m = riding(s, 55);
      ctx.save();
      ctx.translate(f.x, f.y); ctx.rotate(f.pitch); ctx.scale(-f.z, f.z); ctx.rotate(Math.atan(SLOPE)); ctx.translate(-m[4], -m[5]);
      drawSled(s, false); drawDeer(s, 1); drawDeer(s, 0); drawSack(s); drawSanta(s, B); drawSled(s, true); reins(s);
      ctx.globalCompositeOperation = 'lighter';
      light(...s.noses[1], 26 + 4 * Math.sin(s.t * 6), 'rgba(255,60,70,.7)', .8);
      ctx.restore();
    }
    // un ultimo luccichio sulla luna
    const g = (go - T_MOON + .05) / .6;
    if (g > 0 && g < 1) {
      const [x, y] = moonAt(W, gy, 1), k = 9 * u * Math.sin(Math.PI * g);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; light(x, y, 90 * u, 'rgba(255,240,180,.25)', Math.sin(Math.PI * g)); ctx.restore();
      ctx.save(); ctx.translate(x, y); ctx.rotate(g * .8); ctx.fillStyle = '#fff'; ctx.scale(k * .16, k); ctx.fill(STAR); ctx.scale(6.25, .16); ctx.fill(STAR); ctx.restore();
    }
  }

  /* ---------- mondo ---------- */
  function terrain(s, n, x0, x1, depth) {
    const top = ['#ffffff', '#ffeef0', '#d3dffa'], low = ['#cfe5f7', '#c5a9d0', '#7488cc'];
    ctx.beginPath(); ctx.moveTo(x0, depth);
    for (let x = x0; x <= x1; x += 3) ctx.lineTo(x, groundY(x));
    ctx.lineTo(x1, depth); ctx.closePath();
    const g = ctx.createLinearGradient(0, -60, 0, 170);
    g.addColorStop(0, mix3(top, n)); g.addColorStop(.32, mix3(top, n)); g.addColorStop(1, mix3(low, n));
    ctx.fillStyle = g; ctx.fill();
    // orlo della neve e dune in primo piano
    ctx.beginPath(); for (let x = x0; x <= x1; x += 3) ctx.lineTo(x, groundY(x));
    ctx.strokeStyle = mix3(['#b9d6ec', '#b48fbe', '#7086cf'], n); ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = mix3(['#e6f2fc', '#eccfdd', '#aebff0'], n);
    for (let i = Math.floor(x0 / 170); i <= x1 / 170; i++) { ctx.beginPath(); ctx.ellipse(i * 170 + 40, 40, 74, 9, -.03, 0, TAU); ctx.ellipse(i * 170 + 120, 82, 96, 12, .03, 0, TAU); ctx.fill(); }
    // orme
    ctx.fillStyle = mix3(['#c3dcef', '#c9a5c4', '#8ea2de'], n);
    s.prints.forEach(p => { if (p[0] > x0 && p[0] < x1) { ctx.beginPath(); ctx.ellipse(p[0], p[1] + 3, 4.6, 1.5, slopeAt(p[0]), 0, TAU); ctx.fill(); } });
    // laghetto ghiacciato
    const c = (ICE.a + ICE.b) / 2, w = (ICE.b - ICE.a) / 2;
    ctx.beginPath(); ctx.ellipse(c, 5, w + 6, 8, 0, 0, TAU); ctx.fillStyle = mix3(['#a5dcf5', '#a48fd6', '#5c80d8'], n); ctx.fill(); ctx.strokeStyle = '#eaf7ff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(c - 44, 4); ctx.lineTo(c - 14, 4); ctx.moveTo(c + 6, 7.5); ctx.lineTo(c + 48, 7.5); ctx.moveTo(c - 26, 9.5); ctx.lineTo(c - 8, 9.5); ctx.stroke();
  }
  function particles(s) {
    s.parts.forEach(p => {
      const u = p.age / p.life;
      if (p.kind === 'puff') { ctx.globalAlpha = .9 * (1 - u); ball(p.x, p.y, p.r * (.6 + u * 1.3), p.r * (.6 + u * 1.3), '#fff', null); }
      else if (p.kind === 'ring') { ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(p.x, p.y, 8 + p.r * (1 - (1 - u) * (1 - u)), 0, TAU); ctx.strokeStyle = '#fff6c9'; ctx.lineWidth = 4 * (1 - u); ctx.stroke(); }
      else { const k = p.r / 6 * (1 - u * u) * 1.5; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.age * 4 + p.r); ctx.scale(k, k); ctx.fillStyle = p.c; ctx.fill(STAR); ctx.restore(); }
    });
    ctx.globalAlpha = 1;
  }
  function light(x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
  }
  const shadow = (x, y, r, a) => { ctx.globalAlpha = a; ball(x, y + 2, r, r * .16, '#54689f', null); ctx.globalAlpha = 1; };

  function draw(s, c, W, H, dpr) {
    ctx = c;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const k = s.view.scale(s.cam.w) * dpr, gy = H * s.view.horizon;
    const n = s.mode === 'seat' ? 1 : lerp(ramp(s.x, 60, 480) * .5, 1, ramp(s.x, 470, 860));
    const sh = s.cam.shake, ox = W / 2 + sh * k * Math.sin(s.t * 71), oy = gy + sh * k * .8 * Math.cos(s.t * 83);
    backdrop(s, W, H, k, gy, n);
    ctx.setTransform(k, 0, 0, k, ox - s.cam.x * k, oy - (s.cam.y + 34) * k);
    const x0 = s.cam.x - W / 2 / k - 12, x1 = s.cam.x + W / 2 / k + 12, seen = (x, r) => x + r > x0 && x - r < x1;

    // tifosi e scenografia dietro la neve
    FANS.forEach(([id, x], i) => {
      if (!seen(x, 30)) return;                            // sono già lì; s.fans dice solo quanto si agitano
      const hop = Math.abs(Math.sin(s.t * 8 + i)) * (5 + 11 * c01(s.joy * 2.4)) * s.fans[i], sz = 46;
      const lean = .12 * Math.sin(s.t * 8 + i) * s.fans[i], gy0 = groundY(x) + (x > HILL.a && x < HILL.b ? 4 : 12);   // in salita un po' più fuori: la collina li copre
      ctx.save(); ctx.translate(x, gy0); ctx.rotate(lean); art.draw('fan-' + id, -sz / 2, -42 - hop, sz, sz); ctx.restore();
    });
    terrain(s, n, x0, x1, (H - oy) / k + s.cam.y + 60);
    if (seen(8, 90)) {
      for (let i = 0; i < 4; i++) {
        const u = (s.t * .32 + i / 4) % 1;
        ctx.globalAlpha = .75 * (1 - u) * Math.min(1, u * 8);
        ball(38 + 26 * u * u + 3 * Math.sin(s.t * 2 + i * 2), -110 - 46 * u, 3.5 + 9 * u, 3.5 + 9 * u, '#fff', null);
      }
      ctx.globalAlpha = 1;
      art.draw('house', -65, -130, 145, 136);
      // porta sui cardini: interno caldo quando è aperta
      const open = ramp(s.t, .4, .68) * (1 - ramp(s.t, 2, 2.35)), w = lerp(1, .16, open);
      ctx.save(); ctx.translate(-11, 0); ctx.scale(w, 1); art.draw('door', 0, -41, 22, 42); ctx.restore();
    }

    // regali da prendere
    GIFTS.forEach((g, i) => {
      if (s.gifts[i].got || !seen(g.x, 50)) return;
      const y = g.y + 3 * Math.sin(s.t * 4 + i), pulse = .5 + .5 * Math.sin(s.t * 5 + i);
      shadow(g.x, groundY(g.x), 9, .22);
      ctx.save(); ctx.translate(g.x, y); ctx.rotate(s.t * .7);
      ctx.fillStyle = 'rgba(255,244,190,.34)';
      for (let r = 0; r < 8; r++) { ctx.rotate(TAU / 8); ctx.beginPath(); ctx.moveTo(-2.4, 0); ctx.lineTo(2.4, 0); ctx.lineTo(6.4, 27 + 4 * pulse); ctx.lineTo(-6.4, 27 + 4 * pulse); ctx.fill(); }
      ctx.restore();
      ctx.save(); ctx.translate(g.x, y); ctx.rotate(.14 * Math.sin(s.t * 3 + i)); gift(g, 1.05 + .05 * pulse); ctx.restore();
    });

    // slitta e renne
    const B = body(s);
    if (seen(SLED_X + s.sled.d + 60, 170)) {
      const f = flight(SLED_X + s.sled.d);
      if (f.y > -40) shadow(SLED_X + s.sled.d, 0, 70, .22 * (1 + f.y / 40));
      DEER.forEach((d, i) => { const y = flight(SLED_X + s.sled.d + d).y; if (y > -40) shadow(SLED_X + s.sled.d + d, 0, 20, .22 * (1 + y / 40)); });
      drawSled(s, false);
      drawDeer(s, 1); drawDeer(s, 0);
    }
    // Babbo
    if (s.mode !== 'seat') {
      const door = s.mode === 'door', vis = door ? ramp(s.t, .66, .78) : 1, fy = groundY(s.x);
      if (s.x > HILL.b) shadow(s.x, 0, 13, .16); else shadow(s.x, fy, 15 + (s.y - fy) * .08, .3 * vis);
      if (vis > 0) { ctx.save(); ctx.globalAlpha = vis; if (vis === 1 || !door) { if (s.turn > .4) drawSack(s); } drawSanta(s, B); ctx.restore(); }
    } else if (s.seatT - T_GO < T_OUT) { drawSack(s); drawSanta(s, B); }
    if (seen(SLED_X + s.sled.d, 90)) { drawSled(s, true); reins(s); }
    GIFTS.forEach((g, i) => { const o = s.gifts[i]; if (o.got && o.got < 1) { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.spin); gift(g, lerp(1.05, .62, ramp(o.got, .45, 1)) + .16 * bump(o.got, 0, .3)); ctx.restore(); } });
    particles(s);

    // luci: finestre, regali, naso della renna di testa
    ctx.globalCompositeOperation = 'lighter';
    const dark = ramp(n, .25, .9);
    if (seen(8, 100)) { light(-29, -28, 34, 'rgba(255,190,80,.5)', .25 + dark * .6); light(39, -33, 38, 'rgba(255,190,80,.5)', .25 + dark * .6); if (s.t < 2.4) light(0, -18, 40, 'rgba(255,214,130,.8)', ramp(s.t, .4, .7) * (1 - ramp(s.t, 2, 2.35))); }
    GIFTS.forEach((g, i) => { if (!s.gifts[i].got && seen(g.x, 50)) light(g.x, g.y, 40, 'rgba(255,220,120,.3)', .2 + .3 * dark); });
    if (s.noses && seen(s.noses[1][0], 40)) light(...s.noses[1], 26 + 4 * Math.sin(s.t * 6), 'rgba(255,60,70,.7)', .8);
    if (s.mode === 'seat') { const m = riding(s, 20); light(m[4], m[5] - 24, 150, 'rgba(255,210,110,.17)', ramp(s.seatT, T_GO - .3, T_GO + .8)); }
    ctx.globalCompositeOperation = 'source-over';

    // "Ho ho ho!"
    if (s.mode === 'seat') HO.forEach((h, i) => {
      const u = s.seatT - h; if (u < 0) return;
      const a = 1 - ramp(s.seatT, T_GO - .5, T_GO - .25); if (a <= 0) return;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(SLED_X + 4 + i * 29, -104 - i * 7); ctx.rotate(-.17 + i * .15); ctx.scale(backOut(u / .22), backOut(u / .22));
      ctx.font = 'italic 700 21px "Playfair Display", Georgia, serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; const w = i === 0 ? 'Ho' : i === 1 ? 'ho' : 'ho!'; ctx.strokeText(w, 0, 0); ctx.fillStyle = '#cc3442'; ctx.fillText(w, 0, 0); ctx.restore();
    });

    // primo piano: abeti innevati che scorrono più veloci del mondo
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const F = 1.55, span = 210 * k, fall = Math.max(0, -(s.cam.y + 38)) * k * F, base = H + 14 * k + fall;
    if (base - 120 * k < H) for (let i = 0; i < W / span + 2; i++) {
      const n0 = Math.floor(s.cam.x * k * F / span) + i, X = n0 * span - s.cam.x * k * F, odd = ((n0 % 3) + 3) % 3, hh = (H - gy) / k;
      const snow = mix3(['#d9ebf9', '#dcb6cd', '#8b9fe0'], n), wood = mix3(['#7fb0d3', '#7d5f9e', '#3b4f9c'], n);
      pine(X + 30 * k, base, hh * (.82 + odd * .1) * k, wood); pine(X + (62 + odd * 8) * k, base, hh * .6 * k, wood);
      ctx.fillStyle = snow; ctx.beginPath(); ctx.ellipse(X + 60 * k, base, 100 * k, (20 + odd * 5) * k, 0, 0, TAU); ctx.ellipse(X + 165 * k, base, 90 * k, 17 * k, 0, 0, TAU); ctx.fill();
    }

    farSled(s, B, W, H, gy);

    // neve su tre profondità, quella vicina più grande e veloce
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#fff';
    const u = dpr * clamp(Math.min(W, H) / dpr / 390, 1, 1.6);
    FLAKES.forEach(([a, b, z, o], i) => {
      const d = i < 45 ? .35 : i < 80 ? .75 : 1.5, r = (i < 45 ? 1 : i < 80 ? 1.8 : 4.6) * (.7 + z * .6) * u;
      const X = W + 40 * u, Y = H + 40 * u;
      const x = ((a * X + Math.sin(s.t * .9 + o * 9) * 14 * u - s.cam.x * k * d * .5) % X + X) % X - 20 * u, y = ((b * Y + s.t * (34 + 40 * z) * d * u * 1.6 - s.cam.y * k * d * .5) % Y + Y) % Y - 20 * u;
      ctx.globalAlpha = i < 80 ? .85 : .3; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    });
    ctx.globalAlpha = 1;
    hud(s, W, dpr);
    // apertura a iride dalla porta di casa
    if (s.t < .75) {
      const cx = ox - s.cam.x * k, cy = oy - (s.cam.y + 34 + 26) * k, r = Math.hypot(W, H) * Math.pow(ramp(s.t, 0, .75), 1.6);
      ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cx, cy, r, 0, TAU, true); ctx.fillStyle = '#26397a'; ctx.fill();
    }
  }

  /* i cinque regali in alto: si accendono quando arrivano nel sacco */
  function hud(s, W, dpr) {
    const a = ramp(s.t, 1.3, 1.7) * (s.mode === 'seat' ? 1 - ramp(s.seatT, .7, 1.1) : 1);
    if (a <= 0) return;
    const u = dpr * 1.3, gap = 31 * u, y = s.view.top * dpr + 30 * u - (1 - a) * 50 * u;
    GIFTS.forEach((g, i) => {
      const got = s.gifts[i].got === 1, x = (s.view.h > s.view.w ? W / 2 : 86 * u) + (i - 2) * gap;   // schermo largo: a sinistra, lontano dai salti
      if (got) s.view.pop[i] = s.view.pop[i] || s.t;
      const age = got ? s.t - s.view.pop[i] : 0;
      ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(0, 0, 13.5 * u, 0, TAU); ctx.fillStyle = got ? 'rgba(255,255,255,.95)' : 'rgba(20,34,84,.34)'; ctx.fill(); ctx.strokeStyle = got ? '#ffd95e' : 'rgba(255,255,255,.6)'; ctx.lineWidth = 2 * u; ctx.stroke();
      if (got) { const z = u * .74 * (1 + .55 * Math.max(0, 1 - age / .3)); ctx.translate(0, 1 * u); gift(g, z); }
      else { ctx.globalAlpha = a * .32; gift({ c: '#dfe8fb', r: '#ffffff' }, u * .7); }
      ctx.restore();
    });
  }

  /* ---------- disegni originali (SVG della pagina) → immagini pronte per il canvas ---------- */
  function loadArt(px) {
    if (art && art.px >= px) return art.ready;
    const defs = [...document.querySelectorAll('[id^="cg-"]')].map(e => e.outerHTML).join('');
    const imgs = {}, jobs = [];
    const add = (name, inner, x, y, w, h) => jobs.push(new Promise(ok => {
      const im = new Image(), z = Math.min(px, 1400 / w);
      im.onload = () => {                             // copia su canvas: poi il disegno costa pochissimo
        const c = document.createElement('canvas'); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); imgs[name] = c; ok();
      };
      im.onerror = ok;
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + Math.ceil(w * z) + '" height="' + Math.ceil(h * z) + '" viewBox="' + [x, y, w, h].join(' ') + '"><defs>' + defs + '</defs>' + inner + '</svg>');
    }));
    const el = id => document.getElementById(id), house = el('house').cloneNode(true);
    const door = house.querySelector('#door'); door.remove();
    house.querySelectorAll('.smoke, .bulb').forEach(e => { if (e.classList.contains('smoke')) e.remove(); });
    const wrap = h => '<g stroke="' + INK + '" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">' + h + '</g>';
    add('house', house.outerHTML, -60, 200, 145, 136);
    add('door', wrap(door.innerHTML), -6, 289, 22, 42);
    add('deerBody', el('sp-deer-body').innerHTML, -40, -35, 80, 55);
    add('deerHead', el('sp-deer-head').innerHTML, -5, -65, 60, 55);
    FANS.forEach(([id]) => add('fan-' + id, el('ch-' + id).innerHTML, 0, 0, 64, 64));
    art = { px, draw: (name, x, y, w, h) => { if (imgs[name]) ctx.drawImage(imgs[name], x, y, w, h); } };
    art.ready = Promise.all(jobs);
    return art.ready;
  }

  /* ---------- regia ---------- */
  function makeView(w, h, top) {
    const scale = vw => Math.min(w / vw, h / (vw * 1.12));    // telefono: conta la larghezza; schermo largo: conta l'altezza
    return { w, h, top: top || 0, scale, half: vw => w / 2 / scale(vw), horizon: h > w ? .7 : .76, pop: [] };
  }
  /* giro a vuoto: durata e suoni */
  function plan(view) {
    const s = newState(view);
    while (!s.done && s.t < 40) step(s);
    return { end: s.t, cues: s.cues };
  }

  let canvas = null, state = null, info = null, raf = 0, dpr = 1, sharp = 1;
  function fit() {                                    // misura lo schermo; vale anche se il telefono ruota a metà scena
    const w = window.innerWidth, h = window.innerHeight;
    dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1) * sharp);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    return makeView(w, h, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')) || 0);
  }
  function prepare(el) {
    canvas = el; sharp = 1;
    const view = fit();
    info = plan(view);
    state = newState(view);
    return loadArt(Math.min(7, view.scale(178) * dpr));
  }
  function play(onFade, onEnd) {
    stop();
    const t0 = performance.now(), s = state;
    let faded = false, last = t0, times = [], before = 0;
    // telefono lento: si abbassa la risoluzione a gradini; se non serve a niente si torna indietro e basta
    const adapt = now => {
      if (!times) return;
      times.push(now - last); last = now;
      if (times.length < 24) return;
      const med = times.sort((a, b) => a - b)[12];
      times = [];
      if (before && med > before * .87) { sharp /= .75; times = null; }
      else if (med > 21 && dpr > 1) { before = med; sharp *= .75; }
      else { before = 0; return; }
      s.view = Object.assign(fit(), { pop: s.view.pop });
    };
    const frame = now => {
      adapt(now);
      const t = (now - t0) / 1000;
      if (s.view.w !== window.innerWidth || s.view.h !== window.innerHeight) s.view = Object.assign(fit(), { pop: s.view.pop });
      while (s.t < t && !s.done) step(s);
      if (!faded && s.done) { faded = true; onFade(); }
      draw(s, canvas.getContext('2d'), canvas.width, canvas.height, dpr);
      if (faded && t > info.end + .8) { raf = 0; onEnd(); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  /* solo per le prove: disegna l'istante t su un canvas qualsiasi */
  async function still(c, t, w, h) {
    c.width = w * 2; c.height = h * 2;
    const view = makeView(w, h), s = newState(view);
    await loadArt(7);
    const g = c.getContext('2d');
    while (s.t < t && !s.done) { step(s); if (s.gifts.some((o, i) => o.got === 1 && !view.pop[i])) s.gifts.forEach((o, i) => { if (o.got === 1 && !view.pop[i]) view.pop[i] = s.t; }); }
    draw(s, g, c.width, c.height, 2); draw(s, g, c.width, c.height, 2);
    return s;
  }

  return { prepare, play, stop, still, plan: (w, h) => plan(makeView(w, h)), get info() { return info; } };
})();
