/* Valencia Stetic · núcleo compartido */
(function () {
  'use strict';
  const VS = window.VS = {
    wa: (window.VS_CFG && window.VS_CFG.wa) || '573145301120',            // WhatsApp de atención (confirmar que es la línea con WhatsApp)
    nombre: 'Valencia Stetic',
    direccion: 'Calle 8 #12-59, Pereira',
    horario: { 0: null, 1: ['08:00', '18:00'], 2: ['08:00', '18:00'], 3: ['08:00', '18:00'], 4: ['08:00', '18:00'], 5: ['08:00', '18:00'], 6: ['08:00', '15:00'] },
    cerrados: ['2026-12-25', '2027-01-01', '2027-01-11', '2027-03-22'],
    maps: 'https://www.google.com/maps/dir/?api=1&destination=4.8088651,-75.6854501'
  };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  VS.$ = $; VS.$$ = $$;
  VS.cop = n => n == null ? null : '$' + n.toLocaleString('es-CO');
  VS.waLink = txt => `https://wa.me/${VS.wa}?text=${encodeURIComponent(txt)}`;
  VS.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  VS.icon = (n, cls = '') => `<svg class="ico ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  VS.dur = s => s.mt ? (s.mt.length > 28 ? mins(s.m) : s.mt) : mins(s.m);
  function mins(m) { const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h} h ${r} min` : `${h} h`) : `${m} min`; }
  VS.img = (f, root) => /^(https?:)?\/\//.test(f) ? f : `${window.VS_ASSETS || ((root || '') + 'assets/')}img/${f}.webp`;
  VS.vigente = s => !s.vig || new Date(s.vig + 'T23:59:59-05:00') >= new Date();
  VS.root = document.documentElement.dataset.root || '';

  // Hora de Colombia
  VS.ahoraCO = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Bogota' }));
  VS.iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  VS.estado = () => {
    const n = VS.ahoraCO(), h = VS.horario[n.getDay()];
    const hm = n.getHours() * 60 + n.getMinutes();
    const f = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
    const fmt = t => { let [a, b] = t.split(':').map(Number); const ap = a >= 12 ? 'p. m.' : 'a. m.'; a = a % 12 || 12; return `${a}:${String(b).padStart(2, '0')} ${ap}`; };
    if (h && !VS.cerrados.includes(VS.iso(n)) && hm >= f(h[0]) && hm < f(h[1])) return { open: true, txt: `Abierto ahora · cerramos a las ${fmt(h[1])}` };
    return { open: false, txt: 'Cerrado ahora · agenda y te confirmamos por WhatsApp' };
  };

  // Header / menú
  const hdr = $('#hdr'), burger = $('#burger'), menu = $('#menu');
  addEventListener('scroll', () => hdr && hdr.classList.toggle('scrolled', scrollY > 8), { passive: true });
  if (burger) {
    burger.addEventListener('click', () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Cerrar menú' : 'Abrir menú'); });
    menu.addEventListener('click', e => { if (e.target.closest('a')) { menu.classList.remove('open'); burger.setAttribute('aria-expanded', false); } });
  }
  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
  const ot = $('#openText'); if (ot) ot.textContent = VS.estado().open ? 'Abierto ahora' : 'Atención con cita';
  $$('[data-open]').forEach(el => { const e = VS.estado(); el.classList.toggle('closed', !e.open); el.innerHTML = `<i></i>${e.txt}`; });

  // Barra pegajosa móvil
  const sticky = $('#sticky');
  if (sticky) addEventListener('scroll', () => sticky.classList.toggle('show', scrollY > 500), { passive: true });

  // Reveal on scroll
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' }) : null;
  VS.reveal = (root = document) => $$('.rv:not(.in)', root).forEach((el, i) => { if (io) io.observe(el); else el.classList.add('in'); });
  VS.reveal();

  // Contadores
  const cio = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    const el = e.target, to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suf || '';
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { el.textContent = to.toFixed(dec).replace('.', ',') + suf; return; }
    const t0 = performance.now();
    (function tick(t) { const p = Math.min((t - t0) / 1400, 1), v = to * (1 - Math.pow(1 - p, 3)); el.textContent = v.toFixed(dec).replace('.', ',') + suf; if (p < 1) requestAnimationFrame(tick); })(t0);
  }), { threshold: .6 }) : null;
  $$('[data-count]').forEach(el => cio && cio.observe(el));

  // Carruseles con flechas
  $$('[data-rail]').forEach(w => {
    const r = $('.rail', w);
    $$('[data-dir]', w).forEach(b => b.addEventListener('click', () => r.scrollBy({ left: +b.dataset.dir * (r.clientWidth * .8), behavior: 'smooth' })));
    // Arrastrar con mouse (slide) + puntos indicadores
    let down = false, sx = 0, sl = 0, moved = false;
    r.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = r.scrollLeft; });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; r.classList.add('drag'); } r.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { if (!down) return; down = false; r.classList.remove('drag'); });
    r.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    const dots = document.createElement('div'); dots.className = 'dots'; dots.setAttribute('aria-hidden', 'true'); r.after(dots);
    const upd = () => { const n = r.children.length; if (!n) return; const max = r.scrollWidth - r.clientWidth, k = Math.min(n, 6); dots.innerHTML = Array.from({ length: k }, (_, i) => `<i class="${i === Math.round((max ? r.scrollLeft / max : 0) * (k - 1)) ? 'on' : ''}"></i>`).join(''); };
    r.addEventListener('scroll', upd, { passive: true }); new MutationObserver(upd).observe(r, { childList: true }); upd();
  });

  // Enlaces WA con mensaje
  $$('[data-wa-msg]').forEach(a => a.href = VS.waLink(a.dataset.waMsg));
})();
