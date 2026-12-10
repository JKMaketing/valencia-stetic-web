(function () {
  const VS = window.VS, $ = VS.$, S = window.VS_SERVICIOS;
  const root = VS.root;
  const INTENTS = [
    ['piel', 'face', 'Piel luminosa', ['facial', 'limpieza_luxury', 'porcelanizacion', 'hollywood_peel']],
    ['manchas', 'drop', 'Manchas y acné', ['peeling_quimico', 'dermapen', 'hollywood_peel', 'zona_negris_ambas']],
    ['firmeza', 'sparkle', 'Firmeza y líneas', ['tensamax_facial', 'prp', 'radiofrecuencia_fraccionada', 'botox_1zona']],
    ['depilar', 'zap', 'Depilarme', ['laser', 'laser_bikini', 'laser_pierna', 'cera_pierna']],
    ['relax', 'leaf', 'Relajarme', ['masaje', 'spa_capilar', 'masaje_basico', 'terapia_gold']],
    ['cuerpo', 'body', 'Moldear y reducir', ['reductor_intensivo', 'celulitis_pefe', 'body_detox', 'carboxiterapia']],
    ['mirada', 'eye', 'Cejas y pestañas', ['lifting', 'laminado_cejas', 'extension_pestanas', 'micropigmentacion']],
    ['postop', 'bandage', 'Post-operatorio', ['postop', 'postop20', 'body_detox', 'masaje_terapeutico']]
  ];
  const box = $('#intents'), mini = $('#mini');
  box.innerHTML = INTENTS.map(([k, ic, t]) => `<button class="intent" type="button" data-k="${k}" aria-pressed="false">${VS.icon(ic)}<span>${t}</span></button>`).join('');
  const show = k => {
    const it = INTENTS.find(i => i[0] === k); if (!it) return;
    box.querySelectorAll('.intent').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
    mini.innerHTML = it[3].map(VS.byId).filter(Boolean).map(s => VS.card(s, root)).join('');
    VS.reveal(mini);
    mini.querySelectorAll('.rv').forEach(e => e.classList.add('in'));
  };
  box.addEventListener('click', e => { const b = e.target.closest('.intent'); if (b) show(b.dataset.k); });
  show('piel');

  $('#featured').innerHTML = ['facial', 'limpieza_luxury', 'hollywood_peel', 'prp', 'laser', 'masaje', 'spa_capilar', 'lifting', 'reductor_intensivo', 'botox_1zona'].map(VS.byId).filter(Boolean).map(s => VS.card(s, root)).join('');
  VS.reveal();

  const names = ['Limpieza facial', 'Hydrafacial', 'Depilación láser diodo', 'Masaje relajante', 'Spa capilar coreano', 'Lifting de pestañas', 'Hollywood Peel', 'Plasma rico en plaquetas', 'Dermapen', 'Post-operatorio', 'Micropigmentación de cejas', 'Terapia Gold en pareja', 'Tensamax', 'Sueroterapia'];
  const m = $('#mq'); m.innerHTML = [...names, ...names].map(n => `<span>${n}</span>`).join('');

  // Aniversario: solo se muestra mientras esté vigente
  const promos = S.filter(s => s.c === 'Aniversario' && VS.vigente(s));
  if (promos.length) {
    $('#aniversario').hidden = false;
    $('#promoList').innerHTML = promos.map(s => `<a href="${root}reservar/?s=${s.id}"><span>${VS.esc(s.nc || s.n)}</span><strong>${VS.cop(s.p)}</strong></a>`).join('');
    const f = new Date(promos[0].vig + 'T12:00:00'); $('#promoHasta').textContent = f.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' });
  }
})();
