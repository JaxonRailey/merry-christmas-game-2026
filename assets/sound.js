/* ==========================================================
   Suoni del gioco: mixer, effetti e musica (nessun file audio).
   Gli strumenti sono campioni calcolati da instruments.js.
   SFX.play(nome) · SFX.scene(eventi, fine) · SFX.stop() · SFX.toggle()
   Melodie di pubblico dominio: Jingle Bells, Joy to the World,
   We Wish You a Merry Christmas.
   ========================================================== */
'use strict';

const SFX = (() => {
  const KEY = 'liar-muted', VOLUME = .9, FADE = .025;
  let ctx = null, master = null, bus = null, out = null, unlocked = false, sceneTimer = 0;
  const channels = {};                       // un canale per i suoni lunghi: ripetuti, non si sommano
  let muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) {}
  const debug = new URLSearchParams(location.search).has('debug');
  const log = debug ? (window.__sfx = []) : null;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const mix = (a, b, k) => a + (b - a) * k;

  /* ---------- campioni: pronti in anticipo, altrimenti calcolati al momento ---------- */
  const raw = {}, buffers = {}, rooms = {}, last = {}, misses = [];
  let collecting = false;                    // vero mentre si controlla quali campioni servono a un suono
  let tune = null;                           // umore applicato al verso in corso
  function prepare(key) {
    if (raw[key] || buffers[key]) return;
    const [name, arg] = key.split(':');
    const t = performance.now();
    raw[key] = Instruments.render(name, isNaN(arg) ? arg : +arg);
    if (debug) misses.push([key, Math.round(performance.now() - t)]);
  }
  function toBuffer(chs, rate) {
    const b = ctx.createBuffer(chs.length, chs[0].length, rate);
    chs.forEach((d, c) => b.getChannelData(c).set(d));
    return b;
  }
  function sample(key) {
    if (!buffers[key]) {
      prepare(key);
      buffers[key] = toBuffer(raw[key], Instruments.SR);
      delete raw[key];
    }
    return buffers[key];
  }
  const near = m => Math.round(m / 3) * 3;   // un campione ogni tre semitoni, gli altri per trasposizione

  /* ---------- catena d'uscita ----------
     canale → diretto + mandata al riverbero → bus → taglio bassi → compressore → limitatore → muto */
  function setup() {
    const cut = ctx.createBiquadFilter(), glue = ctx.createDynamicsCompressor(), limit = ctx.createDynamicsCompressor(), level = ctx.createGain();
    level.gain.value = VOLUME;
    cut.type = 'highpass';
    cut.frequency.value = 38;
    const set = (n, o) => Object.keys(o).forEach(k => { n[k].value = o[k]; });
    set(glue, { threshold: -20, knee: 14, ratio: 2.2, attack: .012, release: .22 });
    set(limit, { threshold: -5, knee: 3, ratio: 20, attack: .001, release: .09 });
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    [level, cut, glue, limit, master, ctx.destination].reduce((a, b) => { a.connect(b); return b; });
    setup.input = level;
    newBus();
  }
  function newBus() {
    if (!rooms[ctx.sampleRate]) rooms[ctx.sampleRate] = toBuffer(Instruments.room(ctx.sampleRate), ctx.sampleRate);
    const rev = ctx.createConvolver();
    rev.buffer = rooms[ctx.sampleRate];
    bus = { group: ctx.createGain(), wet: ctx.createGain() };
    bus.wet.connect(rev);
    rev.connect(bus.group);
    bus.group.connect(setup.input);
    out = strip(1, .2);
  }
  /* canale: volume, mandata al riverbero, uscita facoltativa in un gruppo */
  function strip(gain, send, into) {
    const g = ctx.createGain(), s = ctx.createGain();
    g.gain.value = gain;
    s.gain.value = send;
    g.connect(into ? into.input : bus.group);
    if (!into) { g.connect(s); s.connect(bus.wet); }
    return { input: g, send: s };
  }
  /* spegne senza schiocchi: sfuma e poi stacca */
  function fadeOut(node) {
    const t = ctx.currentTime;
    node.gain.cancelScheduledValues(t);
    node.gain.setValueAtTime(node.gain.value, t);
    node.gain.linearRampToValueAtTime(0, t + FADE);
    setTimeout(() => node.disconnect(), 120);
  }
  function stop() {
    clearInterval(sceneTimer);
    if (!bus) return;
    fadeOut(bus.group);
    Object.keys(channels).forEach(k => delete channels[k]);
    newBus();
  }

  /* il browser permette l'audio solo dopo un gesto dell'utente */
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    unlocked = true;
    if (!ctx) { ctx = new AC(); setup(); }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  ['pointerdown', 'pointerup', 'keydown'].forEach(ev => window.addEventListener(ev, unlock, true));

  /* ---------- suonare un campione ----------
     o: pan −1…1 · rate velocità · lp taglio degli acuti · len durata massima · fade sfumatura finale */
  function hit(t, key, vol, o) {
    if (collecting) { sample(key); return; }
    o = o || {};
    if (tune) {                              // umore del personaggio: intonazione, forza e timbro
      o = Object.assign({}, o, { rate: (o.rate || 1) * tune.rate, lp: tune.lp || o.lp });
      vol *= tune.vol;
    }
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = sample(key);
    src.playbackRate.value = o.rate || 1;
    g.gain.setValueAtTime(vol, t);
    if (o.len) { g.gain.setValueAtTime(vol, t + o.len); g.gain.setTargetAtTime(0, t + o.len, (o.fade || .12) / 3); }
    let node = src;
    if (o.lp) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = .5;
      f.frequency.value = o.lp;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    node = g;
    if (o.pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      node.connect(p);
      node = p;
    }
    node.connect(out.input);
    src.start(t);
    if (o.len) src.stop(t + o.len + (o.fade || .12) * 2);
  }
  /* nota intonata: chi suona piano suona anche più scuro */
  function note(t, instrument, midi, vol, pan, o) {
    const base = near(midi);
    hit(t, instrument + ':' + base, vol, Object.assign({ pan: pan || 0, rate: Math.pow(2, (midi - base) / 12) }, o));
  }
  /* variante a caso, mai la stessa due volte di fila, con intonazione appena diversa */
  const TAKES = { jingle: 6, crunch: 6, paper: 3, thud: 2, dust: 2 };
  function any(t, name, vol, o) {
    if (collecting) { for (let i = 0; i < TAKES[name]; i++) sample(name + ':' + i); return; }
    let v = Math.floor(Math.random() * (TAKES[name] - 1));
    if (v >= last[name]) v++;
    last[name] = v;
    hit(t, name + ':' + v, vol, Object.assign({ rate: rnd(.96, 1.05) }, o));
  }
  const bells = (t, vol, o) => any(t, 'jingle', vol, o);
  const wood = (t, f, vol, pan) => hit(t, 'wood:240', vol, { rate: f / 240, pan: pan || 0 });
  const human = x => x * rnd(.9, 1.06);      // piccole differenze di forza, come una mano vera
  const late = () => rnd(0, .007);

  /* melodia: [nota MIDI, durata in battiti] → [istante, nota, battiti] */
  function melody(t, beat, notes) {
    let at = t;
    return notes.map(([m, b]) => { const n = [at, m, b]; at += b * beat; return n; });
  }

  /* ---------- melodie e accordi (note MIDI) ---------- */
  const JINGLE = [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4],
                  [77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5], [79, 1], [79, 1], [77, 1], [74, 1], [72, 4]];
  const JINGLE_BASS = [48, 48, 48, 48, 41, 48, 43, 48];   // una nota per battuta
  const CHORDS = { 48: [60, 64, 67], 41: [60, 65, 69], 43: [59, 62, 67] };
  const JOY = [[84, 1], [83, .75], [81, .25], [79, 1.5], [77, .5], [76, 1], [74, 1], [72, 1.5]];
  const WISH = [[62, 1], [67, 1], [67, .5], [69, .5], [67, .5], [66, .5], [64, 1], [64, 1], [64, 1], [69, 1], [69, .5], [71, .5], [69, .5], [67, .5],
                [66, 1], [62, 1], [62, 1], [71, 1], [71, .5], [72, .5], [71, .5], [69, .5], [67, 1], [64, 1], [62, .5], [62, .5], [64, 1], [69, 1], [66, 1], [67, 3]];

  /* ---------- suoni ---------- */
  const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19];   // scala pentatonica
  const SOUNDS = {
    ui: t => { note(t, 'celesta', 84, .5); note(t + .055, 'celesta', 91, .36, .1); bells(t, .1); },
    /* le tre scelte; n = caselle già decise: a ogni passo la nota sale */
    good: (t, n) => {                                        // regalo per i buoni: campanelle che salgono
      const m = 79 + STEPS[n % STEPS.length];
      bells(t, .22);
      note(t, 'celesta', m, .42, -.15);
      note(t + .075, 'glock', m + 7, .3, .1);
      note(t + .15, 'box', m + 12, .24, .25);
    },
    bad: (t, n) => {                                         // carbone per il ladro: tonfo e due note furtive
      const m = 67 + STEPS[n % STEPS.length] / 2;
      any(t, 'thud', .5);
      wood(t + .004, 420, .4);
      [[m, .03, .13], [m - 6, .17, .3]].forEach(([k, at, len]) => {
        note(t + at, 'bass', k - 12, .3, -.1, { len: len, fade: .1 });
        note(t + at, 'harp', k, .55, .12, { len: len, fade: .12, lp: 4200 });
      });
    },
    neutral: t => { any(t, 'paper', .6); note(t + .06, 'celesta', 84, .22, .1); },   // carta regalo che si richiude
    locked: t => {                                           // ghiaccio: la casella è congelata
      hit(t, 'ice:0', .5, { rate: rnd(.96, 1.04) });
      wood(t + .01, 330, .5, -.1);
      wood(t + .13, 275, .42, .1);
    },
    /* la voce di chi è stato toccato */
    v_elf: t => hit(t, 'elf:0', .6, { rate: rnd(.97, 1.04) }),
    v_reindeer: t => { hit(t, 'snort:0', .7, { rate: rnd(.95, 1.05) }); bells(t + .1, .3, { pan: -.2 }); bells(t + .24, .2, { pan: .2 }); },
    v_snowman: t => { any(t, 'crunch', .35); hit(t + .05, 'whistle:0', .4, { rate: rnd(.98, 1.03) }); },
    v_ginger: t => { hit(t, 'snack:0', .6, { rate: rnd(.95, 1.06) }); note(t + .11, 'xylo', 79, .4, -.1); note(t + .2, 'xylo', 84, .45, .1); },
    v_tree: t => { hit(t, 'needles:0', .3); [[91, 0], [98, .08], [95, .17], [103, .25]].forEach(([m, at], i) => note(t + at, 'glass', m, .32, i % 2 ? .35 : -.35)); },
    v_polar: t => hit(t, 'bear:0', .7, { rate: rnd(.96, 1.04) }),
    v_owl: t => hit(t, 'owl:0', .6, { rate: rnd(.98, 1.02) }),
    v_teddy: t => hit(t, 'teddy:0', .6, { rate: rnd(.97, 1.04) }),
    v_fox: t => hit(t, 'fox:0', .6, { rate: rnd(.97, 1.04) }),
    deal: t => {                                             // le caselle arrivano una a una
      STEPS.forEach((st, i) => { note(t + i * .045, 'celesta', 79 + st, .2 + i * .012, -.5 + i * .125); note(t + i * .045, 'harp', 67 + st, .16, -.5 + i * .125); });
      bells(t + .42, .4);
      [67, 72, 76, 79].forEach((m, i) => note(t + .42 + i * .012, 'harp', m, .22, -.3 + i * .2));
      [84, 88, 91].forEach((m, i) => note(t + .43, 'glock', m, .13, -.2 + i * .2));
    },
    hint: t => {                                             // la stella cometa: glissando d'arpa, archi e polvere magica
      [55, 59, 62, 67, 71, 74, 79, 83, 86, 91].forEach((m, i) => note(t + i * .052, 'harp', m, .26 + i * .012, -.7 + i * .15));
      hit(t + .1, 'pad:67 71 74 79/2.2', .2);
      [79, 86, 91, 98].forEach((m, i) => note(t + .52 + i * .09, 'glock', m, .15, .5 - i * .3));
      any(t + .5, 'dust', .3);
    },
    error: t => {                                            // Babbo fa "oh-oh" e il carillon scende
      hit(t + .2, 'ohoh:0', .6);
      [[75, .55], [74, .78], [73, 1.01]].forEach(([m, at], i) => { note(t + at, 'box', m, .3, -.2 + i * .2); note(t + at, 'bass', m - 24, .3, 0, { len: i < 2 ? .16 : .5, fade: .15 }); });
    },
    win: t => {                                              // Joy to the World, deve finire prima della scena
      melody(t + .1, .3, JOY).forEach(([at, m]) => {
        const v = human(1);
        note(at + late(), 'glock', m, .3 * v, .12);
        note(at, 'celesta', m, .3 * v, -.08);
        note(at + late(), 'harp', m - 12, .3 * v, -.25);
      });
      // basso e accordi sotto la melodia: do · do · sol · do
      [[0, 48, [64, 67, 72]], [2, 43, [62, 67, 71]], [4, 41, [60, 65, 69]], [5, 48, [60, 64, 67]], [6, 43, [59, 65, 67]], [7, 48, [60, 64, 67]]].forEach(([b, low, ch]) => {
        const at = t + .1 + b * .3;
        note(at, 'bass', low, .42);
        ch.forEach((m, i) => note(at + .012 * i, 'harp', m, .15, -.4 + i * .4));
      });
      hit(t, 'pad:60 64 67 72/3.1', .1);
      for (let i = 0; i < 8; i++) bells(t + .1 + i * .3, i % 2 ? .13 : .22, { pan: .25 });
      [60, 67, 72, 76, 79, 84].forEach((m, i) => note(t + 2.2 + i * .03, 'harp', m, .26, -.5 + i * .2));
      [84, 88, 91].forEach((m, i) => note(t + 2.36, 'glock', m, .15, -.3 + i * .3));
      any(t + 2.25, 'dust', .16);
    },
    swish: t => hit(t, 'whoosh:swish', .5, { rate: rnd(.95, 1.05) }),   // sipario di neve
    door: t => { wood(t, 370, .5, -.1); wood(t + .075, 290, .45, .05); any(t + .01, 'thud', .22); bells(t + .12, .2); },
    hop: t => { hit(t, 'whoosh:hop', .45, { rate: rnd(.94, 1.06) }); any(t, 'crunch', .28); },
    land: t => { any(t, 'thud', .36); any(t + .005, 'crunch', .7); bells(t + .02, .1); },
    slide: t => hit(t, 'whoosh:slide', .5),
    collect: (t, n) => {                                     // a ogni regalo la nota sale
      const m = 79 + STEPS[n % STEPS.length];
      note(t, 'glock', m, .34, -.2);
      note(t + .07, 'glock', m + 5, .3);
      note(t + .14, 'glock', m + 12, .34, .2);
      note(t + .14, 'box', m + 24 > 111 ? m + 12 : m + 24, .12, .3);
      any(t, 'paper', .16);
      bells(t + .05, .2);
    },
    reins: t => { hit(t + .1, 'snap:0', .6, { pan: -.1 }); bells(t + .12, .5, { pan: .15 }); bells(t + .3, .32, { pan: .3 }); },
    step: t => any(t, 'crunch', rnd(.4, .52), { lp: rnd(5500, 9000), rate: rnd(.9, 1.1), pan: rnd(-.12, .12) }),
    takeoff: t => { hit(t, 'whoosh:takeoff', .5); any(t, 'crunch', .5); },
    jump: t => { any(t, 'thud', .7); hit(t, 'whoosh:takeoff', .35); bells(t, .45, { pan: -.2 }); bells(t + .13, .28, { pan: .2 }); },
    hoho: t => { hit(t, 'ho:0', .62); hit(t + .34, 'ho:1', .62); hit(t + .68, 'ho:2', .7); },
    launch: t => {                                           // la slitta prende il volo: vento e arpa che sale
      hit(t, 'whoosh:launch', .55);
      [60, 64, 67, 72, 76, 79, 84, 88, 91, 96].forEach((m, i) => note(t + .25 + i * .06, 'harp', m, .1 + i * .008, -.6 + i * .14));
      any(t + .8, 'dust', .16);
    },
    away: () => {},                                          // solo un segnale: la slitta è uscita dallo schermo
    moon: t => { [91, 95, 98, 103].forEach((m, i) => note(t + i * .07, 'box', m, .3, .15 + i * .1)); any(t + .1, 'dust', .13); },   // luccichio sulla luna
    greet: t => {                                            // We Wish You a Merry Christmas: approvata, non cambiare note e tempo
      melody(t + .1, .28, WISH).forEach(([at, m]) => { const v = human(1); note(at, 'box', m + 12, .42 * v, .08); note(at + late(), 'harp', m - 12, .2 * v, -.2); });
      for (let i = 0; i < 26; i += 1) if (i % 3 === 1) bells(t + .1 + i * .28, .14, { pan: .2 });
    }
  };
  /* bilanciamento dei volumi tra un suono e l'altro (1 se assente) */
  const LEVEL = { ui: .22, good: .55, bad: .52, neutral: .70, locked: 1.27, v_elf: .39, v_reindeer: .48, v_snowman: .33, v_ginger: .82, v_tree: .60, v_polar: .51, v_owl: .21, v_teddy: .22, v_fox: .26, deal: .35, hint: .51, error: .42, win: .53, swish: .26, door: .98, hop: .47, land: .68, slide: .38, collect: .55, reins: .61, step: 1.13, takeoff: .4, jump: .72, hoho: .48, launch: .44, moon: .39, greet: .70 };
  /* quanta sala si sente intorno al suono (.16 se assente) */
  const ROOM = { ui: .12, neutral: .1, good: .14, bad: .1, locked: .14, step: .1, deal: .26, hint: .34, win: .28, greet: .28, moon: .5, collect: .26, launch: .3, hoho: .24, error: .2, v_tree: .3, v_owl: .34 };
  const LONG = ['hint', 'error', 'win', 'greet', 'deal'];

  /* stato dell'indiziato: 0 dubbio (verso naturale) · 1 onesto: acuto e ripetuto · 2 infiltrato: grave e cupo */
  const MOOD = { 1: { rate: 1.22, vol: .9, again: { rate: 1.42, vol: .75, at: .2 } }, 2: { rate: .7, vol: 1.2, lp: 2600 } };

  function run(name, t, n, into) {
    const prev = out, ch = name.startsWith('v_') ? 'voice' : name;   // una sola voce alla volta
    out = strip(LEVEL[name] || 1, ROOM[name] || .16, into);
    if (ch === 'voice' || LONG.includes(name)) {
      if (channels[ch]) fadeOut(channels[ch].input);
      channels[ch] = out;
    }
    const mood = ch === 'voice' && MOOD[n];
    tune = mood || null;
    SOUNDS[name](t, n || 0);
    if (mood && mood.again) { tune = mood.again; SOUNDS[name](t + mood.again.at, n); }
    tune = null;
    out = prev;
  }
  const ready = () => !muted && unlocked && ctx;

  /* n: parametro del suono (per i versi è lo stato dell'indiziato) · wait: ritardo in secondi */
  function play(name, n, wait) {
    if (!ready() || !SOUNDS[name]) return;
    if (log) log.push(name);
    collecting = true;                                       // prima i campioni, poi l'orologio: le note partono sempre a tempo
    try { SOUNDS[name](0, n || 0); } finally { collecting = false; }
    run(name, ctx.currentTime + .01 + (wait || 0), n);
  }

  /* la partitura della scena: eventi [secondi, nome] più la musica e i sonagli della slitta */
  function score(cues, end, t0) {
    const list = cues.map(([at, name, n]) => ({ at: at, name: name, fn: t => run(name, t, n) }));
    const music = strip(SCENE.music, .3), sled = strip(SCENE.sled, .22);
    const add = (group, at, fn) => list.push({ at: at, fn: t => { const prev = out; out = group; fn(t); out = prev; } });
    // Jingle Bells: il tempo si adatta alla scena fino a quando la slitta esce; il volo verso la luna ha solo i sonagli
    const away = (cues.find(c => c[1] === 'away') || [end])[0];
    const beat = Math.max(.32, Math.min(.52, (away - .6) / 33)), bar = 4 * beat;
    melody(.2, beat, JINGLE).forEach(([at, m]) => add(music, at, t => {
      const v = human(1);
      note(t + late(), 'box', m + 12, .4 * v, .1);
      if (at >= .2 + 4 * bar) note(t + late(), 'celesta', m, .24 * v, -.15);   // la seconda metà si apre
    }));
    JINGLE_BASS.forEach((m, i) => {
      const at = .2 + i * bar, ch = CHORDS[m];
      add(music, at, t => { note(t, 'bass', m, human(.4)); hit(t, 'pad:' + ch.join(' ') + '/2.4', .07, { len: Math.max(.6, bar - .35), fade: .5 }); });
      add(music, at + 2 * beat, t => note(t, 'bass', m === 41 ? 48 : m - 5 < 41 ? m + 7 : m - 5, human(.32)));
      [1, 3].forEach(k => add(music, at + k * beat, t => ch.forEach((c, j) => note(t + j * .009, 'harp', c, human(.14), -.45 + j * .25))));
    });
    // quando Babbo parla o la slitta parte la musica si fa da parte
    cues.forEach(([at, name]) => {
      const dip = { hoho: [.5, 1.2], launch: [.75, 1.4] }[name];
      if (!dip) return;
      music.input.gain.setTargetAtTime(SCENE.music * dip[0], t0 + at, .05);
      music.input.gain.setTargetAtTime(SCENE.music, t0 + at + dip[1], .25);
    });
    // sonagli al galoppo dalla partenza: si allontanano a destra, poi verso la luna, sempre più piccoli e lontani
    const go = cues.find(c => c[1] === 'launch');
    if (go) for (let at = go[0], i = 0; at < end - .6; at += .17, i++) {
      const out1 = at < away, k = out1 ? (at - go[0]) / (away - go[0]) : (at - away) / (end - away);
      const vol = (i % 2 ? .5 : .9) * (out1 ? mix(1, .2, k) : .34 * Math.pow(1 - k, 1.3)), pan = out1 ? .8 * k : mix(.7, .15, k), lp = out1 ? mix(15000, 7000, k) : mix(7000, 2600, k);
      add(sled, at, t => bells(t, human(vol), { pan: pan, lp: lp }));
    }
    return list.sort((a, b) => a.at - b.at);
  }
  const SCENE = { music: .5, sled: .8 };

  /* si programma a pezzetti, poco prima del momento, per non bloccare l'avvio */
  function scene(cues, end) {
    clearInterval(sceneTimer);
    if (!ready()) return;
    const t0 = ctx.currentTime + .02, list = score(cues, end, t0);
    let next = 0;
    const pump = () => {
      const horizon = ctx.currentTime - t0 + 1.5;
      while (next < list.length && list[next].at < horizon) {
        const e = list[next++];
        if (t0 + e.at < ctx.currentTime - .1) continue;      // troppo tardi: si salta
        if (log && e.name) log.push(e.name);
        e.fn(t0 + e.at);
      }
      if (next >= list.length) clearInterval(sceneTimer);
    };
    pump();
    sceneTimer = setInterval(pump, 300);
  }

  /* ---------- preparazione: i campioni si calcolano in anticipo, prima quelli della home ---------- */
  function warmUp() {
    const span = (name, a, b) => { const l = []; for (let m = near(a); m <= near(b); m += 3) l.push(name + ':' + m); return l; };
    const takes = name => Array.from({ length: TAKES[name] }, (_, i) => name + ':' + i);
    const queue = [].concat(
      span('celesta', 84, 91), takes('jingle'), 'whoosh:swish', span('celesta', 79, 98), span('harp', 67, 86), span('glock', 84, 91),
      takes('paper'), takes('thud'), 'wood:240', span('bass', 49, 65), span('glock', 86, 105), span('box', 91, 110),
      'elf:0', 'snort:0', takes('crunch'), 'whistle:0', 'snack:0', span('xylo', 79, 84), 'needles:0', span('glass', 91, 103), 'bear:0', 'owl:0', 'teddy:0', 'fox:0',
      'ice:0', 'ohoh:0', span('box', 73, 91), span('harp', 50, 66), 'pad:67 71 74 79/2.2', takes('dust'), 'pad:60 64 67 72/3.1', span('bass', 41, 48), span('glock', 72, 84),
      span('celesta', 72, 79), 'whoosh:hop', 'whoosh:slide', 'whoosh:takeoff', 'whoosh:launch', 'snap:0', 'ho:0', 'ho:1', 'ho:2', span('harp', 86, 96),
      Object.values(CHORDS).map(c => 'pad:' + c.join(' ') + '/2.4'));
    const idle = window.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: 1200 }) : fn => setTimeout(fn, 40);
    const slow = () => { const key = queue.shift(); if (!key) return; prepare(key); idle(slow); };
    // in un processo a parte; se il browser non lo permette (pagina aperta da file) si usano i momenti liberi
    let worker = null;
    const giveUp = () => { if (worker) worker.terminate(); worker = null; idle(slow); };
    const next = () => {
      while (queue.length && (raw[queue[0]] || buffers[queue[0]])) queue.shift();
      if (queue.length) worker.postMessage(queue[0]); else worker.terminate();
    };
    try {
      if (debug && location.search.includes('noworker')) throw 0;
      worker = new Worker('assets/instruments.js');
      worker.onerror = giveUp;
      worker.onmessage = e => { const { key, chs } = e.data; if (!raw[key] && !buffers[key]) raw[key] = chs; queue.shift(); next(); };
      next();
    } catch (e) { giveUp(); }
    return queue;
  }

  /* solo ?debug: genera un suono (o la scena intera) senza riprodurlo e restituisce i due canali */
  async function bounce(name, n, seconds) {
    const live = { ctx: ctx, master: master, bus: bus, out: out, muted: muted, input: setup.input }, chans = Object.assign({}, channels);
    const drop = () => Object.keys(channels).forEach(k => delete channels[k]);
    const rate = 48000, off = new OfflineAudioContext(2, rate * (seconds || 5), rate);
    ctx = off; muted = false; setup(); drop();
    try {
      if (Array.isArray(name)) score(name, n, 0).forEach(e => e.fn(e.at)); else run(name, 0, n);
    } finally {
      drop();
      setup.input = live.input;
      ({ ctx, master, bus, out, muted } = live);
      Object.assign(channels, chans);
    }
    const b = await off.startRendering();
    return [b.getChannelData(0), b.getChannelData(1)];
  }

  function paintButtons() {
    document.querySelectorAll('.mute-btn').forEach(b => b.setAttribute('aria-pressed', String(muted)));
  }
  function toggle() {
    muted = !muted;
    try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) {}
    unlock();
    if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .008);
    stop();
    paintButtons();
    play('ui');
  }

  document.querySelectorAll('.mute-btn').forEach(b => b.addEventListener('click', toggle));
  paintButtons();
  const pending = warmUp();

  const api = { play: play, scene: scene, stop: stop, toggle: toggle, get muted() { return muted; }, get state() { return ctx ? ctx.state : 'none'; } };
  if (debug) Object.assign(api, { bounce: bounce, names: Object.keys(SOUNDS), pending: pending, misses: misses, ready: () => Object.keys(raw).concat(Object.keys(buffers)), LEVEL: LEVEL, SCENE: SCENE });
  return api;
})();
