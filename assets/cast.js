/* ==========================================================
   Movimenti dei nove personaggi nella schermata di gioco.
   Ogni disegno (#ch-* in index.html) ha parti con classe p-*:
   testa, orecchie, cappello, ali… con il perno in transform-origin.
   Cast.figure(id) copia il disegno nella pagina (dentro <use> le parti
   non si raggiungono); Cast.act(svg, id, mossa) lo anima.
   Mosse: 1 = onesto, 2 = infiltrato, 0 = dubbio, idle = a riposo.
   ========================================================== */
'use strict';

const Cast = (() => {
  /* Ogni riga: parte → pose in ordine; parte e finisce sempre a riposo.
     "@.4 " davanti a una posa ne fissa il momento (0-1), altrimenti sono equidistanti.
     body = tutto il disegno (misure in %), le parti usano le unità del disegno (64 = tutta la larghezza). */
  const rot = (...a) => a.map(v => 'rotate(' + v + 'deg)');
  const NAP = 'scale(1.25,.2)';

  const MOVES = {
    /* elfo: scattante, il cappello fa dlin dlin */
    elf: {
      1: { ms: 1050,
        body: ['@.1 scale(1.08,.86)', '@.28 translateY(-20%) scale(.95,1.06)', '@.46 scale(1.07,.9)', '@.62 translateY(-11%)', '@.8 scale(1.04,.95)'],
        'p-earL': rot(16, -14, 14, -8), 'p-earR': rot(-16, 14, -14, 8),
        'p-hat': rot(-6, 7, -5, 3), 'p-bell': rot(28, -28, 24, -18, 10) },
      2: { ms: 1250,                                          // si cala il cappello sugli occhi e fa no con la testa
        'p-hat': ['@.18 translateY(9px)', '@.7 translateY(9px)', '@.82 translateY(-3px) rotate(5deg)'],
        'p-head': ['@.2 translateY(3px)', '@.32 translateY(3px) rotate(-8deg)', '@.44 translateY(3px) rotate(8deg)', '@.56 translateY(3px) rotate(-6deg)', '@.68 translateY(3px)'],
        'p-earL': ['@.2 rotate(-26deg)', '@.75 rotate(-26deg)'], 'p-earR': ['@.2 rotate(26deg)', '@.75 rotate(26deg)'] },
      0: { ms: 1100,
        'p-head': ['@.25 rotate(-11deg)', '@.75 rotate(-11deg)'],
        'p-earR': rot(0, -18, 6, -18, 0), 'p-bell': rot(0, 22, -16, 10), 'ey': ['@.3 translateY(-1.6px)', '@.75 translateY(-1.6px)'] },
      idle: { ms: 1100, 'p-hat': rot(-4, 4, -2), 'p-bell': rot(26, -24, 18, -10), 'p-earL': rot(0, 14, 0, 10) }
    },

    /* renna: stanca, ma il naso si accende */
    reindeer: {
      1: { ms: 1150,                                          // galoppo sul posto
        body: ['translateY(-9%) rotate(-8deg)', 'translateY(1%) rotate(7deg)', 'translateY(-9%) rotate(-7deg)', 'translateY(1%) rotate(5deg)'],
        'p-nose': ['scale(1.45)', 'scale(1)', 'scale(1.45)', 'scale(1)', 'scale(1.25)'],
        'p-bell': rot(24, -24, 20, -14), 'p-earL': rot(16, -10, 14), 'p-earR': rot(-16, 10, -14) },
      2: { ms: 1250,                                          // orecchie basse, sbuffa e scuote le corna
        'p-head': ['@.2 translateY(3.5px)', '@.36 translateY(3px) rotate(-9deg)', '@.5 translateY(3px) rotate(9deg)', '@.64 translateY(3px) rotate(-6deg)', '@.78 translateY(3px)'],
        'p-earL': ['@.2 rotate(-28deg)', '@.8 rotate(-28deg)'], 'p-earR': ['@.2 rotate(28deg)', '@.8 rotate(28deg)'],
        'p-nose': ['@.3 scale(.8)', '@.4 scale(1.2)', '@.55 scale(.8)', '@.65 scale(1.2)'] },
      0: { ms: 1900,                                          // sbadiglio, testa che ciondola, risveglio
        'p-head': ['@.25 translateY(-2px) rotate(-5deg)', '@.45 translateY(-2px) rotate(-5deg)', '@.72 translateY(5px) rotate(7deg)', '@.8 translateY(5px) rotate(7deg)', '@.88 translateY(-2px)'],
        'ey': ['@.15 ' + NAP, '@.8 ' + NAP, '@.88 scale(1.15)'],
        'mo': ['@.22 scale(1.5,2.3)', '@.45 scale(1.5,2.3)', '@.58 none'],
        'p-earL': ['@.72 rotate(-18deg)', '@.88 rotate(12deg)'], 'p-earR': ['@.72 rotate(18deg)', '@.88 rotate(-12deg)'] },
      idle: { ms: 1300, 'p-nose': ['scale(1.3)', 'none', 'scale(1.3)'], 'p-earL': rot(16, 0, 12), 'p-earR': rot(0, -16, 0) }
    },

    /* pupazzo di neve: saluta col cilindro, trema di freddo */
    snowman: {
      1: { ms: 1300,
        'p-hat': ['@.22 translate(3px,-2px) rotate(13deg)', '@.55 translate(3px,-2px) rotate(9deg)', '@.75 translateY(1px)'],
        'p-armR': rot(-34, -8, -34, -8, -30), 'p-armL': rot(10, 10, 10), 'p-head': ['@.22 rotate(-5deg)', '@.6 rotate(-5deg)'],
        body: ['@.75 none', '@.85 scale(1.05,.95)'] },
      2: { ms: 1200,                                          // brividi
        body: Array.from({ length: 15 }, (_, i) => 'translateX(' + (i % 2 ? 2.6 : -2.6) + '%)'),
        'p-armL': ['@.15 rotate(30deg)', '@.85 rotate(30deg)'], 'p-armR': ['@.15 rotate(-30deg)', '@.85 rotate(-30deg)'],
        'p-carrot': rot(9, -9, 9, -9, 9, -9, 6), 'p-hat': ['@.12 translateY(-3px)', '@.3 none', '@.5 translateY(-2px)', '@.65 none'] },
      0: { ms: 1200,                                          // allarga le braccia, si guarda la carota
        'p-armL': ['@.3 rotate(24deg)', '@.7 rotate(24deg)'], 'p-armR': ['@.3 rotate(-24deg)', '@.7 rotate(-24deg)'],
        'p-head': rot(9, 9, -8, -8), 'p-carrot': ['@.45 scaleX(1.25)', '@.6 scaleX(.9)', '@.75 scaleX(1.12)'] },
      idle: { ms: 1300, 'p-armR': rot(-28, -6, -28, -6), 'p-carrot': rot(0, 8, -6), 'p-hat': ['@.4 translateY(-2.4px) rotate(5deg)'] }
    },

    /* omino di zenzero: balla; se ha paura si accartoccia e perde l'equilibrio */
    ginger: {
      1: { ms: 1250,
        body: ['translate(-7%,-7%) rotate(-15deg)', 'scale(1.05,.92)', 'translate(7%,-7%) rotate(15deg)', 'scale(1.05,.92)', 'translate(-4%,-6%) rotate(-10deg)', 'scale(1.04,.95)'],
        'p-bow': ['rotate(180deg)', 'rotate(360deg)', 'rotate(360deg) scale(1.3)', 'rotate(360deg)'],
        'p-btn': ['none', 'scale(1.14)', 'none', 'scale(1.14)'] },
      2: { ms: 1200,
        body: ['@.15 scale(1.1,.78)', '@.25 scale(1.1,.78) translateX(-3%)', '@.33 scale(1.1,.78) translateX(3%)', '@.41 scale(1.1,.78) translateX(-3%)', '@.49 scale(1.1,.78) translateX(3%)', '@.57 scale(1.1,.78)', '@.75 scale(.94,1.08)'],
        'ey': ['@.15 scale(1.35)', '@.7 scale(1.35)'], 'p-bow': rot(14, -14, 14, -14, 8) },
      0: { ms: 1250,                                          // in bilico su un piede, poi sull'altro
        body: ['rotate(-13deg)', 'rotate(-10deg)', 'rotate(13deg)', 'rotate(10deg)', 'rotate(-4deg)'],
        'p-face': ['@.25 translateX(-1.5px)', '@.65 translateX(1.5px)'], 'p-bow': rot(16, 10, -16, -10) },
      idle: { ms: 1100, body: rot(-7, 7, -6, 4), 'p-bow': ['scale(1.2)', 'rotate(14deg)', 'rotate(-14deg)'] }
    },

    /* albero: lento, ondeggia a piani; le palline si accendono */
    tree: {
      1: { ms: 1900,
        'p-top': rot(6, -6, 5, -3), 'p-tip': rot(8, -8, 6, -4),
        'bb': ['scale(1.4)', 'none', 'scale(1.4)', 'none', 'scale(1.3)'], 'p-star': ['rotate(180deg) scale(1.15)', 'rotate(360deg) scale(1.15)', 'rotate(360deg)'] },
      2: { ms: 1500,                                          // un brivido che scuote gli aghi
        'p-top': rot(0, -5, 5, -5, 5, -4, 3), 'p-tip': rot(0, 8, -8, 8, -8, 6, -4),
        'p-star': ['@.3 rotate(38deg)', '@.8 rotate(38deg)'], 'bb': ['none', 'translateX(-1px)', 'translateX(1px)', 'translateX(-1px)', 'translateX(1px)'],
        body: ['@.12 scale(.94,1.05)', '@.3 scale(1.05,.94)'] },
      0: { ms: 2200,                                          // si piega pensoso, a occhi chiusi
        'p-top': ['@.35 rotate(7deg)', '@.7 rotate(7deg)'], 'p-tip': ['@.4 rotate(11deg)', '@.72 rotate(11deg)'],
        'ey': ['@.25 ' + NAP, '@.7 ' + NAP], 'bb': ['@.45 translateX(.9px)', '@.7 translateX(.9px)'] },
      idle: { ms: 2200, 'p-top': rot(3, -3), 'p-tip': rot(5, -5), 'bb': ['scale(1.25)', 'none', 'scale(1.25)'] }
    },

    /* orso polare: pesante e pigro */
    polar: {
      1: { ms: 1350,                                          // la pancia balla
        body: ['@.15 scale(1.12,.84)', '@.34 translateY(-8%) scale(.95,1.06)', '@.5 scale(1.14,.82)', '@.64 scale(.95,1.06)', '@.76 scale(1.06,.93)', '@.88 scale(.98,1.02)'],
        'p-earL': rot(-14, 10, -12, 6), 'p-earR': rot(14, -10, 12, -6), 'mo': ['@.3 scale(1.3,1.5)', '@.7 scale(1.3,1.5)'] },
      2: { ms: 1500,                                          // prova a farsi piccolo e sbircia
        'p-head': ['@.18 translateY(12px)', '@.42 translateY(12px)', '@.52 translate(-2px,7px) rotate(-6deg)', '@.62 translate(-2px,7px) rotate(-6deg)', '@.72 translate(2px,7px) rotate(6deg)', '@.82 translate(2px,7px) rotate(6deg)'],
        'p-earL': ['@.18 scale(.75)', '@.8 scale(.75)'], 'p-earR': ['@.18 scale(.75)', '@.8 scale(.75)'] },
      0: { ms: 2300,                                          // si appisola e russa
        'ey': ['@.15 ' + NAP, '@.84 ' + NAP, '@.9 scale(1.15)'],
        'p-head': ['@.25 translateY(4px) rotate(8deg)', '@.42 translateY(1.5px) rotate(8deg)', '@.58 translateY(4px) rotate(9deg)', '@.72 translateY(1.5px) rotate(9deg)', '@.84 translateY(4px) rotate(9deg)', '@.91 translateY(-1.5px)'],
        'mo': ['@.25 scale(.6,.6)', '@.42 scale(.9,1.5)', '@.58 scale(.6,.6)', '@.72 scale(.9,1.5)', '@.84 scale(.6,.6)'] },
      idle: { ms: 1500, body: ['scale(1.04,.95)', 'scale(.98,1.03)', 'scale(1.03,.97)'], 'p-earL': rot(0, -14, 6, -10), 'p-earR': rot(0, 0, 14, -4) }
    },

    /* gufo: ruota la testa, sbatte le ali, sgrana gli occhi */
    owl: {
      1: { ms: 1150,
        body: ['@.12 scale(1.06,.9)', '@.35 translateY(-15%)', '@.5 translateY(-11%)', '@.65 translateY(-15%)', '@.85 scale(1.05,.93)'],
        'p-wingL': rot(6, 34, 4, 34, 4, 30, 0), 'p-wingR': rot(-6, -34, -4, -34, -4, -30, 0) },
      2: { ms: 1300,                                          // gonfia le piume, scandalizzato
        body: ['@.14 scale(1.13,1.04)', '@.7 scale(1.13,1.04)', '@.84 scale(.97,1.01)'],
        'ey': ['@.14 scale(1.4)', '@.7 scale(1.4)'],
        'p-wingL': ['@.14 rotate(26deg)', '@.7 rotate(26deg)'], 'p-wingR': ['@.14 rotate(-26deg)', '@.7 rotate(-26deg)'],
        'p-head': ['@.25 none', '@.36 translateX(-2.4px)', '@.48 translateX(2.4px)', '@.6 translateX(-2.4px)', '@.7 none'] },
      0: { ms: 1700,                                          // la testa gira da una parte e dall'altra
        'p-head': ['@.18 rotate(-24deg)', '@.42 rotate(-24deg)', '@.62 rotate(24deg)', '@.84 rotate(24deg)'],
        'ey': ['@.26 none', '@.32 ' + NAP, '@.38 none', '@.7 none', '@.75 ' + NAP, '@.8 none'] },
      idle: { ms: 1500, 'p-head': ['@.2 rotate(-16deg)', '@.75 rotate(-16deg)'], 'ey': ['@.35 none', '@.42 ' + NAP, '@.49 none'], 'p-wingR': rot(0, 0, -18, 0) }
    },

    /* orsacchiotto: morbido, chiede coccole */
    teddy: {
      1: { ms: 1200,                                          // saltella e si stringe in un abbraccio
        body: ['@.1 scale(1.1,.85)', '@.26 translateY(-15%) rotate(-8deg)', '@.42 scale(1.1,.86)', '@.56 translateY(-10%) rotate(8deg)', '@.7 scale(1.08,.9)', '@.84 scale(.93,1.05)'],
        'p-bow': ['scale(1.2)', 'none', 'scale(1.2)', 'none'], 'p-earL': rot(-16, 12, -14, 8), 'p-earR': rot(16, -12, 14, -8) },
      2: { ms: 1500,                                          // si nasconde dietro il fiocco, a occhi chiusi
        'p-head': ['@.15 translateY(9px)', '@.25 translate(-1px,9px)', '@.33 translate(1px,9px)', '@.41 translate(-1px,9px)', '@.49 translate(1px,9px)', '@.57 translate(-1px,9px)', '@.7 translateY(9px)'],
        'p-bow': ['@.15 translateY(-7px) scale(1.25)', '@.7 translateY(-7px) scale(1.25)'],
        'ey': ['@.15 ' + NAP, '@.45 ' + NAP, '@.52 none', '@.6 none', '@.66 ' + NAP, '@.72 none'],
        'p-earL': ['@.15 rotate(-24deg)', '@.75 rotate(-24deg)'], 'p-earR': ['@.15 rotate(24deg)', '@.75 rotate(24deg)'] },
      0: { ms: 1500,                                          // si dondola, seduto buono buono
        body: rot(-9, 9, -8, 6), 'p-head': rot(-7, 7, -6, 4), 'p-bow': rot(6, -6, 5, -3) },
      idle: { ms: 1200, 'p-head': rot(-6, 6, -3), 'p-earL': rot(0, -16, 6), 'p-earR': rot(16, 0, 8), 'p-bow': ['none', 'scale(1.14)'] }
    },

    /* volpe: poche mosse, tutte furbe */
    fox: {
      1: { ms: 1150,                                          // inclina il muso e fa l'occhiolino
        body: ['@.25 translateY(-5%) rotate(10deg)', '@.75 translateY(-5%) rotate(10deg)'],
        'eyR': ['@.35 none', '@.45 ' + NAP, '@.65 ' + NAP, '@.75 none'], 'p-earR': rot(0, 10, -6, 10, 0), 'mo': ['@.35 scale(1.35,1.2)', '@.75 scale(1.35,1.2)'] },
      2: { ms: 1450,                                          // orecchie piatte, occhi a fessura, sguscia di lato
        body: ['@.16 translateY(5%) scale(1.06,.9)', '@.36 translate(-13%,5%) scale(1.04,.9)', '@.5 translate(-13%,5%) scale(1.04,.9)', '@.7 translate(13%,5%) scale(1.04,.9)', '@.84 translate(13%,5%) scale(1.04,.9)'],
        'p-earL': ['@.16 rotate(-16deg)', '@.84 rotate(-16deg)'], 'p-earR': ['@.16 rotate(16deg)', '@.84 rotate(16deg)'],
        'ey': ['@.16 scaleY(.38)', '@.36 translateX(1.8px) scaleY(.38)', '@.5 translateX(1.8px) scaleY(.38)', '@.7 translateX(-1.8px) scaleY(.38)', '@.84 translateX(-1.8px) scaleY(.38)'] },
      0: { ms: 1400,                                          // drizza un orecchio alla volta e ti studia
        body: ['@.25 scale(1.07)', '@.75 scale(1.07)'],
        'p-earL': rot(0, 9, -7, 9, 0, 0, 0, 0), 'p-earR': rot(0, 0, 0, 0, -9, 7, -9, 0),
        'ey': ['@.25 scaleY(.5)', '@.75 scaleY(.5)'], 'p-nose': ['none', 'translateY(-.8px)', 'none', 'translateY(-.8px)', 'none', 'translateY(-.8px)'] },
      idle: { ms: 1300, 'p-earR': rot(9, -7, 9, 0, 0), 'ey': ['@.3 translateX(1.6px) scaleY(.6)', '@.75 translateX(1.6px) scaleY(.6)'], 'p-nose': ['none', 'translateY(-.8px)', 'none', 'translateY(-.8px)'] }
    }
  };

  /* pose → fotogrammi: riposo all'inizio e alla fine, tempi fissati con "@" o equidistanti */
  const frames = poses => {
    const out = poses.map((p, i) => {
      const m = /^@(\.\d+) (.*)$/.exec(p);
      return { offset: m ? +m[1] : (i + 1) / (poses.length + 1), transform: m ? m[2] : p, easing: 'ease-in-out' };
    });
    return [{ offset: 0, transform: 'none', easing: 'ease-in-out' }, ...out, { offset: 1, transform: 'none' }];
  };

  const partsOf = (svg, key) =>
    key === 'body' ? [svg] : key === 'eyR' ? [svg.querySelectorAll('.ey')[1]] : [...svg.querySelectorAll('.' + key)];

  function figure(id) {
    const s = document.getElementById('ch-' + id);
    return '<svg class="av" viewBox="' + s.getAttribute('viewBox') + '" aria-hidden="true">' + s.innerHTML + '</svg>';
  }

  /* avvia una mossa (ferma quella in corso) e ne restituisce la durata in ms; 0 se non parte */
  function act(svg, id, move, delay, planted) {
    const m = MOVES[id] && MOVES[id][move];
    if (!svg || !m || FX.still) return 0;
    (svg._acts || []).forEach(a => a.cancel());
    svg._acts = [];
    for (const key in m) {
      if (key === 'ms' || (planted && key === 'body')) continue;   // planted: il corpo resta fermo, si muovono solo le parti
      const f = frames(m[key]);
      partsOf(svg, key).forEach((el, n) => svg._acts.push(
        FX.play(el, f, { duration: m.ms, easing: 'linear', delay: (delay || 0) + (key === 'bb' ? n * 45 : 0) })));
    }
    return m.ms;
  }
  const acting = svg => !!svg._acts && svg._acts.some(a => a.playState === 'running');

  return { figure, act, acting, MOVES };
})();
