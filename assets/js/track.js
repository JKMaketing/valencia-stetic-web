/* Valencia Stetic · medición de acciones (Google Analytics/Ads + Meta).
   Solo se carga cuando hay IDs en Ajustes. Expone window.vsTrack(evento, datos). */
(function () {
  'use strict';
  var C = window.VS_TRACK || {};
  if (!C.gtm && !C.ga && !C.aw && !C.meta) return;

  // evento interno → nombre en Google (ga), evento estándar de Meta (fb, std=true) o personalizado, y conversión de Ads
  var MAP = {
    whatsapp:        { ga: 'click_whatsapp',        fb: 'Contact', std: 1, ads: 'whatsapp' },
    telefono:        { ga: 'click_phone',           fb: 'Contact', std: 1 },
    mapa:            { ga: 'click_maps',            fb: 'FindLocation', std: 1 },
    redes:           { ga: 'click_social' },
    ir_agendar:      { ga: 'click_agendar' },
    ver_servicio:    { ga: 'view_item',             fb: 'ViewContent', std: 1 },
    servicio_add:    { ga: 'add_to_cart',           fb: 'AddToCart', std: 1 },
    agenda_inicio:   { ga: 'begin_checkout',        fb: 'InitiateCheckout', std: 1 },
    agenda_horario:  { ga: 'select_slot' },
    agenda_enviada:  { ga: 'schedule_appointment',  fb: 'Schedule', std: 1, ads: 'agenda' },
    diag_inicio:     { ga: 'diagnostico_inicio',    fb: 'DiagnosticoInicio' },
    diag_paso:       { ga: 'diagnostico_paso' },
    diag_completo:   { ga: 'generate_lead',         fb: 'Lead', std: 1, ads: 'diagnostico' },
    faq:             { ga: 'faq_open' },
    lectura_50:      { ga: 'scroll_50' },
    visita_activa:   { ga: 'engaged_30s' }
  };

  function track(ev, p) {
    var m = MAP[ev]; if (!m) return;
    p = p || {};
    var cur = p.value != null ? 'COP' : undefined;
    try {
      if (C.gtm) {
        // Con Tag Manager: se empuja el evento al dataLayer y el contenedor lo envía a GA4 (y a Ads cuando exista)
        var dl = { event: m.ga, page_path: location.pathname };
        for (var q in p) dl[q] = p[q];
        if (cur) dl.currency = cur;
        (window.dataLayer = window.dataLayer || []).push(dl);
      } else if (window.gtag && (C.ga || C.aw)) {
        var g = { page_path: location.pathname };
        for (var k in p) g[k] = p[k];
        if (cur) g.currency = cur;
        window.gtag('event', m.ga, g);
        var lab = m.ads && C.awl && C.awl[m.ads];
        if (C.aw && lab) {
          var cv = { send_to: C.aw + '/' + lab };
          if (p.value != null) { cv.value = p.value; cv.currency = 'COP'; }
          window.gtag('event', 'conversion', cv);
        }
      }
      if (window.fbq && C.meta && m.fb) {
        var d = {};
        if (p.item_name || p.ubicacion) d.content_name = p.item_name || p.ubicacion;
        if (p.value != null) { d.value = p.value; d.currency = 'COP'; }
        window.fbq(m.std ? 'track' : 'trackCustom', m.fb, d);
      }
    } catch (e) { /* la medición nunca debe romper la web */ }
  }
  window.vsTrack = track;

  // Zona de la página donde ocurrió el clic
  function zona(el) {
    var s = el.closest('[data-loc]'); if (s) return s.getAttribute('data-loc');
    if (el.closest('#sticky')) return 'barra_movil';
    if (el.closest('header')) return 'encabezado';
    if (el.closest('footer')) return 'pie';
    var sec = el.closest('section[id]'); if (sec) return sec.id;
    var p = location.pathname.replace(/^\/|\/$/g, '');
    return p || 'inicio';
  }

  // Clics (delegado: sirve también para botones creados luego por JavaScript)
  document.addEventListener('click', function (e) {
    var t = e.target;
    var a = t.closest && t.closest('a[href]');
    if (a) {
      var h = a.getAttribute('href') || '';
      if (/wa\.me|api\.whatsapp\.com/.test(h)) return track('whatsapp', { ubicacion: zona(a), pagina: location.pathname });
      if (/^tel:/.test(h)) return track('telefono', { ubicacion: zona(a) });
      if (/google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|waze\.com/.test(h)) return track('mapa', { ubicacion: zona(a) });
      if (/instagram\.com|facebook\.com|tiktok\.com|youtube\.com/.test(h)) return track('redes', { red: (h.match(/(instagram|facebook|tiktok|youtube)/) || [])[1], ubicacion: zona(a) });
      if (/\/reservar\/?(\?|#|$)/.test(h)) return track('ir_agendar', { ubicacion: zona(a) });
    }
    var d = t.closest && t.closest('[data-detail]');
    if (d) {
      var card = d.closest('.card, .result-main'); var n = card && card.querySelector('h3');
      track('ver_servicio', { item_name: n ? n.textContent.trim() : d.getAttribute('data-detail') });
    }
  }, true);

  // Preguntas frecuentes
  document.addEventListener('toggle', function (e) {
    var el = e.target;
    if (el && el.tagName === 'DETAILS' && el.open && el.closest('.acc')) {
      var s = el.querySelector('summary');
      track('faq', { pregunta: s ? s.textContent.trim().slice(0, 100) : '' });
    }
  }, true);

  // Tratamientos añadidos a la cita (desde el catálogo, el pre-diagnóstico o la página de agendar)
  var prev = [];
  function cur() { try { return window.VS && window.VS.sel ? window.VS.sel.get().slice() : []; } catch (x) { return []; } }
  prev = cur();
  document.addEventListener('vs:sel', function () {
    var now = cur();
    now.filter(function (id) { return prev.indexOf(id) < 0; }).forEach(function (id) {
      var s = window.VS.byId && window.VS.byId(id);
      track('servicio_add', { item_name: s ? (s.nc || s.n) : id, value: s && s.p != null ? s.p : undefined });
    });
    prev = now;
  });

  // Lectura profunda y visita activa (una vez por página)
  var done50 = false;
  addEventListener('scroll', function () {
    if (done50) return;
    var h = document.documentElement;
    if ((scrollY + innerHeight) / h.scrollHeight >= 0.5) { done50 = true; track('lectura_50'); }
  }, { passive: true });
  setTimeout(function () { if (!document.hidden) track('visita_activa'); }, 30000);
  // ───────── Aviso de cookies (consentimiento) ─────────
  // Hasta que la persona acepte, Google y Meta quedan en modo restringido y no registran datos.
  var KEY = 'vs_consent';
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setConsent(ok) {
    try { localStorage.setItem(KEY, ok ? 'granted' : 'denied'); } catch (e) { }
    var v = ok ? 'granted' : 'denied';
    if (window.gtag) window.gtag('consent', 'update', { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
    if (window.fbq) window.fbq('consent', ok ? 'grant' : 'revoke');
  }
  var css = document.createElement('style');
  css.textContent = '.vs-ck{position:fixed;z-index:9999;left:1rem;right:1rem;bottom:1rem;max-width:560px;margin:0 auto;background:#fff;color:#0E3442;border:1px solid #d6e6ee;border-radius:20px;box-shadow:0 18px 50px rgba(14,52,66,.22);padding:1.1rem 1.2rem;font:400 .9rem/1.5 Poppins,system-ui,sans-serif}'
    + '.vs-ck p{margin:0 0 .8rem}.vs-ck a{color:#0E3442;text-decoration:underline}.vs-ck div{display:flex;gap:.6rem;flex-wrap:wrap}'
    + '.vs-ck button{flex:1 1 140px;min-height:44px;border-radius:999px;border:1.5px solid #0E3442;background:#fff;color:#0E3442;font:600 .9rem Poppins,system-ui,sans-serif;cursor:pointer}'
    + '.vs-ck button.ok{background:#0E3442;color:#fff}.vs-ck button:focus-visible{outline:3px solid #00B7E6;outline-offset:2px}'
    + '.vs-ck-link{background:none;border:0;padding:0;color:inherit;text-decoration:underline;cursor:pointer;font:inherit}';
  document.head.appendChild(css);
  function banner() {
    if (document.getElementById('vsCk')) return;
    var b = document.createElement('div'); b.id = 'vsCk'; b.className = 'vs-ck'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Aviso de cookies');
    var root = (document.documentElement.dataset.root || '');
    b.innerHTML = '<p>Usamos cookies de medición y publicidad (Google y Meta) para saber qué te resulta útil y mostrarte nuestros anuncios. Tú decides. <a href="' + root + 'politica-de-privacidad/">Más información</a></p><div><button type="button" class="no">Rechazar</button><button type="button" class="ok">Aceptar</button></div>';
    b.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      setConsent(t.classList.contains('ok')); b.remove();
    });
    document.body.appendChild(b);
  }
  function footLink() {
    var f = document.querySelector('footer'); if (!f || document.getElementById('vsCkLink')) return;
    var p = document.createElement('p'); p.style.cssText = 'margin:.6rem 0 0;font-size:.8rem;text-align:center';
    p.innerHTML = '<button type="button" class="vs-ck-link" id="vsCkLink">Cookies</button>';
    p.firstChild.addEventListener('click', banner); f.appendChild(p);
  }
  function init() { footLink(); if (!stored()) banner(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
