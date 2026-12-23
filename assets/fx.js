/* ==========================================================
   Effetti: particelle su un solo canvas sopra il gioco, nevicata tra le schermate, chiusura a iride.
   Il canvas lavora solo quando c'è qualcosa da disegnare.
   Con "riduci movimento" ogni effetto si salta e le azioni avvengono subito.
   ========================================================== */
'use strict';

const FX = (() => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.getElementById('fx'), ctx = canvas.getContext('2d');
  const STAR = new Path2D('M0 -6L1.7 -1.7 6 0 1.7 1.7 0 6 -1.7 1.7 -6 0 -1.7 -1.7Z');
  const GOLD = ['#ffd95e', '#f6b82f', '#fff3c4'], PARTY = ['#ffd95e', '#ff7a7a', '#8cc152', '#8fc6ee', '#ffffff'];
  const rnd = (a, b) => a + Math.random() * (b - a);
  let parts = [], jobs = [], raf = 0, last = 0, dpr = 1;

  function fit() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  window.addEventListener('resize', () => { if (raf) fit(); });      // schermo ruotato a effetto in corso
  function wake() { if (!raf) { fit(); last = performance.now(); raf = requestAnimationFrame(frame); } }
  function add(p) {
    parts.push(Object.assign({ kind: 'star', age: 0, life: .7, vx: 0, vy: 0, g: 0, drag: 2, r: 5, spin: rnd(-6, 6), a: rnd(0, 6), c: '#ffd95e' }, p));
    wake();
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    jobs = jobs.filter(j => j(dt) !== false);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    parts = parts.filter(p => (p.age += dt) < p.life);
    for (const p of parts) {
      if (p.age < 0) continue;                       // parte più tardi
      const f = Math.exp(-p.drag * dt), u = p.age / p.life;
      p.vx *= f; p.vy = p.vy * f + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.spin * dt;
      ctx.fillStyle = p.c;
      if (p.kind === 'puff') {
        ctx.globalAlpha = .9 * (1 - u);
        ctx.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr);
        ctx.beginPath(); ctx.arc(0, 0, p.r * (.5 + u), 0, 7); ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = 1 - u;
        ctx.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr);
        ctx.beginPath(); ctx.arc(0, 0, p.r * (1 - (1 - u) * (1 - u)), 0, 7);
        ctx.strokeStyle = p.c; ctx.lineWidth = 7 * (1 - u); ctx.stroke();
      } else {
        const k = p.r / 6 * Math.min(1, u * 8) * (1 - u * u), c = Math.cos(p.a) * k * dpr, s = Math.sin(p.a) * k * dpr;
        ctx.globalAlpha = 1;
        ctx.setTransform(c, s, -s, c, p.x * dpr, p.y * dpr);
        ctx.fill(STAR);
      }
    }
    ctx.globalAlpha = 1;
    if (parts.length || jobs.length) raf = requestAnimationFrame(frame);
    else { raf = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
  }

  const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };

  /* stelle in tutte le direzioni */
  function burst(x, y, n, speed, colors) {
    if (still.matches) return;
    colors = colors || GOLD;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + rnd(-.3, .3), v = speed * rnd(.5, 1.1);
      add({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 260, drag: 2.6, r: rnd(4, 9), life: rnd(.5, .95), c: colors[i % colors.length] });
    }
  }
  /* sbuffo: neve (bianca) o carbone (scuro) */
  function puff(x, y, n, width, color, up) {
    if (still.matches) return;
    for (let i = 0; i < n; i++) add({ kind: 'puff', x: x + rnd(-width, width), y: y + rnd(-3, 3), vx: rnd(-70, 70), vy: -rnd(.2, 1) * (up || 60), g: 90, drag: 3, r: rnd(3, 8), life: rnd(.35, .7), c: color || '#fff' });
  }
  const ring = (x, y, r, c) => { if (!still.matches) add({ kind: 'ring', x: x, y: y, r: r, life: .5, c: c || '#ffd95e' }); };
  /* fuoco d'artificio di stelle: sale, poi si apre */
  function firework(x, y, wait) {
    if (still.matches) return;
    let t = -wait;
    const y0 = window.innerHeight, up = .45;
    jobs.push(dt => {
      t += dt;
      if (t < 0) return true;
      const u = Math.min(1, t / up), py = y0 + (y - y0) * (1 - (1 - u) * (1 - u));
      if (u < 1) { add({ x: x + rnd(-2, 2), y: py, vy: 40, r: rnd(3, 6), life: .4, c: GOLD[Math.random() * 3 | 0] }); return true; }
      burst(x, y, 26, 330, PARTY); burst(x, y, 12, 170, GOLD); ring(x, y, 90, '#fff');
      return false;
    });
    wake();
  }
  /* cometa: va da un punto all'altro con un arco e la scia, poi chiama done() */
  function comet(from, to, secs, done) {
    if (still.matches) { done(); return; }
    let t = 0;
    const lift = Math.max(60, Math.hypot(to[0] - from[0], to[1] - from[1]) * .35);
    jobs.push(dt => {
      t += dt / secs;
      const u = Math.min(1, t), e = u * u * (3 - 2 * u), side = from[0] < to[0] ? -1 : 1;
      const x = from[0] + (to[0] - from[0]) * e + side * lift * Math.sin(Math.PI * e), y = from[1] + (to[1] - from[1]) * e;
      add({ x: x, y: y, r: 17, life: .09, spin: 9, c: '#ffd95e' });
      for (let i = 0; i < 3; i++) add({ x: x + rnd(-5, 5), y: y + rnd(-5, 5), vx: rnd(-40, 40), vy: rnd(-20, 50), g: 60, r: rnd(3, 8), life: rnd(.35, .8), c: GOLD[i] });
      if (u < 1) return true;
      done();
      return false;
    });
    wake();
  }
  /* scintilla che segue la "penna" mentre compare una scritta */
  function pen(el, wait, secs) {
    if (still.matches) return;
    let t = -wait;
    jobs.push(dt => {
      t += dt;
      if (t < 0) return true;
      const u = t / secs, r = el.getBoundingClientRect();
      if (u >= 1 || !r.width) return false;
      const e = 1 - (1 - u) * (1 - u);
      add({ x: r.left + r.width * e, y: r.top + r.height * (.5 + .22 * Math.sin(t * 26)), vx: rnd(-30, 30), vy: rnd(-30, 40), g: 80, r: rnd(3, 8), life: rnd(.3, .7), c: GOLD[Math.random() * 3 | 0] });
      return true;
    });
    wake();
  }

  /* animazione di un elemento (niente se il movimento è ridotto) */
  function play(el, frames, o) { return still.matches || !el ? null : el.animate(frames, Object.assign({ duration: 400, easing: 'ease-out' }, o)); }
  const over = a => a ? a.finished.catch(() => {}) : Promise.resolve();

  /* passaggio tra le schermate: nevica sempre più fitto finché lo schermo è velato, si esegue swap(),
     poi il velo si scioglie e la nevicata si dirada. pace > 1 lo rallenta */
  const wipe = document.getElementById('wipe');
  let wiping = false;
  function curtain(swap, pace) {
    if (wiping) return;
    if (still.matches) { swap(); return; }
    wiping = true;
    const k = pace || 1, IN = .75 * k, OUT = .8 * k;
    const sky = document.createElement('canvas'), g = sky.getContext('2d');
    const w = window.innerWidth, h = window.innerHeight, d = Math.min(2, window.devicePixelRatio || 1);
    sky.width = Math.round(w * d); sky.height = Math.round(h * d);
    wipe.appendChild(sky);
    wipe.hidden = false;
    const veil = g.createLinearGradient(0, 0, 0, h);
    veil.addColorStop(0, '#a9d3f0'); veil.addColorStop(.6, '#d9ecfa'); veil.addColorStop(1, '#f4faff');
    /* un fiocco morbido, disegnato una volta sola e poi ricopiato */
    const dot = document.createElement('canvas'); dot.width = dot.height = 32;
    const dg = dot.getContext('2d'), soft = dg.createRadialGradient(16, 16, 0, 16, 16, 16);
    soft.addColorStop(0, '#fff'); soft.addColorStop(.55, 'rgba(255,255,255,.95)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
    dg.fillStyle = soft; dg.fillRect(0, 0, 32, 32);
    const flakes = Array.from({ length: Math.min(320, Math.round(w * h / 1800)) }, () => {
      const z = Math.pow(Math.random(), 2);              // pochi grandi e vicini, tanti piccoli e lontani
      return { x: rnd(0, w), y: rnd(-.25 * h, h), r: 2.5 + 11 * z, v: (60 + 170 * z) / Math.sqrt(k), sway: rnd(8, 26), ph: rnd(0, 6.3), born: rnd(0, .8) };
    });
    const ease = u => u * u * (3 - 2 * u), clamp = u => Math.max(0, Math.min(1, u));
    let t = 0, prev = performance.now(), covered = 0, swapped = false;
    const step = now => {
      t += Math.min(.05, (now - prev) / 1000); prev = now;
      const a = covered ? 1 - ease(clamp((t - covered) / OUT)) : ease(clamp(t / IN));
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      g.globalAlpha = a; g.fillStyle = veil; g.fillRect(0, 0, w, h);
      for (const f of flakes) {
        const show = clamp((t / IN - f.born) * 3);       // arrivano un po' alla volta
        g.globalAlpha = show * (covered ? Math.sqrt(a) : 1);
        const y = (f.y + f.v * t + .3 * h) % (1.3 * h) - .3 * h, x = f.x + Math.sin(t * 1.6 + f.ph) * f.sway;
        g.drawImage(dot, x - f.r, y - f.r, f.r * 2, f.r * 2);
      }
      if (!swapped && t >= IN) {                         // tutto velato: si cambia schermata
        swapped = true;
        try { swap(); } catch (e) { end(); throw e; }
      } else if (swapped && !covered) covered = t;       // un fotogramma dopo, quando la nuova è pronta
      if (covered && t - covered >= OUT) end(); else requestAnimationFrame(step);
    };
    const end = () => { wipe.hidden = true; wipe.textContent = ''; wiping = false; };
    requestAnimationFrame(step);
  }

  /* chiusura a iride su un punto: resta il blu da cui riparte la scena */
  const night = document.getElementById('iris');
  async function iris(screen, x, y) {
    night.hidden = false;
    const at = ' at ' + x + 'px ' + y + 'px)', far = Math.hypot(window.innerWidth, window.innerHeight);
    await over(play(screen, [
      { clipPath: 'circle(' + far + 'px' + at, easing: 'cubic-bezier(.5,0,.2,1)' },
      { clipPath: 'circle(58px' + at, offset: .55 },
      { clipPath: 'circle(64px' + at, offset: .8, easing: 'ease-in' },
      { clipPath: 'circle(0px' + at }
    ], { duration: 950, fill: 'forwards' }));
  }
  function irisOff(screen) { night.hidden = true; screen.getAnimations().forEach(a => a.cancel()); }

  return { burst, puff, ring, firework, comet, pen, play, over, curtain, iris, irisOff, center, GOLD, get still() { return still.matches; }, get busy() { return wiping; } };
})();
