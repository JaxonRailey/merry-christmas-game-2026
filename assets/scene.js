/* ==========================================================
   Scena finale: un piccolo percorso a scorrimento, disegnato su canvas.
   Babbo esce di casa e corre alla slitta raccogliendo cinque regali: neve alta,
   un ruscello, la lastra di ghiaccio e una collina. Lungo la strada ci sono tutti
   gli abitanti. Sale sulla slitta, ride e vola via verso destra; poi la slitta
   rientra, lontana, e rimpicciolisce fino a sparire davanti alla luna.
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
  const RUN = 112, G = 420;                          // passo di corsa e gravità (Babbo è alto 73, circa 1,7 m)
  /* gli ostacoli, nell'ordine: neve alta, ruscello, lastra di ghiaccio, collina */
  const DEEP = { a: 286, b: 400 }, CREEK = { a: 484, b: 498 }, ICE = { a: 572, b: 690 }, HILL = { a: 712, b: 872, h: 24 };
  const LEAP = { aim: 390, from: 466, len: 44 };    // il balzo sul ruscello: un passo lungo e basso; da aim Babbo aggiusta il passo
  const SLED_X = 1050, SLED_K = 1.16, SEAT = [32, -21], STOP = SLED_X + 10;
  const DEER = [116, 178], DEER_K = .7;             // distanza delle renne dalla slitta
  const FLY_X = 1370, SLOPE = .42;                  // dove la slitta stacca da terra e quanto sale

  function groundY(x) {
    return x > HILL.a && x < HILL.b ? -HILL.h * (1 - Math.cos(TAU * (x - HILL.a) / (HILL.b - HILL.a))) / 2 : 0;
  }
  const slopeAt = x => Math.atan2(groundY(x + 2) - groundY(x - 2), 4);

  /* i cinque regali, ognuno preso in un modo diverso. dx: distanza del braccio al momento della presa;
     lean e crouch: quanto Babbo si china (in avanti) e piega le gambe per arrivarci */
  const GIFTS = [
    { x: 222, y: -23, dx: 22, lean: .46, crouch: 5, c: '#f0545d', r: '#fff3c4', on: 'hands' },     // lo porge l'elfo
    { x: 362, y: -37, dx: 20, lean: .12, crouch: 0, c: '#7cb843', r: '#ffffff', on: 'arm' },       // sul rametto del pupazzo
    { x: 634, y: -9, dx: 22, lean: .95, crouch: 11, c: '#5c98cf', r: '#ffd98a', on: 'ice' },       // raccolto al volo sul ghiaccio
    { x: 796, y: groundY(796) - 37, dx: 19, lean: 0, crouch: 0, c: '#a678d0', r: '#ffe9a8', on: 'owl' }, // lo lascia cadere il gufo
    { x: 938, y: -23, dx: 22, lean: .46, crouch: 5, c: '#f6b82f', r: '#e2434f', on: 'hands' }      // lo porge la renna
  ];
  const CARRY = .26, TOSS = .32;                    // il regalo resta in mano, poi un piccolo lancio nel sacco
  const DROP = 24;                                  // altezza della caduta dal gufo

  /* tutti e nove gli abitanti, in posizioni diverse. front: davanti alla strada, sotto la linea dei piedi.
     Quelli dietro stanno un po' sotto terra: la neve copre il taglio dei mezzi busti */
  /* s: larghezza del disegno; h: altezza della figura intera, in unità del disegno (la testa ne occupa 64);
     arm: colore delle maniche; hold: regalo che porge con le mani */
  const FANS = [
    { id: 'teddy', x: 124, y: 3, s: 34, h: 87, arm: '#b67a48', paw: '#f1cfa3' },
    { id: 'elf', x: 244, y: 3, s: 40, h: 87, arm: '#45ad68', paw: '#fcd2ae', hold: 0 },
    { id: 'snowman', x: 381, y: -14.4, s: 46, h: 72, mound: true },
    { id: 'ginger', x: 300, y: 40, s: 36, h: 62, front: true },               // corre insieme a Babbo
    { id: 'fox', x: 532, y: 44, s: 38, h: 85, front: true, arm: '#d3deee', paw: '#ffffff' },   // sbuca da un cumulo
    { id: 'polar', x: 674, y: 3, s: 46, h: 87, arm: '#fbf6ec', paw: '#ebdfca' },   // pesca dietro il laghetto
    { id: 'tree', x: 884, y: 6, s: 62, h: 63 },
    { id: 'owl', x: 808, y: -76, s: 38, h: 62, perch: true },                 // sul palo, in cima alla collina
    { id: 'reindeer', x: 960, y: 3, s: 42, h: 87, arm: '#c4834d', paw: '#3a466e', hold: 4 }
  ];

  /* percorso della slitta: neve, poi una salita che diventa dritta */
  const FLAT = 260, K = SLOPE / FLAT / 2;
  function flight(x) {
    const d = x - FLY_X;
    if (d <= 0) return { y: 0, a: 0 };
    return d < FLAT ? { y: -K * d * d, a: -Math.atan(2 * K * d) } : { y: -K * FLAT * FLAT - SLOPE * (d - FLAT), a: -Math.atan(SLOPE) };
  }

  /* ---------- scala e figura di Babbo (coordinate locali: bacino all'origine) ---------- */
  const SC = .72, HIP = 27, THIGH = 14, SHIN = 14, ARM1 = 12.5, ARM2 = 12;
  const RUNL = 66, DUTY = .32, WINDOW = 62;         // ciclo di corsa, quota di appoggio, distanza da cui Babbo si protende
  const HX = [-3.5, 4];                             // attacco delle gambe: vicina, lontana
  const HO = [.62, .96, 1.3], T_GO = 2.25, T_OUT = 3.7;   // secondi dopo che si è seduto; poi dopo la partenza
  const T_BACK = 3.9, T_MOON = 8.1, T_END = 8.7;     // rientro da lontano, arrivo alla luna, fine

  /* ---------- stato ---------- */
  function newState(view) {
    return {
      view, t: 0, rnd: rng(2026), cues: [], done: false,
      mode: 'door', x: 0, y: 0, vx: 0, ph: 0, lean: 0, lean0: 0, turn: 0, q: 0, qv: 0, hip: HIP, hipY: -HIP * SC, dip: 0, dipV: 0,
      feet: HX.map(o => ({ x: o * SC, y: 0, a: 0, down: true, fx: 0, fy: 0, ox: 0, oy: 0 })),
      seatT: 0, boardT: 0, beard: 0, bdv: 0, joy: 0, slide: null, leap: null, next: 0, grab: null, pose: null,
      tip: null, tipV: [0, 0], sack: null, sackV: [0, 0], sackQ: 0, sackQV: 0, full: 0,
      gifts: GIFTS.map(g => ({ age: -1, done: false, fall: -1, x: g.x, y: g.on === 'owl' ? g.y - DROP : g.y, spin: 0 })),
      fans: FANS.map(() => 0), runner: FANS[3].x,
      sled: { d: 0, v: 0, dip: 0, dipV: 0, tilt: 0, tiltV: 0, ph: 0 },
      cam: { x: 22, y: -30, w: 178, vx: 0, vy: 0, shake: 0 }, parts: [], prints: []
    };
  }
  const cue = (s, name, n) => s.cues.push([s.t, name, n]);
  function part(s, o) { s.parts.push(Object.assign({ age: 0, life: .6, vx: 0, vy: 0, g: 0, drag: 0, r: 3, kind: 'puff' }, o)); }
  function puffs(s, x, y, n, power) {
    for (let i = 0; i < n; i++) {
      const a = Math.PI + s.rnd() * Math.PI, v = power * (.4 + s.rnd() * .8);
      part(s, { x: x + (s.rnd() - .5) * 10, y: y - 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .55, g: 60, drag: 3, r: 1.6 + s.rnd() * 2.6, life: .3 + s.rnd() * .3 });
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
    if (s.mode === 'seat') hip = mul(sledBody(s), mul(move(SEAT[0], SEAT[1] + 4 * bump(s.seatT, 0, .2)), size(SC, SC)));
    else if (s.mode === 'door') {
      const k = lerp(.6, 1, ramp(s.t, .75, 1.3));
      hip = mul(move(s.x, s.y - s.hip * SC * k), size(SC * k, SC * k));
    } else hip = mul(move(s.x, s.hipY), size(SC, SC));
    const ho = s.mode === 'seat' ? HO.reduce((m, h) => Math.max(m, bump(s.seatT, h, h + .28)), 0) : 0;
    const q = s.q + .06 * ho;
    const torso = mul(hip, mul(turn(s.lean), size(1 - .6 * q, 1 + q)));
    const nod = -.65 * s.lean + (s.look || 0) - .14 * ho;
    const head = mul(torso, mul(move(0, -34), mul(turn(nod), move(-32, -48))));
    return { hip, torso, head, ho };
  }

  /* ---------- braccia: dove vanno le mani ---------- */
  const runness = v => c01((v - 32) / 45);           // 0 cammina, 1 corre
  function pose(s) {
    const B = body(s), T = s.turn, toHip = (m, x, y) => inv(B.hip, ...at(m, x, y));
    const roll = s.mode === 'run' ? 1.6 * Math.cos(TAU * s.ph) * runness(s.vx) : 0;   // le spalle ruotano contro il bacino
    const near = toHip(B.torso, lerp(-15, -6, T) - roll, -28), far = toHip(B.torso, lerp(15, 8, T) + roll, -28);
    // pendolo a due segmenti: a = braccio dalla verticale (positivo in avanti), bend = gomito piegato
    const fk = (sh, a, bend) => [sh[0] + ARM1 * Math.sin(a) + ARM2 * Math.sin(a + bend), sh[1] + ARM1 * Math.cos(a) + ARM2 * Math.cos(a + bend)];
    const r = runness(s.vx), sw = -Math.cos(TAU * s.ph);   // braccio opposto alla gamba dello stesso lato
    let a = sw * (sw > 0 ? lerp(.25, .5, r) : lerp(.35, .8, r)) + .05, bend = lerp(.3, .9, r) + .15 * sw;
    let fa = null, fb = .5;                                // braccio lontano: di norma regge il laccio del sacco
    let elbow = -1;                                        // lato del gomito vicino (vedi joint)
    if (s.slide) {                                         // braccia larghe a cercare l'equilibrio, in controtempo
      const k = sm(s.slide.t / .22) * Math.exp(-s.slide.t * .55), w = Math.sin(s.slide.t * 9);
      a = lerp(a, 1.55 + .7 * w, k); bend = lerp(bend, .35, k);
      fa = 1.6 - .7 * w; fb = lerp(.5, .3, k);
    }
    if (s.mode === 'leap') {
      const L = s.leap, u = L.t / L.T;
      a = lerp(L.a, L.lead === 0 ? -.75 : .55, sm(u * 2.2)); bend = lerp(L.bend, L.lead === 0 ? .75 : 1.05, sm(u * 2.2));
    }
    if (s.mode === 'board') { const u = ramp(s.boardT, 0, .35); a = lerp(a, .95, u); bend = lerp(bend, .5, u); }
    let nh = fk(near, a, bend);
    let fh = [far[0] + 5, far[1] + 9];
    if (fa !== null) { const k = sm(s.slide.t / .22) * Math.exp(-s.slide.t * .8), g = fk(far, fa, fb); fh = [lerp(fh[0], g[0], k), lerp(fh[1], g[1], k)]; }
    if (s.mode === 'door') {
      nh = [lerp(near[0] - 4, nh[0], T), lerp(near[1] + 20, nh[1], T)];
      fh = [lerp(far[0] + 4, fh[0], T), lerp(far[1] + 20, fh[1], T)];
    }
    if (s.mode === 'seat') {
      const go = s.seatT - T_GO, wave = Math.max(ramp(s.seatT, .35, .55) * (1 - ramp(go, -.75, -.55)), ramp(go, .9, 1.15));
      // angolo e distanza dalla spalla: così il braccio resta disteso e non si annoda passando da redini a saluto
      const flick = bump(s.seatT, T_GO - .55, T_GO - .15), reins = .2 - .35 * flick, hello = 3.93 + .3 * Math.sin(s.seatT * 13);
      const d = lerp(reins, hello, wave), len = 23;
      const sit = ramp(s.seatT, 0, .3);
      elbow = lerp(-1, 1, ramp(d, 1.2, 2.8));              // a braccio alzato il gomito va in basso, verso l'esterno
      nh = [lerp(nh[0], near[0] + len * Math.cos(d), sit), lerp(nh[1], near[1] + len * Math.sin(d), sit)];
      fh = [lerp(fh[0], far[0] + 12 - 5 * bump(s.seatT, T_GO - .5, T_GO - .1), sit), lerp(fh[1], far[1] + 11 - 13 * bump(s.seatT, T_GO - .55, T_GO - .15), sit)];
    }
    // la presa: la mano va incontro al regalo, lo porta alla spalla e torna al passo
    const gr = s.grab;
    if (gr) {
      if (gr.age < 0) {
        const o = s.gifts[gr.i], g = inv(B.hip, o.x - 5, o.y - 2);
        nh = [lerp(nh[0], g[0], gr.w), lerp(nh[1], g[1], gr.w)];
      } else {
        const up = toHip(B.torso, -16, -46);
        if (gr.age < CARRY) {
          const u = sm(gr.age / CARRY), v = 1 - u, c = toHip(B.torso, 20, -44);
          nh = [v * v * gr.from[0] + 2 * u * v * c[0] + u * u * up[0], v * v * gr.from[1] + 2 * u * v * c[1] + u * u * up[1]];
        } else {
          const u = ramp(gr.age, CARRY + .04, CARRY + .34);
          nh = [lerp(up[0], nh[0], u), lerp(up[1], nh[1], u)];
        }
      }
    }
    const reach = (sh, to) => { const d = Math.hypot(to[0] - sh[0], to[1] - sh[1]), m = (ARM1 + ARM2) * .995; return d > m ? [sh[0] + (to[0] - sh[0]) * m / d, sh[1] + (to[1] - sh[1]) * m / d] : to; };
    nh = reach(near, nh); fh = reach(far, fh);
    return { near, far, nh, fh, elbow, a, bend, handN: at(B.hip, ...nh), handF: at(B.hip, ...fh) };
  }

  /* ---------- gambe: i piedi si piantano nel mondo, così non scivolano mai ---------- */
  function cycle(s) {                                  // lunghezza del ciclo di due passi e quota di appoggio
    const r = runness(s.vx);
    return { r, L: lerp(34, RUNL, r), duty: lerp(.62, DUTY, r) };
  }
  const smoother = u => u * u * u * (u * (u * 6 - 15) + 10);
  function gait(s, dt) {
    const c = cycle(s), deep = bump(s.x, DEEP.a - 8, DEEP.b + 8) > 0 ? ramp(s.x, DEEP.a - 8, DEEP.a + 12) * (1 - ramp(s.x, DEEP.b - 12, DEEP.b + 8)) : 0;
    s.ph = (s.ph + s.vx * dt / c.L) % 1;
    s.feet.forEach((f, i) => {
      const p = (s.ph + i * .5) % 1, off = HX[i] * SC, decay = Math.exp(-16 * dt);
      f.ox *= decay; f.oy *= decay;
      if (p < c.duty) {                                // appoggio: il piede resta dov'è atterrato
        if (!f.down) {
          f.down = true; f.x = s.x + off + c.duty * c.L / 2 - p * c.L; f.y = groundY(f.x); f.ox = f.oy = 0;
          cue(s, 'step'); puffs(s, f.x - 3, f.y, deep > .5 ? 6 : 2, deep > .5 ? 55 : 28);
          s.prints.push([f.x, f.y]);
        }
        const k = p / c.duty;
        f.a = slopeAt(f.x) - .22 * (1 - ramp(k, 0, .2)) + .66 * ramp(k, .55, 1) * c.r;     // spinta sulla punta
      } else {                                         // volo: tallone indietro, ginocchio avanti, piede teso verso l'appoggio
        if (f.down) { f.down = false; f.fx = f.x; f.fy = f.y; }
        const u = (p - c.duty) / (1 - c.duty), tx = s.x + off + (1 - p) * c.L + c.duty * c.L / 2;
        const lift = lerp(lerp(4, 13, c.r), 16, deep);
        f.x = lerp(f.fx, tx, smoother(u));
        f.y = lerp(f.fy, groundY(tx), u) - lift * Math.sin(Math.PI * Math.pow(u, lerp(.8, .65, c.r)));
        f.a = lerp(.66 * c.r, -.22, sm(u * 1.15)) + .6 * c.r * bump(u, 0, .6);
      }
    });
    // il bacino: nel cammino è più alto a metà appoggio, nella corsa è più basso
    return lerp(.9, -2.8, c.r) * Math.cos(2 * TAU * (s.ph - c.duty / 2));
  }
  /* mette il bacino all'altezza voluta, ma mai così alto che un piede a terra resti sospeso */
  function setHip(s, h) {
    let y = s.y - h * SC;
    s.feet.forEach((f, i) => {
      if (!f.down) return;
      const dx = (f.x - s.x - HX[i] * SC) / SC, max = (THIGH + SHIN) * .995;
      y = Math.max(y, f.y - (Math.sqrt(Math.max(0, max * max - dx * dx)) + 5) * SC);
    });
    s.hipY = Math.max(y, s.hipY - 70 * DT);
  }
  /* cambio di andatura: il piede scivola dal vecchio posto al nuovo, senza scatti */
  function place(f, x, y, a, down) {
    f.ox = f.x + f.ox - x; f.oy = f.y + f.oy - y; f.x = x; f.y = y; f.a = a; f.down = down;
  }

  /* ---------- simulazione: un passo ---------- */
  function step(s) {
    s.t += DT;
    const dt = DT, x0 = s.x;
    s.joy = Math.max(0, s.joy - dt);
    const w3 = TAU * 2.8;
    s.dipV += (-w3 * w3 * s.dip - 2 * .55 * w3 * s.dipV) * dt; s.dip += s.dipV * dt;

    const want = nextGift(s);
    if (s.mode === 'door') stepDoor(s);
    else if (s.mode === 'run') stepRun(s, dt, want);
    else if (s.mode === 'leap') stepLeap(s, dt);
    else if (s.mode === 'board') stepBoard(s, dt);
    else stepSeat(s, dt);

    // busto elastico
    const w = TAU * 4.2;
    s.qv += (-w * w * s.q - 2 * .34 * w * s.qv) * dt; s.q = clamp(s.q + s.qv * dt, -.24, .2);

    if (s.mode === 'run' || s.mode === 'leap') {         // la pancia risente dei colpi del passo
      const v = (s.hipY - (s.lastHip === undefined ? s.hipY : s.lastHip)) / dt;
      const kick = clamp(v - (s.hv || 0), -40, 40); s.qv += kick * .016; s.bdv -= kick * .011; s.hv = v;
    }
    s.lastHip = s.hipY;
    const wb = TAU * 2.6;
    s.bdv += (-wb * wb * s.beard - 2 * .2 * wb * s.bdv) * dt; s.beard = clamp(s.beard + s.bdv * dt, -.22, .22);
    s.pose = pose(s);
    collect(s, dt);

    // punta del cappello e sacco: molle nel mondo, quindi restano indietro quando corre
    const B = body(s);
    const tipTo = at(B.head, lerp(49.6, 11, s.turn), lerp(9.8, 15, s.turn));
    follow(s, 'tip', tipTo, 4.4, .34, 11, dt);
    const sat = s.mode === 'seat' ? 1 : s.mode === 'board' ? ramp(s.boardT, .5, 1.3) : 0;
    const back = at(B.torso, lerp(-15, -23, s.turn), -22 - s.full * .8), stow = at(sledBody(s), -29, -33);
    follow(s, 'sack', [lerp(back[0], stow[0], sat), lerp(back[1], stow[1], sat) - 14 * Math.sin(Math.PI * sat)], sat > .9 ? 12 : 3.8, sat > .9 ? .5 : .34, 12, dt);
    const ws = TAU * 5;
    s.sackQV += (-ws * ws * s.sackQ - 2 * .24 * ws * s.sackQV) * dt; s.sackQ += s.sackQV * dt;

    // il pan di zenzero corre finché non arriva al ruscello
    if (s.x > 262 && s.runner < 462) s.runner = Math.min(462, s.runner + RUN * .72 * ramp(s.x, 262, 300) * dt);

    // tifosi
    FANS.forEach((f, i) => { const near = Math.abs((i === 3 ? s.runner : f.x) - s.x) < 100; s.fans[i] = ease(s.fans[i], near ? 1 : 0, 7); });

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

  /* il regalo verso cui si sta andando: quanto Babbo è già proteso (0…1) */
  function nextGift(s) {
    if (s.grab && s.grab.age >= 0) {
      const g = GIFTS[s.grab.i];
      return { g, w: 1 - ramp(s.grab.age, 0, .42) };
    }
    const i = s.next, g = GIFTS[i];
    if (!g) return null;
    const d = g.x - g.dx - s.x;
    if (d > WINDOW) return null;
    const w = ramp(WINDOW - d, 0, WINDOW - 4);
    s.grab = { i, w, age: -1 };
    return { g, w };
  }

  function stepDoor(s) {
    const t = s.t;
    if (!s.doorCue && t > .42) { s.doorCue = 1; cue(s, 'door'); }
    s.y = lerp(-3, 0, ramp(t, .75, 1.3));
    s.ph = t > .75 && t < 1.3 ? (t - .75) / .55 * 1.5 : 0;
    s.turn = ramp(t, 1.42, 1.62);
    // si gira, si sbilancia in avanti e parte al passo
    s.hip = HIP - 3 * bump(t, 1.45, 1.85) - .8 * Math.abs(Math.sin(s.ph * TAU));
    s.lean = s.lean0 = .1 * ramp(t, 1.62, 1.85);
    if (t > 1.85) {
      s.mode = 'run'; s.vx = 12; s.ph = .62;             // il piede vicino si stacca per primo
      s.feet.forEach((f, i) => Object.assign(f, { x: HX[i] * SC, y: 0, a: 0, down: true, ox: 0, oy: 0 }));
      setHip(s, HIP);
    }
  }

  function stepRun(s, dt, want) {
    const ice = s.x >= ICE.a && s.x < ICE.b, gw = want ? want.w : 0;
    if (ice && !s.slide && !s.slid) {                    // entra lanciato: i piedi partono, il corpo resta indietro
      s.slide = { t: 0, from: s.feet.map(f => [f.x + f.ox - s.x, f.y + f.oy, f.a]) }; s.slid = 1; cue(s, 'slide');
    }
    const slope = slopeAt(s.x);
    if (s.slide && ice) s.vx = Math.max(60, s.vx - 36 * dt);       // sul ghiaccio frena solo l'attrito
    else {
      let to = RUN + slope * 62;                         // in salita rallenta, in discesa allunga
      if (s.x > DEEP.a && s.x < DEEP.b) to = 64;
      if (want) to *= 1 - .45 * gw * c01(want.g.crouch / 5);
      to = Math.min(to, Math.sqrt(2 * 110 * Math.max(0, STOP - s.x)) + .4);
      s.vx += clamp(to - s.vx, -240 * dt, 130 * dt);
    }
    s.x += s.vx * dt;
    s.y = groundY(s.x);
    const deep = ramp(s.x, DEEP.a - 6, DEEP.a + 16) * (1 - ramp(s.x, DEEP.b - 16, DEEP.b + 6));
    const r = runness(s.vx);
    let lean = .04 + .18 * r - slope * .5 + .09 * deep + .1 * (1 - ramp(s.t, 1.9, 2.7));
    let h = HIP, bob = 0;
    let again = null;                                    // fine della lastra: ritrova il passo dal piede davanti
    if (s.slide && !ice) {
      s.ph = (.5 + cycle(s).duty * .12) % 1;
      s.feet[1].down = true;
      const f = s.feet[0]; again = [f.x + f.ox, f.y + f.oy]; f.fx = f.x; f.fy = f.y; f.down = false;
      s.slide = null; s.dipV += 46;                      // si riassesta sulle gambe
    }
    if (s.slide) {
      const q = s.slide; q.t += dt;
      const k = sm(q.t / .22), wob = Math.exp(-q.t * 1.1) * Math.sin(q.t * 11);
      [[-11 - 1.5 * wob, -.02], [13 + 2 * wob, -.14 * Math.exp(-q.t * 2)]].forEach(([rel, a], i) => {
        const f = s.feet[i], from = q.from[i];
        f.x = s.x + lerp(from[0], rel, k); f.y = lerp(from[1], 0, k); f.a = lerp(from[2], a, k); f.down = k > .99; f.ox = f.oy = 0;
      });
      lean = -.24 * Math.exp(-q.t * 1.6) + .12 * wob + .1 * ramp(q.t, .5, 1.3);
      h = HIP - 4.5 * k;
      if (s.rnd() < dt * 34) part(s, { kind: 'star', x: s.feet[1].x - 4, y: -1, vx: -20 - 40 * s.rnd(), vy: -14 - 34 * s.rnd(), g: 160, r: 1 + 1.4 * s.rnd(), life: .3, c: '#e8f7ff' });
    } else {
      // come chi corre verso un fosso: allunga o accorcia un poco, per staccare con un piede ben piantato
      if (!s.leapt && s.x > LEAP.aim && s.x < LEAP.from - 4) {
        const c = cycle(s), at = s.ph + (LEAP.from - s.x) / c.L, miss = (((c.duty * .6 - at) % .5) + .75) % .5 - .25;
        s.ph = (s.ph + miss * s.vx * dt / (LEAP.from - s.x) + 1) % 1;
      }
      bob = gait(s, dt);
      if (again) { const f = s.feet[0]; f.ox = again[0] - f.x; f.oy = again[1] - f.y; }
    }
    const next = GIFTS[s.next], ready = next ? bump(next.x - next.dx - s.x, WINDOW - 8, WINDOW + 30) : 0;   // prima di chinarsi si raddrizza
    lean -= .13 * ready;
    s.lean0 = ease(s.lean0, lean, s.slide ? 18 : 9);
    s.lean = want ? lerp(s.lean0, want.g.lean, gw) : s.lean0;
    const crouch = want ? want.g.crouch * gw : 0;
    setHip(s, h - crouch - s.dip + bob - 1.6 * deep - 13 * Math.abs(slope));

    // il balzo sul ruscello parte dal piede che è a terra
    if (!s.leapt && s.x >= LEAP.from) {
      const c = cycle(s), p = [0, .5].map(o => (s.ph + o) % 1), i = p[0] < p[1] ? 0 : 1;
      const P = s.pose, lead = 1 - i;
      s.leapt = 1; s.mode = 'leap'; s.takeoff = s.feet[i].x;
      s.leap = { t: 0, T: LEAP.len / s.vx, x0: s.x, y0: s.hipY, lead, a: P.a, bend: P.bend, lean: s.lean, v: s.vx,
        from: s.feet.map(f => [f.x + f.ox - s.x, f.y + f.oy - s.hipY, f.a]) };
      puffs(s, s.feet[i].x, 0, 4, 55); cue(s, 'leap');
    }
    if (s.x >= STOP - .06 && s.next >= GIFTS.length) {
      s.mode = 'board'; s.boardT = 0; s.vx = 0;
      s.board = { x0: s.x, h: s.y - s.hipY, lean: s.lean, from: s.feet.map(f => [f.x + f.ox, f.y + f.oy]) };
    }
  }

  /* un balzo vero: traiettoria a parabola; la gamba davanti cerca l'appoggio, quella dietro spinge e recupera */
  function stepLeap(s, dt) {
    const L = s.leap, apex = G * L.T * L.T / 8;
    L.t = Math.min(L.T, L.t + dt);
    const u = L.t / L.T;
    s.vx = L.v; s.x = L.x0 + L.v * L.t; s.y = 0;
    const h = HIP * SC;
    s.hipY = lerp(L.y0, -h, u) - 4 * apex * u * (1 - u);
    s.lean = s.lean0 = lerp(L.lean, .2, sm(u * 2)) - .08 * ramp(u, .7, 1);
    const duty = DUTY, reach = duty * RUNL / 2;
    const rear = [[0, ...L.from[1 - L.lead]], [.3, -14, h - 4, .8], [.68, -10, h - 7, .6], [1, -5, h - 6, .2]];
    const lead = [[0, ...L.from[L.lead]], [.35, 9, h - 8, 0], [.72, 14, h - 4, -.3], [1, reach + HX[L.lead] * SC, h, -.22]];
    s.feet.forEach((f, i) => {
      const k = i === L.lead ? lead : rear;
      let n = 1; while (n < 3 && u > k[n][0]) n++;
      const a = k[n - 1], b = k[n], v = sm((u - a[0]) / (b[0] - a[0]));
      f.x = s.x + lerp(a[1], b[1], v); f.y = s.hipY + lerp(a[2], b[2], v); f.a = lerp(a[3], b[3], v); f.down = false; f.ox = f.oy = 0;
    });
    if (u < 1) return;
    // atterra sulla gamba davanti: le ginocchia assorbono
    s.mode = 'run'; s.leap = null; s.dipV += 84; s.qv -= 2;
    s.ph = L.lead === 0 ? 0 : .5;
    const f = s.feet[L.lead], r = s.feet[1 - L.lead];
    place(f, s.x + HX[L.lead] * SC + reach, 0, -.22, true);
    r.down = false; r.fx = s.x - 20; r.fy = -4;
    const p = .5, v = (p - duty) / (1 - duty), tx = s.x + HX[1 - L.lead] * SC + (1 - p) * RUNL + reach;
    place(r, lerp(r.fx, tx, smoother(v)), lerp(r.fy, 0, v) - 13 * Math.sin(Math.PI * Math.pow(v, .65)), .5, false);
    s.landing = f.x; puffs(s, f.x, 0, 8, 70); cue(s, 'land'); s.prints.push([f.x, 0]);
  }

  /* sale sulla slitta da dietro: un piede su, spinta della gamba, l'altro segue, e si siede */
  function stepBoard(s, dt) {
    const P = s.board;
    s.boardT += dt;
    const t = s.boardT, end = SLED_X + SEAT[0];
    s.x = lerp(P.x0, end, .3 * ramp(t, .15, .5) + .7 * ramp(t, .45, 1.15));
    const hipTo = -SEAT[1] / SC;                        // altezza del bacino da seduto
    let h = lerp(P.h / SC, HIP - 4, ramp(t, 0, .35));
    h = lerp(h, hipTo + 13, ramp(t, .45, 1));          // si tira su sopra il sedile
    h = lerp(h, hipTo, ramp(t, 1.05, 1.42));            // e si lascia sedere
    s.y = 0; s.hipY = -h * SC;
    s.lean = s.lean0 = lerp(P.lean, .28, ramp(t, 0, .45)) * (1 - ramp(t, .8, 1.25));
    s.ph = 0;
    const seatFoot = i => [end + (i ? 21 : 17) * SC, SEAT[1] + (i ? 12 : 13) * SC];
    s.feet.forEach((f, i) => {
      const a = i ? .6 : .05, b = i ? 1.2 : .55, u = ramp(t, a, b), from = P.from[i], to = seatFoot(i);
      f.x = lerp(from[0], to[0], u); f.y = lerp(from[1], to[1], u) - 12 * Math.sin(Math.PI * u); f.a = -.1 * u; f.down = false; f.ox = f.oy = 0;
    });
    if (t < 1.45) return;
    s.mode = 'seat'; s.seatT = 0; s.qv -= 1.4; s.sled.dipV += 46; s.sled.tiltV += .35;
    cue(s, 'sit'); puffs(s, SLED_X - 40, 0, 4, 60); puffs(s, SLED_X + 50, 0, 4, 60);
  }

  function stepSeat(s, dt) {
    const L = s.sled, p = s.seatT;
    s.seatT += dt;
    const t = s.seatT, go = t - T_GO;
    if (p < HO[0] - .02 && t >= HO[0] - .02) cue(s, 'hoho');
    if (p < T_GO - .5 && t >= T_GO - .5) cue(s, 'reins');
    if (p < T_GO && t >= T_GO) { cue(s, 'launch'); puffs(s, SLED_X - 60, 0, 12, 110); s.cam.shake = 1.2; }
    const wd = TAU * 3.6, wt = TAU * 2.6;
    L.dipV += (-wd * wd * L.dip - 2 * .3 * wd * L.dipV) * dt; L.dip = clamp(L.dip + L.dipV * dt, -4, 5);
    L.tiltV += (-wt * wt * L.tilt - 2 * .24 * wt * L.tiltV) * dt; L.tilt += L.tiltV * dt;
    // un attimo indietro, poi lo strappo
    if (go > 0) L.v = 350 * ramp(go, -.15, 1.35);
    L.d += L.v * dt;
    L.ph += Math.max(L.v, 0) * dt / 105;
    s.x = SLED_X + SEAT[0] + L.d;
    s.y = flight(s.x).y;
    s.turn = t < .5 ? 1 : t < T_GO - .55 ? ease(s.turn, .12, 9) : go < 1 ? ease(s.turn, 1, 12) : ease(s.turn, .35, 8);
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
    let look = 0;
    const gr = s.grab;
    if (s.gifts[2].age < 0) s.gifts[2].x = lerp(FANS[5].x - 14, GIFTS[2].x, ramp(s.x, 520, 596));
    // il gufo lascia il regalo quando manca il tempo di una caduta
    const j = 3, o3 = s.gifts[j], g3 = GIFTS[j], tf = Math.sqrt(2 * DROP / G);
    if (o3.age < 0) {
      if (o3.fall < 0 && s.next === j && (g3.x - g3.dx - s.x) / Math.max(30, s.vx) <= tf) o3.fall = 0;
      if (o3.fall >= 0) { o3.fall += dt; o3.y = Math.min(g3.y, g3.y - DROP + .5 * G * o3.fall * o3.fall); }
    }
    if (gr) {
      const o = s.gifts[gr.i], g = GIFTS[gr.i];
      if (gr.age < 0) {
        const d = g.x - g.dx - s.x;
        gr.w = ramp(WINDOW - d, 0, WINDOW - 4);
        look = gr.w * (g.y - s.hipY < -18 ? -.14 : .18);
        if (d <= 0) {                                    // presa: il regalo è in mano
          gr.age = 0; gr.from = s.pose.nh.slice(); gr.off = [o.x - s.pose.handN[0], o.y - s.pose.handN[1]];
          o.age = 0; s.next = gr.i + 1; s.joy = .7;
          cue(s, 'collect', gr.i);
        }
      } else {
        gr.age += dt; o.age = gr.age;
        if (gr.age < CARRY) {
          const k = 1 - ramp(gr.age, 0, .1);
          o.x = s.pose.handN[0] + 2 + (gr.off[0] - 2) * k; o.y = s.pose.handN[1] - 2 + (gr.off[1] + 2) * k;
          gr.rel = [o.x - s.x, o.y - s.y];
        } else {                                         // lancio nel sacco: parabola
          const u = c01((gr.age - CARRY) / TOSS), bx = s.sack[0] - s.x, by = s.sack[1] - 10 - s.y;
          o.x = s.x + lerp(gr.rel[0], bx, u); o.y = s.y + lerp(gr.rel[1], by, u) - 4 * 11 * u * (1 - u);
          o.spin = -1.5 * u;
        }
        if (gr.age >= CARRY + TOSS && !o.done) { o.done = true; s.full++; s.sackQV += 5; s.qv -= .7;
          for (let i = 0; i < 5; i++) part(s, { kind: 'star', x: o.x + (s.rnd() - .5) * 14, y: o.y - s.rnd() * 6, vx: (s.rnd() - .5) * 26, vy: -14 - s.rnd() * 26, g: 30, r: .8 + 1.4 * s.rnd(), life: .5 + .3 * s.rnd(), c: '#fff3c4' });
        }
        if (gr.age >= CARRY + .36) s.grab = null;
      }
    }
    s.look = ease(s.look || 0, look, 10);
  }

  function camera(s) {
    const c = s.cam;
    if (s.mode === 'seat' && s.seatT - T_GO > T_OUT) {      // la slitta è uscita: l'inquadratura rallenta e si ferma sulla luna
      const f = Math.exp(-2.2 * DT);
      c.vx *= f; c.vy *= f; c.x += c.vx * DT; c.y += c.vy * DT;
      return;
    }
    const px = c.x, py = c.y;
    let x, y, w, k = 4;
    if (s.mode === 'door') { x = 22 + 14 * ramp(s.t, 1, 1.8); y = -34; w = 168 + 14 * ramp(s.t, .8, 2.6); k = 20; }
    else if (s.mode !== 'seat') {
      const u = ramp(s.x, SLED_X - 150, SLED_X - 10);       // in fondo l'inquadratura si ferma sulla slitta
      const g = s.grab, close = g ? (g.age < 0 ? g.w : 1 - ramp(g.age, .2, .7)) : 0;
      const wide = bump(s.x, 660, 900);
      x = lerp(s.x + lerp(34, 26, close) + 14 * wide, SLED_X + FRAME * 214, u); y = -34 + groundY(s.x) * .5 - 4 * wide + 4 * close;
      w = lerp(184 - 30 * close + 30 * wide, 214, u);
    } else {
      /* La slitta sullo schermo può solo stare ferma o avanzare: la sua distanza dal centro, in
         proporzione all'inquadratura, resta quella di quando si è seduto e poi cresce verso destra. */
      const go = s.seatT - T_GO, half = s.view.half(340), out = c01(go / T_OUT);
      if (c.keep === undefined) c.keep = (c.x - SLED_X) / c.w;
      w = lerp(214, 250, ramp(s.seatT, 0, 1.4)) + 90 * ramp(go, 0, 1.7);
      c.w = ease(c.w, w, 4);
      x = SLED_X + s.sled.d + c.keep * c.w - (half + c.keep * 340 + 145) * out * out;
      c.x = x; y = -38 + flight(SLED_X + s.sled.d + 74).y * .74;
    }
    c.x = ease(c.x, x, s.mode === 'door' ? k : 6); c.y = ease(c.y, y, 3); c.w = ease(c.w, w, 2.6);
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
    const sole = 5 + 12 * Math.max(0, Math.sin(foot[2])) + 5 * Math.max(0, -Math.sin(foot[2]));   // il piede inclinato poggia su punta o tallone
    const [knee, b] = joint([hx, hy], [foot[0], foot[1] - Math.min(sole, 11)], THIGH, SHIN, 1);
    const k = [lerp((hx + b[0]) / 2, knee[0], bend), lerp((hy + b[1]) / 2, knee[1], bend)];
    limb([hx, hy], k, b, 9.4, dark ? '#c93b49' : '#ea4f59');
    within(mul(move(...b), mul(turn(foot[2]), size(flip ? -1 : 1, 1))), () => {
      ctx.beginPath(); ctx.moveTo(-5.5, -3); ctx.lineTo(5, -3); ctx.quadraticCurveTo(5.4, .2, 9.6, .8); ctx.quadraticCurveTo(12.6, 1.6, 12, 5); ctx.lineTo(-5, 5); ctx.quadraticCurveTo(-6.4, 1, -5.5, -3); ctx.closePath();
      shapeNow(dark ? '#2c3559' : '#3a466e');
      ctx.beginPath(); ctx.roundRect(-6.8, -5.8, 13.2, 4.8, 2.3); shapeNow(WHITE, 1.5);
    });
  }
  /* galoppo delle renne: appoggio (.4) all'indietro, poi volo con lo zoccolo che sale */
  function stride(p, reach) {
    p = (p % 1 + 1) % 1;
    if (p < .4) { const u = p / .4; return [lerp(reach, -reach, u), 0, u < .2 ? -.35 * (1 - u * 5) : u > .6 ? (u - .6) * 1.5 : 0]; }
    const u = (p - .4) / .6;
    return [lerp(-reach, reach, sm(u)), -13 * Math.sin(Math.PI * Math.pow(u, .75)), lerp(.75, -.35, sm(u))];
  }
  function feet(s, B) {                                // [vicino, lontano] in coordinate del bacino
    if (s.mode === 'seat') return [[17, 13, -.1], [21, 12, -.1]];
    if (s.mode === 'door') {
      const spread = lerp(7, 1.5, s.turn);
      return [0, .5].map((o, i) => [i ? spread : -spread, s.hip - 7 * Math.max(0, Math.sin((s.ph + o) * TAU)), 0]);
    }
    return s.feet.map(f => [...inv(B.hip, f.x + f.ox, f.y + f.oy), f.a]);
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

  function drawSanta(s, B) {
    const T = s.turn, P = s.pose;
    const f = feet(s, B);

    ctx.save(); ctx.transform(...B.hip);
    arm(P.far, P.fh, -1, true);
    const bend = s.mode === 'door' ? T : 1;
    leg(lerp(7, HX[1], T), 0, f[1], T > .5, bend);
    leg(lerp(-7, HX[0], T), 0, f[0], false, bend, s.mode === 'door' && T < .5);     // di fronte le punte guardano in fuori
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
    ctx.save(); ctx.transform(...B.hip); arm(P.near, P.nh, P.elbow, false); ctx.restore();
  }

  function drawHead(s, B) {
    const T = s.turn, tip = inv(B.head, ...s.tip);
    const happy = Math.max(B.ho, c01(s.joy * 4)), effort = s.mode === 'leap' || s.mode === 'board' ? .5 : 0;
    const ice = s.slide && s.slide.t < .9 && s.joy <= 0;
    within(B.head, () => {
      if (T > .3) ball(18.5, 38, 4.4 * T, 6.5, '#eef4fb', 1.5);                       // capelli sulla nuca
      ball(32 + 1.2 * T, 34.4, 14.8, 12.2, gloss(28, 30, 22, '#ffe9d2', '#fcd2ae', '#efb486'));
      ctx.save(); ctx.translate(3 * T + 32, 36); ctx.rotate(s.beard + .07 * T * runness(s.vx)); ctx.translate(-32, -36);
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
      const look = s.grab && s.grab.age < 0 ? clamp((s.gifts[s.grab.i].y - s.hipY + 22) * .06, -1, 1.2) * s.grab.w : 0;
      [26.4, 37.4 - .6 * T].forEach((x, i) => {
        if (happy > .35) { ctx.beginPath(); ctx.arc(x, 33.6, 2.7, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = '#1e2947'; ctx.lineWidth = 1.9; ctx.stroke(); return; }
        const rx = 2.3 * wide * (i ? 1 - .14 * T : 1), gx = .5 * T;
        ball(x + gx, 32.4 + look, rx, 2.75 * wide * blink, '#1e2947', null);
        if (blink === 1) { ball(x + gx - .5, 31.4 + look, .95, .95, '#fff', null); ball(x + gx + .8, 33.5 + look, .45, .45, 'rgba(255,255,255,.8)', null); }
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
    const [x, y] = s.sack, f = s.full, r = 10.5 + f * 1.6, q = s.sackQ;
    const lean = clamp(s.sackV[0] * .0009, -.3, .3);
    // laccio dalla mano sulla spalla
    if (s.mode !== 'seat' && s.mode !== 'board') { const h = s.pose.handF; ctx.beginPath(); ctx.moveTo(...h); ctx.quadraticCurveTo(x + 8, y - r * 1.1, x + 2, y - r * .8); ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.stroke(); ctx.strokeStyle = '#e9b86b'; ctx.lineWidth = 1.6; ctx.stroke(); }
    within(mul(move(x, y), mul(turn(lean + (s.mode === 'seat' ? 0 : -.25)), size(1 + q * .5, 1 - q * .5))), () => {
      // i regali presi spuntano dall'apertura
      for (let i = 0; i < f; i++) if (i > f - 4) within(mul(move((i % 3 - 1) * r * .42, -r * .95 - (i % 2) * 2), turn((i % 3 - 1) * .4)), () => gift(GIFTS[i], .55));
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

  function runners(s) {                                // pattini e montanti: restano davanti alle gambe di chi passa dietro
    const base = mul(riding(s, 0), mul(size(SLED_K, SLED_K), move(-220, -338)));
    ctx.lineCap = 'round';
    within(base, () => { shape(SLED.run, null, INK, 6.6); shape(SLED.legs, null, INK, 6); shape(SLED.run, null, '#f8c04a', 3.8); shape(SLED.legs, null, '#f8c04a', 3.2); });
  }
  function drawSled(s, front) {
    const box = mul(sledBody(s), mul(size(SLED_K, SLED_K), move(-220, -338)));
    ctx.lineCap = 'round';
    if (!front) {
      runners(s);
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
    aurora(s, W, gy, u, ramp(n, .6, 1) * .9);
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
    haze(W, lift(6, .15), k, n, 110, 50, .5);
    village(s, W, k, n, lift(2, .15), cx);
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

  /* ---------- gli abitanti lungo la strada ---------- */
  function fan(s, f, i) {
    const near = s.fans[i], beat = Math.sin(s.t * 7 + i * 1.7), k = f.s / 64;
    const runner = f.id === 'ginger', x = runner ? s.runner : f.x;
    let y = groundY(x) + f.y, lean = 0, hop = 0;
    const gifted = f.hold !== undefined && s.gifts[f.hold].age >= 0, cheer = gifted ? 1 - ramp(s.gifts[f.hold].age, 1.6, 2) : 0;
    if (runner) {                                        // corre: saltella a ritmo, poi si ferma al ruscello e saluta
      const moving = s.x > 262 && s.runner < 461;
      hop = moving ? Math.abs(Math.sin(s.t * 11)) * 5 : Math.abs(beat) * 3 * near;
      lean = moving ? .14 + .07 * Math.sin(s.t * 11) : .1 * beat * near;
    } else if (f.id === 'fox') y += 30 * (1 - backOut(near));          // sbuca quando Babbo arriva
    else if (f.id === 'tree') lean = .045 * Math.sin(s.t * 1.6) + .025 * beat * near;       // l'albero è lento
    else if (f.id === 'owl') { lean = .09 * Math.sin(s.t * 2.2) * near; hop = 1.5 * Math.abs(beat) * near; }
    else hop = Math.abs(Math.sin(s.t * 8)) * 5 * cheer;                 // salta di gioia dopo aver dato il regalo
    const breathe = .012 * Math.sin(s.t * 2.4 + i * 2);
    // la testa segue Babbo che passa
    const look = runner || f.id === 'tree' ? 0 : clamp((s.x - x) / 110, -1, 1) * .13 * near;
    if (!f.perch) shadow(x, groundY(x) + Math.min(f.y, 44) - 3, f.s * .3, .2);
    ctx.save(); ctx.translate(x, y - hop); ctx.rotate(lean); ctx.scale(k, k * (1 + breathe)); ctx.translate(-32, -f.h);
    art.draw('body-' + f.id, -12, 0, 88, 96);
    ctx.save(); ctx.translate(32, 58); ctx.rotate(look); ctx.translate(-32, -58); art.draw('fan-' + f.id, 0, 0, 64, 64); ctx.restore();
    if (f.id === 'elf') { ctx.beginPath(); ctx.roundRect(13, 61, 38, 6, 3); shapeNow('#3a466e', 1.8); ctx.beginPath(); ctx.roundRect(28, 60, 8, 8, 2); shapeNow('#f8c04a', 1.6); }
    if (f.arm) {
      const local = (wx, wy) => [(wx - x) / k + 32, (wy - y + hop) / k + f.h];
      [-1, 1].forEach(side => {
        const sh = [32 + side * 13, 61];
        let to = [32 + side * 20, 74 + Math.sin(s.t * 2 + i) * .8];
        if (f.hold !== undefined && !gifted) { const o = s.gifts[f.hold]; to = local(o.x + side * 6, o.y + 6); }
        else {
          const up = f.hold !== undefined ? cheer : side < 0 ? near : f.id === 'teddy' ? near * .9 : 0;
          const wave = [32 + side * (27 + 3 * Math.sin(s.t * 9 + i)), 44 + 3 * Math.cos(s.t * 9 + i)];
          to = [lerp(to[0], wave[0], up), lerp(to[1], wave[1], up)];
        }
        const d = Math.hypot(to[0] - sh[0], to[1] - sh[1]), max = 26;
        if (d > max) to = [sh[0] + (to[0] - sh[0]) * max / d, sh[1] + (to[1] - sh[1]) * max / d];
        const mid = [(sh[0] + to[0]) / 2 + side * 4, (sh[1] + to[1]) / 2 + 4];
        limb(sh, mid, to, 6.4, f.arm);
        ball(to[0], to[1], 4.4, 4.4, f.paw, 1.7);
      });
    }
    ctx.restore();
  }
  /* corpo di chi nel gioco ha solo la testa o il mezzo busto: stesso contorno e stessi colori */
  function bodyArt(c, id) {
    const g = c.getContext('2d'), z = c.width / 88;
    g.setTransform(z, 0, 0, z, 12 * z, 0); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 1.7;
    const paint = fill => { g.fillStyle = fill; g.fill(); g.stroke(); };
    const oval = (x, y, rx, ry, fill) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); paint(fill); };
    const soft = (x, y, r, a, b, d) => { const q = g.createRadialGradient(x - r * .35, y - r * .4, 1, x, y, r * 1.2); q.addColorStop(0, a); q.addColorStop(.6, b); q.addColorStop(1, d); return q; };
    if (id === 'snowman') { oval(32, 56, 15.6, 15.6, soft(32, 56, 16, '#ffffff', '#f3f8fd', '#cfdeee')); g.fillStyle = '#26314f'; g.beginPath(); g.arc(32, 67, 1.9, 0, TAU); g.fill(); return; }
    if (id === 'elf') {
      [26, 38].forEach(x => {
        g.beginPath(); g.roundRect(x - 4, 68, 8, 15, 3); paint('#ffffff');
        g.fillStyle = '#f0545d'; [71, 76].forEach(y => g.fillRect(x - 3.2, y, 6.4, 2.6));
        const d = x < 32 ? -1 : 1; g.beginPath(); g.moveTo(x - 4.5, 81); g.quadraticCurveTo(x + 4.5 * d, 79, x + 10 * d, 82); g.quadraticCurveTo(x + 13 * d, 87, x + 6 * d, 87); g.lineTo(x - 4.5 * d, 87); g.closePath(); paint('#3a466e');
      });
      g.beginPath(); g.moveTo(17, 60); g.lineTo(47, 60); g.lineTo(52, 73); g.lineTo(44, 70); g.lineTo(38, 75); g.lineTo(32, 70); g.lineTo(26, 75); g.lineTo(20, 70); g.lineTo(12, 73); g.closePath(); paint(soft(32, 64, 22, '#7fd08f', '#45ad68', '#2e8a51'));
      return;
    }
    const C = { teddy: ['#d39a66', '#b67a48', '#8e5630', '#f1cfa3'], polar: ['#ffffff', '#fbf6ec', '#ebdfca', '#fffaf0'], reindeer: ['#dfa46e', '#c4834d', '#a0602f', '#f8ecd6'], fox: ['#f2f6fc', '#d3deee', '#a9bbd6', '#ffffff'] }[id];
    if (!C) return;
    const fur = (x, y, r) => soft(x, y, r, C[0], C[1], C[2]), wide = id === 'polar' ? 1.18 : 1;
    if (id === 'fox') { g.beginPath(); g.moveTo(40, 72); g.bezierCurveTo(62, 80, 74, 60, 64, 48); g.bezierCurveTo(62, 62, 52, 62, 42, 62); g.closePath(); paint(fur(56, 66, 18)); g.beginPath(); g.moveTo(64, 48); g.bezierCurveTo(68, 53, 69, 57, 68, 61); g.quadraticCurveTo(62, 58, 62, 56); g.closePath(); paint('#ffffff'); }
    [-1, 1].forEach(d => oval(32 + d * 9 * wide, 81, 7.4 * wide, 6, fur(32 + d * 9, 81, 8)));
    oval(32, 68, 15 * wide, 15, fur(32, 68, 17));
    g.beginPath(); g.ellipse(32, 70, 9 * wide, 10, 0, 0, TAU); g.fillStyle = C[3]; g.fill();
    [-1, 1].forEach(d => { if (id === 'reindeer') { g.beginPath(); g.roundRect(32 + d * 9 - 5, 82, 10, 5.4, 2); paint('#3a466e'); } else { g.beginPath(); g.ellipse(32 + d * 10 * wide, 82, 3.4, 2.6, 0, 0, TAU); g.fillStyle = C[3]; g.fill(); } });
  }
  function mound(x, y, rx, ry, color, line) {
    ctx.beginPath(); ctx.moveTo(x - rx, y); ctx.bezierCurveTo(x - rx * .6, y - ry * 1.3, x + rx * .5, y - ry * 1.4, x + rx, y); ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    if (line) { ctx.strokeStyle = line; ctx.lineWidth = 1.4; ctx.stroke(); }
  }
  /* quello che sta dietro la strada: abitanti, palo del gufo, canna da pesca */
  function scenery(s, n, seen) {
    const snow = mix3(['#eef7fd', '#f6dde6', '#b9c8f4'], n);
    FANS.forEach((f, i) => {
      if (f.front || !seen(f.x, 45)) return;
      if (f.perch) {                                     // il palo del gufo
        const top = groundY(f.x) + f.y + 1;
        ctx.beginPath(); ctx.roundRect(f.x - 2.6, top, 5.2, groundY(f.x) - top + 6, 2); shapeNow('#a8714a', 1.4);
        ctx.beginPath(); ctx.roundRect(f.x - 15, top - 1, 30, 4.6, 2.3); shapeNow('#c4834d', 1.4);
        ctx.beginPath(); ctx.roundRect(f.x - 15, top - 2.6, 30, 2.6, 1.3); shapeNow(WHITE, 1);
      }
      if (f.mound) {                                     // il pupazzo sta su un cumulo: porge il rametto all'altezza giusta
        fan(s, f, i);
        mound(f.x, 3, f.s * .62, -f.y + 4, snow);
        return;
      }
      fan(s, f, i);
      if (f.id === 'polar') {                            // canna da pesca e lenza nel ghiaccio
        ctx.beginPath(); ctx.moveTo(f.x - 14, -18); ctx.quadraticCurveTo(f.x - 30, -42, f.x - 46, -38); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke(); ctx.strokeStyle = '#c4834d'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(f.x - 46, -38); ctx.lineTo(f.x - 46 + 1.5 * Math.sin(s.t * 2), 2); ctx.strokeStyle = 'rgba(48,64,106,.7)'; ctx.lineWidth = .8; ctx.stroke();
      }
    });
  }
  /* ---------- ambientazione: poca roba, così l'occhio resta su Babbo ---------- */
  const POSTS = [68, 1004];                          // un lampione alla partenza e uno all'arrivo
  function dressing(s, n, seen) {
    const glow = .25 + .75 * ramp(n, .2, .8), wood = mix3(['#8a6a63', '#5d4a6c', '#3a3f6e'], n);
    POSTS.forEach(x => {
      if (!seen(x, 60)) return;
      const g = groundY(x);
      ctx.beginPath(); ctx.roundRect(x - 2.2, g - 92, 4.4, 98, 2); shapeNow(wood, 1.3);
      ctx.beginPath(); ctx.roundRect(x - 5.5, g - 103, 11, 12, 3); shapeNow('#ffe9a8', 1.5);
      ctx.beginPath(); ctx.moveTo(x - 8, g - 102); ctx.quadraticCurveTo(x, g - 114, x + 8, g - 102); ctx.closePath(); shapeNow('#3a466e', 1.4);
      ctx.globalCompositeOperation = 'lighter'; light(x, g - 97, 42, 'rgba(255,200,100,.55)', glow); ctx.globalCompositeOperation = 'source-over';
    });
  }
  /* la luce calda dei lampioni sulla neve */
  function pools(n, seen) {
    const a = ramp(n, .3, .9);
    if (a <= 0) return;
    ctx.globalCompositeOperation = 'lighter';
    POSTS.forEach(x => { if (!seen(x, 60)) return; ctx.save(); ctx.translate(x, groundY(x) + 8); ctx.scale(1, .26); light(0, 0, 52, 'rgba(255,190,90,.42)', a); ctx.restore(); });
    ctx.globalCompositeOperation = 'source-over';
  }
  /* primo piano sotto la strada: qualche cespuglio innevato, ben distanziato */
  const PROPS = (() => {
    const r = rng(77), list = [];
    for (let x = -60; x < 1500; x += 130 + r() * 90) {
      if (x > 270 && x < 580) continue;                                       // pan di zenzero, ruscello e volpe
      list.push({ x, y: 66 + r() * 34, s: .75 + r() * .35 });
    }
    return list.sort((a, b) => a.y - b.y);
  })();
  function frontDressing(s, n, seen) {
    const snow = mix3(['#ffffff', '#f8e4ec', '#c3d0f6'], n), green = mix3(['#4f9d7c', '#4a6a7e', '#2b5670'], n);
    PROPS.forEach(p => {
      if (!seen(p.x, 40)) return;
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.s, p.s);
      shadow(0, -1, 15, .14);
      [[-9, -5, 9], [8, -5, 8], [0, -10, 11]].forEach(([x, y, r]) => ball(x, y, r, r, green, 1.3));
      ctx.beginPath(); ctx.moveTo(-9, -16); ctx.quadraticCurveTo(0, -27, 9, -16); ctx.quadraticCurveTo(4, -12, 0, -15); ctx.quadraticCurveTo(-4, -11, -9, -16); shapeNow(snow, 1.1);
      ctx.restore();
    });
  }
  /* aurora nel cielo di notte */
  let sky = null;
  function aurora(s, W, gy, u, a) {
    if (a <= 0) return;
    if (!sky) sky = document.createElement('canvas');
    const q = .2, main = ctx, stamp = Math.floor(s.t * 15) + ':' + W + ':' + gy + ':' + Math.round(a * 20);
    if (sky.stamp === stamp) { ctx.drawImage(sky, 0, 0, sky.width / q, sky.height / q); return; }
    sky.stamp = stamp;
    if (sky.width !== Math.ceil(W * q) || sky.height !== Math.ceil(gy * .6 * q)) { sky.width = Math.ceil(W * q); sky.height = Math.ceil(gy * .6 * q); }
    ctx = sky.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, sky.width, sky.height); ctx.setTransform(q, 0, 0, q, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    [['70,255,170', .2, 0, .5], ['80,200,255', .3, 2.1, .3], ['200,120,255', .13, 4.2, .24]].forEach(([rgb, at, ph, force]) => {
      const top = x => gy * at + Math.sin(x / W * 5 + s.t * .25 + ph) * 30 * u + Math.sin(x / W * 11 - s.t * .4 + ph) * 10 * u, h = gy * .2;
      const g = ctx.createLinearGradient(0, -h * .6, 0, h * .5);
      g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(.72, 'rgba(' + rgb + ',1)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g;
      // una tenda di raggi: ognuno ha la sua forza, così la luce ondeggia
      const step = W / 56;
      for (let i = 0; i < 57; i++) {
        const x = i * step, y = top(x);
        ctx.globalAlpha = a * force * (.35 + .65 * Math.abs(Math.sin(i * .37 + s.t * .5 + ph) * Math.sin(i * .11 - s.t * .2)));
        ctx.save(); ctx.translate(x, y); ctx.fillRect(-step / 2, -h * .6, step + 1, h * 1.1); ctx.restore();
      }
    });
    ctx = main;
    ctx.drawImage(sky, 0, 0, sky.width / q, sky.height / q);
  }
  /* il villaggio in lontananza, con le finestre accese */
  function village(s, W, k, n, base, cx) {
    const span = 190 * k, off = cx * .13, wall = mix3(['#a9c6e0', '#6d5596', '#27377a'], n), roof = mix3(['#eef7fd', '#eccfe0', '#8fa3e0'], n);
    const lit = .35 + .65 * ramp(n, .25, .8);
    for (let i = Math.floor(off / span); i * span - off < W + span; i++) {
      [[20, 26, 20], [52, 18, 15], [112, 22, 26]].forEach(([dx, w, h], j) => {
        const x = i * span - off + dx * k, y = base - (j === 1 ? 2 : 6) * k;
        ctx.fillStyle = wall; ctx.fillRect(x, y - h * k, w * k, h * k + 12 * k);
        ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 4 * k, y - h * k); ctx.lineTo(x + w * k / 2, y - (h + 14) * k); ctx.lineTo(x + (w + 4) * k, y - h * k); ctx.fill();
        ctx.fillStyle = '#ffd25e'; ctx.globalAlpha = lit;
        ctx.fillRect(x + w * k * .2, y - h * k * .66, 4 * k, 5 * k); ctx.fillRect(x + w * k * .62, y - h * k * .66, 4 * k, 5 * k);
        ctx.globalAlpha = 1;
      });
    }
  }
  const HAZE = {};
  function haze(W, base, k, n, above, below, a) {
    const step = Math.round(n * 24), key = step + ':' + above;
    let c = HAZE[key];
    if (!c) {
      c = HAZE[key] = document.createElement('canvas'); c.width = 1; c.height = 64;
      const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64), rgb = mix3(['#eaf5ff', '#f4c3cf', '#5d74c0'], step / 24).replace('rgb', 'rgba');
      g.addColorStop(0, rgb.replace(')', ',0)')); g.addColorStop(above / (above + below), rgb.replace(')', ',' + a + ')')); g.addColorStop(1, rgb.replace(')', ',0)'));
      x.fillStyle = g; x.fillRect(0, 0, 1, 64);
    }
    ctx.drawImage(c, 0, base - above * k, W, (above + below) * k);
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
    s.prints.forEach(p => { if (p[0] > x0 && p[0] < x1 && !(p[0] > ICE.a && p[0] < ICE.b)) { ctx.beginPath(); ctx.ellipse(p[0] + 2, p[1] + 3, 4.6, 1.5, slopeAt(p[0]), 0, TAU); ctx.fill(); } });
    // ruscello: acqua scura tra due sponde di neve, con riflessi che scorrono
    const cm = (CREEK.a + CREEK.b) / 2, cw = (CREEK.b - CREEK.a) / 2;
    ctx.beginPath(); ctx.moveTo(cm - cw - 4, -1); ctx.quadraticCurveTo(cm - cw, 2, cm - cw, 7); ctx.bezierCurveTo(cm - cw + 6, 24, cm - cw - 30, 36, cm - cw - 18, 70); ctx.lineTo(cm + cw + 14, 70); ctx.bezierCurveTo(cm + cw - 14, 38, cm + cw + 16, 24, cm + cw, 7); ctx.quadraticCurveTo(cm + cw, 2, cm + cw + 4, -1); ctx.closePath();
    ctx.fillStyle = mix3(['#6fb9e6', '#7266b4', '#34529f'], n); ctx.fill(); ctx.strokeStyle = '#eaf7ff'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2; ctx.beginPath();
    for (let i = 0; i < 4; i++) { const u = (s.t * .55 + i / 4) % 1, yy = 5 + u * 50, xx = cm - u * 12 + (i % 2 ? 3 : -3); ctx.moveTo(xx - 3, yy); ctx.lineTo(xx + 3, yy); }
    ctx.stroke();
    // laghetto ghiacciato
    const c = (ICE.a + ICE.b) / 2, w = (ICE.b - ICE.a) / 2;
    ctx.beginPath(); ctx.ellipse(c, 5, w + 6, 8, 0, 0, TAU); ctx.fillStyle = mix3(['#a5dcf5', '#a48fd6', '#5c80d8'], n); ctx.fill(); ctx.strokeStyle = '#eaf7ff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(c - 44, 4); ctx.lineTo(c - 14, 4); ctx.moveTo(c + 6, 7.5); ctx.lineTo(c + 48, 7.5); ctx.moveTo(c - 26, 9.5); ctx.lineTo(c - 8, 9.5); ctx.stroke();
  }
  /* la neve alta, davanti agli stivali */
  function deepSnow(n) {
    const a = DEEP.a - 6, b = DEEP.b + 6, m = b - a;
    ctx.beginPath(); ctx.moveTo(a, 1);
    ctx.bezierCurveTo(a + m * .08, -11, a + m * .2, -7, a + m * .3, -8); ctx.bezierCurveTo(a + m * .42, -13, a + m * .55, -6, a + m * .66, -9); ctx.bezierCurveTo(a + m * .8, -12, a + m * .93, -9, b, 1);
    ctx.bezierCurveTo(b - 20, 9, a + 20, 9, a, 1); ctx.closePath();
    ctx.fillStyle = mix3(['#ffffff', '#ffeef0', '#d3dffa'], n); ctx.fill();
    ctx.strokeStyle = mix3(['#b9d6ec', '#b48fbe', '#7086cf'], n); ctx.lineWidth = 1.4; ctx.stroke();
  }
  function particles(s) {
    s.parts.forEach(p => {
      const u = p.age / p.life;
      if (p.kind === 'puff') { ctx.globalAlpha = .85 * (1 - u); ball(p.x, p.y, p.r * (.6 + u * 1.3), p.r * (.6 + u * 1.3), '#fff', null); }
      else { const k = p.r / 6 * (1 - u * u) * 1.5; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.age * 4 + p.r); ctx.scale(k, k); ctx.fillStyle = p.c; ctx.fill(STAR); ctx.restore(); }
    });
    ctx.globalAlpha = 1;
  }
  const GLOWS = {};
  function light(x, y, r, color, a) {
    let c = GLOWS[color];
    if (!c) {
      c = GLOWS[color] = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, color); q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    }
    ctx.globalAlpha = a; ctx.drawImage(c, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
  }
  const shadow = (x, y, r, a) => { ctx.globalAlpha = a; ball(x, y + 2, r, r * .16, '#54689f', null); ctx.globalAlpha = 1; };

  function draw(s, c, W, H, dpr) {
    ctx = c;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const k = s.view.scale(s.cam.w) * dpr, gy = H * s.view.horizon;
    const n = s.mode === 'seat' ? 1 : lerp(ramp(s.x, 60, 520) * .5, 1, ramp(s.x, 520, 960));
    const sh = s.cam.shake, ox = W / 2 + sh * k * Math.sin(s.t * 71), oy = gy + sh * k * .8 * Math.cos(s.t * 83);
    backdrop(s, W, H, k, gy, n);
    ctx.setTransform(k, 0, 0, k, ox - s.cam.x * k, oy - (s.cam.y + 34) * k);
    const x0 = s.cam.x - W / 2 / k - 12, x1 = s.cam.x + W / 2 / k + 12, seen = (x, r) => x + r > x0 && x - r < x1;

    dressing(s, n, seen);
    scenery(s, n, seen);
    GIFTS.forEach((g, i) => { const o = s.gifts[i]; if (g.on === 'hands' && o.age < 0 && seen(g.x, 50)) { ctx.save(); ctx.translate(o.x, o.y); gift(g, .84); ctx.restore(); } });
    terrain(s, n, x0, x1, (H - oy) / k + s.cam.y + 60);
    pools(n, seen);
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

    // regali in attesa: appoggiati o porti da qualcuno, senza galleggiare
    GIFTS.forEach((g, i) => {
      const o = s.gifts[i];
      if (!seen(g.x, 50)) return;
      if (o.age >= 0) return;
      if (g.on === 'hands') { return; }
      if (g.on === 'ice') shadow(o.x, 4, 11, .2);
      ctx.save(); ctx.translate(o.x, o.y);
      if (g.on === 'owl' && o.fall < 0) ctx.rotate(.07 * Math.sin(s.t * 2.2));
      gift(g, .84); ctx.restore();
    });

    // slitta e renne. Prima di salire Babbo è dietro la slitta: la si disegna sopra di lui
    const B = body(s), behind = s.mode !== 'seat' && !(s.mode === 'board' && s.boardT > 1);
    const santa = () => {
      const door = s.mode === 'door', vis = door ? ramp(s.t, .66, .78) : 1;
      if (s.mode !== 'seat') shadow(s.x, groundY(s.x), 15 - 4 * c01((groundY(s.x) - s.y) / 16), .28 * vis);
      if (vis <= 0) return;
      ctx.save(); ctx.globalAlpha = vis; if (!door || s.turn > .4 && vis >= 1) drawSack(s); drawSanta(s, B); ctx.restore();
    };
    if (behind) santa();
    if (seen(SLED_X + s.sled.d + 60, 170)) {
      const f = flight(SLED_X + s.sled.d);
      if (f.y > -40) shadow(SLED_X + s.sled.d, 0, 70, .22 * (1 + f.y / 40));
      DEER.forEach((d, i) => { const y = flight(SLED_X + s.sled.d + d).y; if (y > -40) shadow(SLED_X + s.sled.d + d, 0, 20, .22 * (1 + y / 40)); });
      drawSled(s, false);
      drawDeer(s, 1); drawDeer(s, 0);
    }
    if (!behind && (s.mode !== 'seat' || s.seatT - T_GO < T_OUT)) santa();
    if (seen(SLED_X + s.sled.d, 90)) { drawSled(s, true); reins(s); }
    if (s.mode !== 'seat' && s.x > DEEP.a - 30 && s.x < DEEP.b + 30 || seen((DEEP.a + DEEP.b) / 2, 70)) deepSnow(n);
    // il regalo in mano o in volo verso il sacco
    GIFTS.forEach((g, i) => { const o = s.gifts[i]; if (o.age >= 0 && !o.done) { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.spin); gift(g, lerp(.84, .55, ramp(o.age, CARRY, CARRY + TOSS))); ctx.restore(); } });
    particles(s);

    // luci: finestre e naso della renna di testa
    ctx.globalCompositeOperation = 'lighter';
    const dark = ramp(n, .25, .9);
    if (seen(8, 100)) { light(-29, -28, 34, 'rgba(255,190,80,.5)', .25 + dark * .6); light(39, -33, 38, 'rgba(255,190,80,.5)', .25 + dark * .6); if (s.t < 2.4) light(0, -18, 40, 'rgba(255,214,130,.8)', ramp(s.t, .4, .7) * (1 - ramp(s.t, 2, 2.35))); }
    GIFTS.forEach((g, i) => { if (s.gifts[i].age < 0 && seen(g.x, 50)) light(s.gifts[i].x, s.gifts[i].y, 24, 'rgba(255,220,140,.3)', .25 * dark); });
    if (s.noses && seen(s.noses[1][0], 40)) light(...s.noses[1], 26 + 4 * Math.sin(s.t * 6), 'rgba(255,60,70,.7)', .8);
    if (s.mode === 'seat') { const m = riding(s, 20); light(m[4], m[5] - 24, 150, 'rgba(255,210,110,.17)', ramp(s.seatT, T_GO - .3, T_GO + .8)); }
    ctx.globalCompositeOperation = 'source-over';

    // "Ho ho ho!"
    if (s.mode === 'seat') HO.forEach((h, i) => {
      const u = s.seatT - h; if (u < 0) return;
      const a = 1 - ramp(s.seatT, T_GO - .5, T_GO - .25); if (a <= 0) return;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(SLED_X + 4 + i * 29, -104 - i * 7); ctx.rotate(-.17 + i * .15); ctx.scale(backOut(u / .22), backOut(u / .22));
      ctx.font = '600 21px "Fredoka", "Figtree", sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; const w = i === 0 ? 'Ho' : i === 1 ? 'ho' : 'ho!'; ctx.strokeText(w, 0, 0); ctx.fillStyle = '#cc3442'; ctx.fillText(w, 0, 0); ctx.restore();
    });

    // primo piano: abeti innevati che scorrono più veloci del mondo
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const F = 1.55, span = 330 * k, fall = Math.max(0, -(s.cam.y + 38)) * k * F, base = H + 14 * k + fall;
    if (base - 120 * k < H) for (let i = 0; i < W / span + 2; i++) {
      const n0 = Math.floor(s.cam.x * k * F / span) + i, X = n0 * span - s.cam.x * k * F, odd = ((n0 % 3) + 3) % 3, hh = (H - gy) / k;
      const snow = mix3(['#d9ebf9', '#dcb6cd', '#8b9fe0'], n), wood = mix3(['#7fb0d3', '#7d5f9e', '#3b4f9c'], n);
      pine(X + 30 * k, base, hh * (.5 + odd * .08) * k, wood); pine(X + (58 + odd * 8) * k, base, hh * .36 * k, wood);
      ctx.fillStyle = snow; ctx.beginPath(); ctx.ellipse(X + 60 * k, base, 100 * k, (16 + odd * 4) * k, 0, 0, TAU); ctx.ellipse(X + 165 * k, base, 90 * k, 13 * k, 0, 0, TAU); ctx.fill();
    }

    // gli abitanti davanti: stanno sotto la linea dei piedi, quindi non coprono mai Babbo
    ctx.setTransform(k, 0, 0, k, ox - s.cam.x * k, oy - (s.cam.y + 34) * k);
    frontDressing(s, n, seen);
    FANS.forEach((f, i) => {
      if (!f.front || !seen(i === 3 ? s.runner : f.x, 45)) return;
      ctx.save();
      if (f.id === 'fox') { ctx.beginPath(); ctx.rect(f.x - 40, f.y - 90, 80, 95); ctx.clip(); }
      fan(s, f, i);
      ctx.restore();
      if (f.id === 'fox') mound(f.x, f.y + 5, 34, 9, mix3(['#f4faff', '#f3d8e4', '#b3c3f2'], n), mix3(['#b9d6ec', '#b48fbe', '#7086cf'], n));
    });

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
    FANS.forEach(({ id }) => add('fan-' + id, el('ch-' + id).innerHTML, 0, 0, 64, 64));
    FANS.forEach(({ id }) => { const c = document.createElement('canvas'), z = Math.min(px, 6); c.width = Math.ceil(88 * z); c.height = Math.ceil(96 * z); bodyArt(c, id); imgs['body-' + id] = c; });
    art = { px, draw: (name, x, y, w, h) => { if (imgs[name]) ctx.drawImage(imgs[name], x, y, w, h); } };
    art.ready = Promise.all(jobs);
    return art.ready;
  }

  /* ---------- regia ---------- */
  function makeView(w, h) {
    const scale = vw => Math.min(w / vw, h / (vw * 1.12));    // telefono: conta la larghezza; schermo largo: conta l'altezza
    return { w, h, scale, half: vw => w / 2 / scale(vw), horizon: h > w ? .7 : .76 };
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
    return makeView(w, h);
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
      s.view = fit();
    };
    const frame = now => {
      adapt(now);
      const t = (now - t0) / 1000;
      if (s.view.w !== window.innerWidth || s.view.h !== window.innerHeight) s.view = fit();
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
    while (s.t < t && !s.done) step(s);
    draw(s, g, c.width, c.height, 2); draw(s, g, c.width, c.height, 2);
    return s;
  }

  return { prepare, play, stop, still, plan: (w, h) => plan(makeView(w, h)), get info() { return info; } };
})();
