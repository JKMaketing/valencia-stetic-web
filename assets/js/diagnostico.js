(function () {
  const VS = window.VS, $ = VS.$, root = VS.root;
  const AREAS = [
    ['rostro', 'face', 'Mi rostro', 'Piel, manchas, líneas, luminosidad'],
    ['cuerpo', 'body', 'Mi cuerpo', 'Medidas, celulitis, firmeza'],
    ['depila', 'zap', 'Depilarme', 'Láser diodo o cera'],
    ['mirada', 'eye', 'Cejas y pestañas', 'Mirada definida y natural'],
    ['relax', 'leaf', 'Relajarme', 'Masajes y spa'],
    ['postop', 'bandage', 'Recuperación post-operatoria', 'Drenaje y acompañamiento']
  ];
  // [clave, etiqueta, ids sugeridos, porqué]
  const CONCERNS = {
    rostro: [
      ['poros', 'Poros, puntos negros o brillo', ['limpieza_luxury', 'hollywood_peel', 'facial'], 'ayuda a limpiar a profundidad y equilibrar la piel con grasa'],
      ['manchas', 'Manchas o tono desigual', ['peeling_quimico', 'dermapen', 'hollywood_peel'], 'trabaja el tono y la renovación de la piel de forma progresiva'],
      ['acne', 'Acné o cicatrices', ['peeling_quimico', 'dermapen', 'radiofrecuencia_fraccionada'], 'apoya el control del acné y la textura de las marcas'],
      ['lineas', 'Líneas, flacidez o firmeza', ['tensamax_facial', 'prp', 'radiofrecuencia_fraccionada', 'botox_1zona'], 'estimula la firmeza y suaviza las líneas de expresión'],
      ['opaca', 'Piel opaca o deshidratada', ['porcelanizacion', 'nctf', 'limpieza_luxury'], 'devuelve hidratación y luminosidad'],
      ['volumen', 'Labios, contorno o volumen', ['acido_hialuronico'], 'aporta volumen y define contornos'],
      ['nose', 'No lo sé, quiero que me orienten', ['facial', 'limpieza_luxury'], 'es un primer paso amable para conocer tu piel']
    ],
    cuerpo: [
      ['grasa', 'Grasa localizada o reducir medidas', ['reductor_intensivo', 'quemador_meso', 'tensamax'], 'combina aparatología y acompañamiento para moldear'],
      ['celulitis', 'Celulitis o piel de naranja', ['celulitis_pefe', 'carboxiterapia', 'enzimas'], 'actúa sobre el tejido y la circulación'],
      ['flacidez', 'Flacidez corporal', ['tensamax', 'carboxiterapia', 'enzimas'], 'reafirma con radiofrecuencia y estimula colágeno'],
      ['gluteos', 'Glúteos más firmes', ['gluteos_acero', 'peptonas'], 'trabaja firmeza y tonicidad con un plan por sesiones'],
      ['oscuras', 'Zonas más oscuras (axilas, entrepierna)', ['zona_negris_ambas', 'zona_negris_axilas'], 'aclara y unifica progresivamente'],
      ['bronce', 'Un tono dorado natural', ['bronceado'], 'da un bronceado orgánico en una sesión']
    ],
    depila: [
      ['axilas', 'Axilas', ['laser', 'cera_axila'], 'zona pequeña y rápida de trabajar'],
      ['bikini', 'Bikini', ['laser_bikini', 'laser_bikini_completo', 'cera_bikini'], 'es una de las zonas más pedidas'],
      ['piernas', 'Piernas', ['laser_pierna', 'laser_media_inferior', 'cera_pierna'], 'puedes elegir pierna completa o por medias'],
      ['cara', 'Rostro, bigote o mentón', ['laser_facial', 'laser_bigote', 'laser_menton'], 'precisión en zonas delicadas'],
      ['torso', 'Espalda, pecho o abdomen', ['laser_espalda', 'laser_pecho', 'laser_abdomen'], 'zonas amplias con láser diodo'],
      ['rapido', 'Algo rápido, sin láser (cera)', ['cera_pierna', 'cera_axila', 'cera_bikini'], 'cera de chocolate por zona, sin sesiones largas']
    ],
    mirada: [
      ['lifting', 'Pestañas curvas y alargadas', ['lifting', 'extension_pestanas'], 'realza tus pestañas naturales'],
      ['laminado', 'Cejas ordenadas y definidas', ['laminado_cejas', 'cejas', 'depilacion_cejas'], 'da orden y forma a tus cejas'],
      ['micro', 'Cejas de larga duración', ['micropigmentacion'], 'pigmentación sutil de efecto natural'],
      ['combo', 'Quiero un look completo', ['promo_belleza', 'lifting', 'laminado_cejas'], 'une varios servicios de mirada en una visita']
    ],
    relax: [
      ['tension', 'Alivio de tensión y cansancio', ['masaje_terapeutico', 'masaje_basico'], 'relaja la musculatura y apoya el descanso'],
      ['premium', 'Una experiencia completa', ['masaje', 'terapia_gold'], 'incluye rituales de spa para desconectar del todo'],
      ['capilar', 'Cuidado de rostro y cabello', ['spa_capilar'], 'ritual coreano para rostro y cuero cabelludo'],
      ['pareja', 'Plan en pareja', ['terapia_gold_pareja'], 'una experiencia para compartir'],
      ['celebra', 'Celebrar un cumpleaños', ['plan_cumpleanos', 'spa_ninas'], 'una sorpresa para regalar']
    ],
    postop: [
      ['drenaje', 'Drenaje y recuperación tras cirugía', ['postop', 'postop20', 'body_detox'], 'acompaña tu recuperación según autorización médica']
    ]
  };
  const FLAGS = [
    ['emb', 'Estoy en embarazo o lactancia', /embarazo|lactancia/i],
    ['iso', 'Uso o usé isotretinoína (Roaccutan) hace menos de 6–12 meses', /isotretino|accutane|roaccutan/i],
    ['marc', 'Tengo marcapasos o un implante electrónico', /marcapasos|desfibrilador|implante/i],
    ['coag', 'Tomo anticoagulantes o tengo problemas de coagulación', /anticoag|coagulaci|warfarina|hemof/i],
    ['diab', 'Tengo diabetes u otra enfermedad crónica o autoinmune', /diabet|autoinmun|inmunosup|lupus|psoriasis/i],
    ['piel', 'Tengo la piel muy bronceada, irritada, con herida o infección', /infecci|herida|quemadura|bronceado|lesionada|irritaci|sensibilidad cut/i]
  ];
  const st = { step: 0, area: null, con: [], exp: null, flags: [], rit: null };
  const el = $('#quiz');
  const TOTAL = 5; let last = 0;
  const prog = n => `<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${TOTAL}" aria-valuenow="${n}"><i style="width:${n / TOTAL * 100}%"></i></div><div class="qmeta"><span>Paso ${n} de ${TOTAL}</span><span>${['', 'Tu objetivo', 'Tu interés', 'Tu experiencia', 'Tu seguridad', 'Tu ritmo'][n]}</span></div>`;
  const nav = (back, nextLabel, enabled) => `<div class="qnav">${back ? `<button class="btn ghost sm" data-back type="button">← Atrás</button>` : '<span></span>'}<button class="btn" data-next type="button" ${enabled ? '' : 'disabled'}>${nextLabel || 'Continuar'} ${VS.icon('arrow')}</button></div>`;
  const opt = (k, ic, t, sub, on, role = 'aria-pressed') => `<button class="opt" type="button" data-k="${k}" ${role}="${!!on}">${ic ? VS.icon(ic) : ''}<span>${t}${sub ? `<small>${sub}</small>` : ''}</span></button>`;

  function intro() {
    el.innerHTML = `<div class="q center"><div class="done" style="padding:0"><div class="big" style="width:72px;height:72px">${VS.icon('sparkle')}</div></div>
      <h2>Vamos a conocerte un poco</h2><p class="lead" style="margin-inline:auto">Son 5 preguntas rápidas. No hay respuestas incorrectas y puedes volver atrás cuando quieras.</p>
      <button class="btn" data-start type="button">Empezar mi pre-diagnóstico ${VS.icon('arrow')}</button></div>`;
  }
  function render() {
    const s = st.step;
    if (s === 0) return intro();
    let h = prog(s);
    if (s === 1) h += `<div class="q"><h2>¿Qué te gustaría cuidar hoy?</h2><div class="opts">${AREAS.map(a => opt(a[0], a[1], a[2], a[3], st.area === a[0])).join('')}</div>${nav(true, '', !!st.area)}</div>`;
    if (s === 2) h += `<div class="q"><h2>¿Qué te gustaría mejorar?</h2><p>Puedes elegir hasta 3.</p><div class="opts">${CONCERNS[st.area].map(c => opt(c[0], '', c[1], '', st.con.includes(c[0]))).join('')}</div>${nav(true, '', st.con.length > 0)}</div>`;
    if (s === 3) h += `<div class="q"><h2>¿Cómo ha sido tu experiencia con estos tratamientos?</h2><div class="opts">${[['nueva', 'heart', 'Es mi primera vez', 'Prefiero que me guíen paso a paso'], ['algo', 'user', 'Ya me he hecho alguno', 'Conozco más o menos el proceso'], ['rutina', 'star', 'Ya tengo mi rutina', 'Quiero reforzarla o probar algo nuevo']].map(o => opt(o[0], o[1], o[2], o[3], st.exp === o[0])).join('')}</div>${nav(true, '', !!st.exp)}</div>`;
    if (s === 4) h += `<div class="q"><h2>Para cuidarte bien, ¿algo de esto va contigo?</h2><p>Marca lo que aplique. Esta información solo sirve para sugerirte opciones seguras; nadie te juzga.</p><div class="opts">${FLAGS.map(f => opt(f[0], '', f[1], '', st.flags.includes(f[0]), 'aria-checked').replace('<button class="opt"', '<button class="opt" role="checkbox"')).join('')}${opt('ninguna', 'shield', 'Nada de esto', '', st.flags.includes('ninguna'), 'aria-checked').replace('<button class="opt"', '<button class="opt" role="checkbox"')}</div>${nav(true, '', st.flags.length > 0)}</div>`;
    if (s === 5) h += `<div class="q"><h2>¿Cómo prefieres empezar?</h2><div class="opts">${[['prueba', 'sparkle', 'Probar con una sesión', 'Algo puntual para conocer el resultado'], ['proceso', 'cal', 'Un proceso completo', 'Paquetes por sesiones si aplica'], ['guia', 'chat', 'Que me orienten', 'Quiero escuchar opciones']].map(o => opt(o[0], o[1], o[2], o[3], st.rit === o[0])).join('')}</div>${nav(true, 'Ver mi orientación', !!st.rit)}</div>`;
    if (s === 6) return result();
    el.innerHTML = h;
    if (s !== last) { last = s; el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  }

  function recommend() {
    const concerns = CONCERNS[st.area].filter(c => st.con.includes(c[0]));
    const conflicts = FLAGS.filter(f => st.flags.includes(f[0]));
    const rx = s => conflicts.some(f => s.con && f[2].test(s.con));
    const scored = new Map();
    concerns.forEach((c, ci) => c[2].forEach((id, i) => {
      const s = VS.byId(id); if (!s || !VS.vigente(s)) return;
      let sc = 100 - ci * 8 - i * 6;
      if (st.rit === 'prueba') sc += s.pk ? -12 : 6; if (st.rit === 'proceso') sc += s.pk ? 10 : 0;
      if (st.exp === 'nueva' && (s.c === 'Armonización y láser')) sc -= 10;
      const prev = scored.get(id); if (!prev || prev.sc < sc) scored.set(id, { s, sc, why: c[3], concern: c[1] });
    }));
    const all = [...scored.values()].sort((a, b) => b.sc - a.sc);
    return { safe: all.filter(x => !rx(x.s)), held: all.filter(x => rx(x.s)), conflicts };
  }

  function tk(e, p) { try { window.vsTrack && window.vsTrack(e, p); } catch { } }
  function result() {
    const { safe, held, conflicts } = recommend();
    const [main, ...rest] = safe; const alts = rest.slice(0, 2);
    const area = AREAS.find(a => a[0] === st.area)[2];
    const concerns = CONCERNS[st.area].filter(c => st.con.includes(c[0])).map(c => c[1]);
    const flagTxt = conflicts.map(f => f[1]);
    const summary = `Pre-diagnóstico web — Área: ${area}. Interés: ${concerns.join('; ')}. Experiencia: ${{ nueva: 'primera vez', algo: 'ya se ha hecho alguno', rutina: 'tiene rutina' }[st.exp]}. ${flagTxt.length ? 'A tener en cuenta: ' + flagTxt.join('; ') + '.' : 'Sin condiciones por revisar.'}`;
    try { sessionStorage.setItem('vs_diag', JSON.stringify({ summary, ids: [main, ...alts].filter(Boolean).map(x => x.s.id) })); } catch { }
    const mk = (x, big) => `<div class="${big ? 'result-main' : 'card'}">${big ? `<div class="ph"><img src="${VS.img(x.s.f, root)}" alt="${VS.esc(x.s.nc || x.s.n)}"></div><div>` : `<div class="ph"><img src="${VS.img(x.s.f, root)}" alt="${VS.esc(x.s.nc || x.s.n)}" loading="lazy"></div><div class="bd">`}
      ${big ? '<p class="eyebrow">Te sugerimos empezar por</p>' : ''}<h3 ${big ? 'style="font-size:1.5rem"' : ''}>${VS.esc(x.s.n)}</h3>
      <p style="margin:.3rem 0">${big ? `Porque ${x.why}. ` : ''}${VS.esc(x.s.d || '')}</p>
      <div class="meta" style="display:flex;gap:1rem;flex-wrap:wrap;font-size:.88rem"><span>${VS.icon('clock')} ${VS.esc(VS.dur(x.s))}</span></div>${VS.priceHTML(x.s)}
      <div class="row" style="display:flex;gap:.6rem;flex-wrap:wrap;margin-top:.6rem"><button class="linkbtn" data-detail="${x.s.id}" type="button">Ver cuidados y detalle</button></div></div></div>`;
    let h = prog(5).replace('Paso 5 de 5', 'Listo ✓').replace('Tu ritmo', 'Tu orientación');
    h = h.replace(/width:\d+%/, 'width:100%');
    h += `<div class="q"><p class="eyebrow">Tu orientación</p><h2>${main ? 'Esto podría ajustarse a ti' : 'Mejor lo conversamos contigo'}</h2>`;
    if (conflicts.length) h += `<div class="flag"><strong>Gracias por contárnoslo.</strong> Marcaste: ${flagTxt.map(VS.esc).join('; ')}. Algunos tratamientos requieren valoración especial o no son recomendables en tu caso. Filtramos lo que sabemos que puede estar contraindicado, pero <strong>ninguna de estas opciones se confirma sin que una asesora revise tu caso contigo</strong>.</div>`;
    if (main) {
      h += mk(main, true);
      if (alts.length) h += `<h3 style="margin-top:1.4rem">Otras opciones para ti</h3><div class="alt-grid">${alts.map(a => mk(a, false)).join('')}</div>`;
    } else h += `<p class="lead">Con lo que nos contaste, lo más seguro es que una asesora te oriente personalmente. Escríbenos y buscamos juntas la mejor alternativa.</p>`;
    if (held.length) h += `<p class="note" style="margin-top:1rem">Dejamos fuera ${held.length} ${held.length === 1 ? 'opción' : 'opciones'} (${held.slice(0, 3).map(x => VS.esc(x.s.nc || x.s.n)).join(', ')}) porque podrían estar contraindicadas con lo que marcaste. Si quieres, una asesora te explica por qué.</p>`;
    const waBtn = `<a class="btn wa" target="_blank" rel="noopener" href="${VS.waLink(summary + (main ? ' Me interesa: ' + main.s.n + '. ¿Me ayudan a agendar?' : ' ¿Me orientan, por favor?'))}">${VS.icon('wa', 'fill')} Enviar mi pre-diagnóstico por WhatsApp</a>`;
    const bookBtn = main ? `<a class="btn ${conflicts.length ? 'ghost' : ''}" id="goBook" href="${root}reservar/">Agendar mi cita ${VS.icon('arrow')}</a>` : '';
    h += `<div class="cta-row" style="margin-top:1.6rem">${conflicts.length ? waBtn + bookBtn : bookBtn + waBtn}<button class="btn ghost" data-restart type="button">Empezar de nuevo</button></div>
      <p class="note" style="margin-top:1.2rem">Orientación general basada en el catálogo de Valencia Stetic; no es diagnóstico médico. La asesora confirma contigo valor final, duración y condiciones.</p></div>`;
    tk('diag_completo', { area: st.area, item_name: main ? main.s.n : 'asesora' });
    el.innerHTML = h;
    el.querySelector('#goBook')?.addEventListener('click', () => VS.sel.set([main, ...alts.slice(0, 0)].filter(Boolean).map(x => x.s.id)));
    VS.reveal(el); el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  el.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-start]')) { st.step = 1; tk('diag_inicio'); return render(); }
    if (t.closest('[data-restart]')) { Object.assign(st, { step: 1, area: null, con: [], exp: null, flags: [], rit: null }); return render(); }
    if (t.closest('[data-back]')) { st.step = Math.max(0, st.step - 1); return render(); }
    if (t.closest('[data-next]')) { st.step++; tk('diag_paso', { paso: st.step }); return render(); }
    const o = t.closest('.opt'); if (!o) return;
    const k = o.dataset.k, s = st.step;
    if (s === 1) { if (st.area !== k) { st.area = k; st.con = []; } }
    if (s === 2) { const i = st.con.indexOf(k); if (i >= 0) st.con.splice(i, 1); else if (st.con.length < 3) st.con.push(k); else st.con = [...st.con.slice(1), k]; }
    if (s === 3) st.exp = k;
    if (s === 4) { if (k === 'ninguna') st.flags = st.flags.includes('ninguna') ? [] : ['ninguna']; else { st.flags = st.flags.filter(x => x !== 'ninguna'); const i = st.flags.indexOf(k); i >= 0 ? st.flags.splice(i, 1) : st.flags.push(k); } }
    if (s === 5) st.rit = k;
    const pos = o.parentElement.scrollTop; render0();
  });
  // Re-render sin saltos de scroll al marcar opciones
  function render0() {
    const y = scrollY; const f = document.activeElement?.dataset?.k; const keep = st.step; render(); scrollTo(0, y);
    if (f) el.querySelector(`.opt[data-k="${f}"]`)?.focus({ preventScroll: true });
  }
  intro();
})();
