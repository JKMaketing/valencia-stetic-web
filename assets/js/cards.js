/* Tarjetas de servicio + modal de protocolo + selección */
(function () {
  const VS = window.VS, S = window.VS_SERVICIOS, $ = VS.$;
  VS.byId = id => S.find(s => s.id === id);
  const KEY = 'vs_sel';
  VS.sel = {
    get() { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]').filter(VS.byId); } catch { return []; } },
    set(a) { try { sessionStorage.setItem(KEY, JSON.stringify(a)); } catch { } document.dispatchEvent(new CustomEvent('vs:sel')); },
    has(id) { return this.get().includes(id); },
    toggle(id) { const a = this.get(); const i = a.indexOf(id); i >= 0 ? a.splice(i, 1) : a.push(id); this.set(a); return i < 0; }
  };
  VS.priceHTML = s => s.p != null
    ? `<div class="price">${s.pk ? '' : ''}${VS.cop(s.p)}<small>${s.pn ? VS.esc(s.pn.length > 60 ? 'Ver condiciones del paquete' : s.pn) : 'COP por sesión'}</small></div>`
    : `<div class="price">Según valoración<small>${VS.esc(s.pn || 'El equipo te confirma el valor')}</small></div>`;
  VS.card = (s, root = '') => `
  <article class="card rv" data-id="${s.id}">
    <div class="ph"><img src="${VS.img(s.f, root)}" alt="${VS.esc(s.nc || s.n)} en Valencia Stetic, Pereira" loading="lazy" width="400" height="300">
      ${s.c === 'Aniversario' ? '<span class="badge promo">Aniversario</span>' : (s.pk ? '<span class="badge">Paquete</span>' : (s.val ? '<span class="badge">Con valoración</span>' : ''))}</div>
    <div class="bd">
      <h3>${VS.esc(s.n)}</h3>
      <div class="meta"><span>${VS.icon('clock')}${VS.esc(VS.dur(s))}</span><span>${VS.icon('sparkle')}${VS.esc(s.c)}</span></div>
      ${VS.priceHTML(s)}
      <div class="row">
        <button class="linkbtn" data-detail="${s.id}" type="button">Ver detalle</button>
        <button class="btn sm" data-add="${s.id}" type="button" aria-pressed="${VS.sel.has(s.id)}">${VS.sel.has(s.id) ? 'Añadido ✓' : 'Agendar'}</button>
      </div>
    </div>
  </article>`;

  const rows = [['proc', 'Qué incluye en cabina'], ['ind', 'Para quién es'], ['ses', 'Sesiones'], ['res', 'Resultados y duración'], ['cu', 'Cuidados antes y después'], ['pago', 'Forma de pago'], ['ret', 'Retoques']];
  let dlg;
  VS.detail = id => {
    const s = VS.byId(id); if (!s) return;
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'modal'; dlg.setAttribute('aria-labelledby', 'mTitle'); document.body.appendChild(dlg); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); }
    const acc = rows.filter(([k]) => s[k]).map(([k, t], i) => `<details ${i === 0 ? 'open' : ''}><summary>${t}</summary><p>${VS.esc(s[k])}</p></details>`).join('');
    dlg.innerHTML = `
      <div class="mh"><img src="${VS.img(s.f, VS.root)}" alt=""><button class="x" aria-label="Cerrar" type="button">${VS.icon('x')}</button></div>
      <div class="mb">
        <p class="eyebrow">${VS.esc(s.c)}</p><h2 id="mTitle" style="font-size:1.6rem">${VS.esc(s.n)}</h2>
        <p>${VS.esc(s.d || s.inc || '')}</p>
        <div class="meta" style="display:flex;gap:1.2rem;flex-wrap:wrap;margin-bottom:.6rem"><span>${VS.icon('clock')} ${VS.esc(VS.dur(s))}</span>${VS.priceHTML(s)}</div>
        <div class="acc">${acc}</div>
        ${s.al ? `<div class="safety"><strong>Importante:</strong> ${VS.esc(s.al)}</div>` : ''}
        ${s.con ? `<div class="acc"><details><summary>Antes de agendar: contraindicaciones</summary><p>${VS.esc(s.con)}</p><p><em>Si alguna aplica para ti, cuéntanoslo: una asesora revisa tu caso antes de la cita. No es motivo para sentir pena, es para cuidarte.</em></p></details></div>` : ''}
      </div>
      <div class="mf"><a class="btn wa sm" href="${VS.waLink('Hola, quiero información sobre: ' + s.n)}" target="_blank" rel="noopener">${VS.icon('wa', 'fill')} Preguntar por WhatsApp</a>
      <button class="btn sm" data-add="${s.id}" type="button">${VS.sel.has(s.id) ? 'Quitar de mi cita' : 'Agendar este tratamiento'}</button></div>`;
    dlg.querySelector('.x').onclick = () => dlg.close();
    dlg.showModal();
  };
  document.addEventListener('click', e => {
    const d = e.target.closest('[data-detail]'); if (d) { VS.detail(d.dataset.detail); return; }
    const a = e.target.closest('[data-add]');
    if (a) {
      const on = VS.sel.toggle(a.dataset.add);
      document.querySelectorAll(`[data-add="${a.dataset.add}"]`).forEach(b => { if (b.closest('.card')) { b.textContent = on ? 'Añadido ✓' : 'Agendar'; b.setAttribute('aria-pressed', on); } else b.textContent = on ? 'Quitar de mi cita' : 'Agendar este tratamiento'; });
    }
  });

  // Barra de selección (carrito) flotante
  if (/\/reservar\//.test(location.pathname)) return;
  const cart = document.createElement('div'); cart.className = 'cart'; cart.setAttribute('role', 'status');
  document.body.appendChild(cart);
  const draw = () => {
    const a = VS.sel.get();
    cart.classList.toggle('show', a.length > 0);
    cart.innerHTML = a.length ? `<span><strong>${a.length}</strong> ${a.length === 1 ? 'tratamiento' : 'tratamientos'} para tu cita</span><a class="btn sm" href="${VS.root}reservar/">Elegir fecha ${VS.icon('arrow')}</a>` : '';
  };
  document.addEventListener('vs:sel', draw); draw();
})();
