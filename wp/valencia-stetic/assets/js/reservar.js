(function () {
  const VS = window.VS, $ = VS.$, S = window.VS_SERVICIOS.filter(VS.vigente), root = VS.root;
  // Servicios desde ?s=
  const qs = new URLSearchParams(location.search).get('s');
  if (qs) VS.sel.set([...new Set([...VS.sel.get(), ...qs.split(',')])].filter(VS.byId));
  const API = String(window.VS_API || '').replace(/\/+$/, ''), LIVE = !!API;
  const AGENDA = String(window.VS_AGENDA || ''); // Google Calendar (solo lectura): oculta horarios ocupados, no confirma citas
  let day = null, slot = null, filt = '', liveDays = null, liveSlots = [], busy = null;
  const tk = (e, p) => { try { window.vsTrack && window.vsTrack(e, p); } catch { } };
  const valor = () => VS.sel.get().map(VS.byId).reduce((a, s) => a + (s.p || 0), 0) || undefined;
  const stepEls = ['#st1', '#st2', '#form'].map(x => $(x));
  function step(n) {
    stepEls.forEach((el, i) => { el.hidden = i !== n - 1; });
    [...$('#stepsBar').children].forEach((li, i) => { li.className = i === n - 1 ? 'on' : i < n - 1 ? 'ok' : ''; });
    $('#flow').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (n === 2) loadDays(); if (n === 3) drawChosen();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-back]'); if (b) step(+b.dataset.back); });
  const apiGet = async path => { const r = await fetch(API + path); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Error'); return r.json(); };
  const idsQ = () => encodeURIComponent(VS.sel.get().join(','));
  async function loadDays() {
    const note = $('#liveNote');
    if (!LIVE && AGENDA) {
      note.className = 'live'; note.innerHTML = '<i></i> Horarios según nuestra agenda · una asesora confirma tu cita'; $('#days').innerHTML = '<p style="font-size:.9rem">Buscando días disponibles…</p>';
      try { const r = await fetch(AGENDA, { cache: 'no-store' }); const j = await r.json(); busy = j && j.ok ? j : null; } catch { busy = null; }
      if (!busy) { note.className = 'live off'; note.textContent = 'Horarios sugeridos · una asesora confirma tu cita'; }
      drawDays(); return;
    }
    if (!LIVE) { note.className = 'live off'; note.innerHTML = 'Horarios sugeridos · una asesora confirma tu cita'; drawDays(); return; }
    note.className = 'live'; note.innerHTML = '<i></i> Disponibilidad en tiempo real'; $('#days').innerHTML = '<p style="font-size:.9rem">Buscando días disponibles…</p>';
    try { const r = await apiGet('/api/publico/disponibilidad?servicios=' + idsQ()); liveDays = new Map(r.dias.map(d => [d.fecha, d.cupos])); drawDays(); if (!r.dias.length) $('#slotsBox').innerHTML = '<p>No hay horarios libres en los próximos días. <a href="' + VS.waLink('Hola, quiero agendar y no veo horarios disponibles.') + '">Escríbenos por WhatsApp</a> y lo resolvemos.</p>'; }
    catch (err) { liveDays = null; note.className = 'live off'; note.textContent = 'Sin conexión con la agenda · horarios sugeridos'; drawDays(); }
  }
  async function loadSlots(iso) {
    const box = $('#slotsBox');
    if (!LIVE || !liveDays) { drawSlots(); return; }
    box.innerHTML = '<div class="slots loading"><span class="slot">…</span><span class="slot">…</span><span class="slot">…</span></div>';
    try { const r = await apiGet('/api/publico/disponibilidad?servicios=' + idsQ() + '&fecha=' + iso); liveSlots = r.horas.map(h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; }); }
    catch { liveSlots = []; }
    drawSlots();
  }
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const DOW = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

  // 1. Picker agrupado
  const picker = $('#picker');
  function drawPicker() {
    const cats = [...new Set(S.map(s => s.c))]; const sel = VS.sel.get();
    picker.innerHTML = cats.map(c => {
      const l = S.filter(s => s.c === c && (!filt || norm(s.n + ' ' + c).includes(filt)));
      return l.length ? `<details ${filt || l.some(s => sel.includes(s.id)) ? 'open' : ''}><summary style="padding:.6rem;font-weight:600;color:var(--deep);cursor:pointer">${VS.esc(c)}</summary>${l.map(s => `<label><input type="checkbox" value="${s.id}" ${sel.includes(s.id) ? 'checked' : ''}><span>${VS.esc(s.n)} <small style="opacity:.75">· ${s.p != null ? VS.cop(s.p) : 'según valoración'}</small></span></label>`).join('')}</details>` : '';
    }).join('') || '<p style="padding:1rem">Sin resultados.</p>';
  }
  picker.addEventListener('change', e => { if (e.target.type === 'checkbox') { const a = VS.sel.get(); const i = a.indexOf(e.target.value); i >= 0 ? a.splice(i, 1) : a.push(e.target.value); VS.sel.set(a); } });
  $('#bq').addEventListener('input', e => { filt = norm(e.target.value.trim()); drawPicker(); });

  // 2. Días y horarios
  const ahora = VS.ahoraCO();
  const days = [];
  for (let i = 0, d = new Date(ahora); days.length < 14 && i < 40; i++, d = new Date(d.getTime() + 864e5)) days.push(new Date(d));
  const open = d => VS.horario[d.getDay()] && !VS.cerrados.includes(VS.iso(d));
  const totalMin = () => Math.max(30, VS.sel.get().map(VS.byId).reduce((a, s) => a + (s.m || 30), 0));
  function slotsFor(d) {
    const h = VS.horario[d.getDay()]; if (!h) return [];
    const toM = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
    const out = [], end = toM(h[1]), dur = totalMin(), nowM = ahora.getHours() * 60 + ahora.getMinutes();
    const same = VS.iso(d) === VS.iso(ahora);
    const b = (busy && busy.dias && busy.dias[VS.iso(d)]) || [], cap = busy ? busy.cap : 3;
    if (b.some(x => x[2])) return []; // día bloqueado (evento de todo el día en el calendario)
    for (let m = toM(h[0]); m + Math.min(dur, 120) <= end; m += 30) {
      if (same && m < nowM + 120) continue;
      if (busy) { // máximo de citas simultáneas dentro de la franja [m, m+dur)
        const e = Math.min(m + dur, end), pts = [m, ...b.map(x => x[0]).filter(t => t > m && t < e)];
        if (pts.some(t => b.filter(x => x[0] <= t && t < x[1]).length >= cap)) continue;
      }
      out.push(m);
    }
    return out;
  }
  const fmt = m => { let h = Math.floor(m / 60), mm = m % 60; const ap = h >= 12 ? 'p. m.' : 'a. m.'; h = h % 12 || 12; return `${h}:${String(mm).padStart(2, '0')} ${ap}`; };
  function drawDays() {
    $('#days').innerHTML = days.map(d => {
      const iso = VS.iso(d), ok = liveDays ? liveDays.has(iso) : (open(d) && slotsFor(d).length > 0);
      return `<button type="button" class="day" data-d="${iso}" ${ok ? '' : 'disabled'} aria-pressed="${day === iso}" aria-label="${d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}${ok ? '' : ' (sin horarios)'}">${DOW[d.getDay()]}<b>${d.getDate()}</b>${d.toLocaleDateString('es-CO', { month: 'short' })}</button>`;
    }).join('');
  }
  function drawSlots() {
    const box = $('#slotsBox'); if (!day) return;
    const d = days.find(x => VS.iso(x) === day); const l = (LIVE && liveDays) ? liveSlots : slotsFor(d);
    box.innerHTML = `<p style="font-size:.9rem;margin:.2rem 0 .8rem">Horarios ${(LIVE && liveDays) || busy ? 'libres' : 'sugeridos'} para <strong>${d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}</strong>.${LIVE && liveDays ? '' : busy ? ' Tu cita queda confirmada cuando la asesora te responda por WhatsApp.' : ' La asesora confirma disponibilidad real.'}</p><div class="slots" role="group" aria-label="Elige una hora">${l.length ? '' : '<p>Ya no quedan horarios este día. Prueba otro.</p>'}${l.map(m => `<button type="button" class="slot" data-m="${m}" aria-pressed="${slot === m}">${fmt(m)}</button>`).join('')}</div>`;
  }
  $('#days').addEventListener('click', e => { const b = e.target.closest('.day'); if (!b) return; day = b.dataset.d; slot = null; drawDays(); loadSlots(day); drawSum(); });
  $('#slotsBox').addEventListener('click', e => { const b = e.target.closest('.slot'); if (!b) return; slot = +b.dataset.m; tk('agenda_horario', { hora: fmt(slot) }); drawSlots(); drawSum(); setTimeout(() => step(3), 280); });

  $('#go2').addEventListener('click', () => { if (!VS.sel.get().length) { $('#e-sel').textContent = 'Elige al menos un tratamiento para ver horarios.'; return; } $('#e-sel').textContent = ''; tk('agenda_inicio', { value: valor(), servicios: VS.sel.get().length }); step(2); });
  function drawChosen() { const d = days.find(x => VS.iso(x) === day); $('#chosen').innerHTML = `<strong>${VS.sel.get().map(VS.byId).map(s => VS.esc(s.nc || s.n)).join(' + ')}</strong><br>${d ? d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }) : ''} · ${slot != null ? fmt(slot) : ''}`;
    $('#sendTxt').textContent = LIVE ? 'Confirmar mi cita' : 'Confirmar por WhatsApp'; $('#sendNote').textContent = LIVE ? 'Tu cita queda reservada al instante y te enviamos la confirmación por WhatsApp.' : 'Se abrirá WhatsApp con tu mensaje listo. Tu cita queda confirmada cuando la asesora te responda.'; }

  // Resumen
  const sumEl = $('#sum');
  function drawSum() {
    const items = VS.sel.get().map(VS.byId); const tot = items.reduce((a, s) => a + (s.p || 0), 0); const varp = items.some(s => s.p == null);
    const d = day && days.find(x => VS.iso(x) === day);
    sumEl.innerHTML = (items.length ? items.map(s => `<div class="sum-item"><img src="${VS.img(s.f, root)}" alt=""><div><b>${VS.esc(s.nc || s.n)}</b><small>${VS.esc(VS.dur(s))} · ${s.p != null ? VS.cop(s.p) : 'según valoración'}</small></div><button type="button" data-rm="${s.id}" aria-label="Quitar ${VS.esc(s.nc || s.n)}">×</button></div>`).join('') +
      `<p style="margin:1rem 0 .2rem;font-size:.9rem"><strong>Duración aprox.:</strong> ${Math.floor(totalMin() / 60) ? Math.floor(totalMin() / 60) + ' h ' : ''}${totalMin() % 60 ? totalMin() % 60 + ' min' : ''}</p><p style="margin:0;font-size:.9rem"><strong>Valor estimado:</strong> ${tot ? VS.cop(tot) : '—'}${varp ? ' + valoración' : ''}</p>`
      : `<p>Aún no has elegido tratamientos. Selecciónalos en el paso 1 o explora el <a href="${root}servicios/">catálogo</a>.</p>`) +
      `<hr style="border:0;border-top:1px solid var(--line);margin:1rem 0"><p style="margin:0;font-size:.9rem"><strong>Fecha:</strong> ${d ? d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }) : 'por elegir'}<br><strong>Hora:</strong> ${slot != null ? fmt(slot) : 'por elegir'}</p>`;
  }
  sumEl.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) VS.sel.set(VS.sel.get().filter(x => x !== b.dataset.rm)); });
  document.addEventListener('vs:sel', () => { drawPicker(); day = null; slot = null; liveDays = null; $('#slotsBox').innerHTML = '<p style="font-size:.9rem">Elige un día para ver los horarios.</p>'; drawSum(); });

  // Envío
  const err = (id, m) => { $('#e-' + id).textContent = m || ''; };
  $('#form').addEventListener('submit', async e => {
    e.preventDefault();
    const nombre = $('#nombre').value.trim(), tel = $('#tel').value.replace(/\D/g, '').replace(/^57/, ''), ok = $('#ok').checked;
    let bad = false;
    err('nombre', nombre.length < 3 ? (bad = true, 'Escribe tu nombre y apellido.') : '');
    err('tel', !/^3\d{9}$/.test(tel) ? (bad = true, 'Escribe un celular colombiano de 10 dígitos (ej. 3145301120).') : '');
    err('ok', !ok ? (bad = true, 'Necesitamos tu autorización para contactarte.') : '');
    if (bad) { (document.querySelector('.err:not(:empty)')?.previousElementSibling)?.focus?.(); return; }
    const items = VS.sel.get().map(VS.byId); const d = days.find(x => VS.iso(x) === day);
    const nota = $('#nota').value.trim();
    let diag = ''; try { diag = (JSON.parse(sessionStorage.getItem('vs_diag') || '{}').summary || ''); } catch { }
    const fechaTxt = d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
    const btn = $('#send'); btn.disabled = true; $('#e-form').textContent = '';
    if (LIVE) {
      try {
        const r = await fetch(API + '/api/publico/citas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
          servicios: items.map(s => s.id), inicio: `${day}T${String(Math.floor(slot / 60)).padStart(2, '0')}:${String(slot % 60).padStart(2, '0')}`,
          nombre, pais: '57', telefono: tel, notas: [nota, diag].filter(Boolean).join(' · ').slice(0, 300), acepto: true, sitio: '', ref: { src: 'web-nueva', utm_source: new URLSearchParams(location.search).get('utm_source') || undefined } }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
          $('#e-form').textContent = j.error || 'No pudimos reservar. Inténtalo de nuevo.';
          if (r.status === 409) { step(2); if (day) loadSlots(day); }
          btn.disabled = false; return;
        }
        done(nombre, items, d, j.whatsapp || VS.waLink(j.whatsapp_texto || ''), { codigo: j.codigo, revisar: j.revisar, live: true, gestion: j.enlace_gestion ? API + j.enlace_gestion : null });
        return;
      } catch { $('#e-form').textContent = 'Sin conexión con la agenda. Te dejamos pedir tu cita por WhatsApp.'; }
    }
    const msg = `Hola Valencia Stetic 👋 Soy ${nombre}. Quiero agendar:\n${items.map(s => `• ${s.n}${s.p != null ? ' (' + VS.cop(s.p) + ')' : ' (según valoración)'}`).join('\n')}\n\n📅 Prefiero: ${fechaTxt} a las ${fmt(slot)}\n📱 Mi WhatsApp: ${tel}${nota ? '\n📝 Nota: ' + nota : ''}${diag ? '\n\n' + diag : ''}\n\n¿Me confirman disponibilidad, por favor? Gracias 💙`;
    const link = VS.waLink(msg);
    done(nombre, items, d, link, { live: false });
    window.open(link, '_blank', 'noopener');
  });

  function ics(items, d) {
    const p = n => String(n).padStart(2, '0'), start = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(Math.floor(slot / 60))}${p(slot % 60)}00`;
    const e = slot + totalMin(), end = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(Math.floor(e / 60))}${p(e % 60)}00`;
    const t = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Valencia Stetic//ES\r\nBEGIN:VEVENT\r\nUID:${Date.now()}@valenciastetic\r\nDTSTAMP:${start}\r\nDTSTART;TZID=America/Bogota:${start}\r\nDTEND;TZID=America/Bogota:${end}\r\nSUMMARY:Valencia Stetic\r\nLOCATION:Calle 8 #12-59\\, Pereira\r\nDESCRIPTION:${items.map(s => s.nc || s.n).join(' + ')}. Cita por confirmar con la asesora por WhatsApp.\r\nEND:VEVENT\r\nEND:VCALENDAR`;
    return URL.createObjectURL(new Blob([t], { type: 'text/calendar' }));
  }
  function done(nombre, items, d, link, x = {}) {
    tk('agenda_enviada', { value: valor(), item_name: items.map(s => s.nc || s.n).join(' + '), modo: x.live ? 'directa' : 'whatsapp' });
    $('#bookRoot').hidden = true; const box = $('#doneBox'); box.hidden = false;
    box.innerHTML = `<div class="panel done" style="max-width:640px;margin:0 auto"><div class="big">${VS.icon('check')}</div>
      <h2>¡Listo, ${VS.esc(nombre)}!</h2>${x.live ? `<p><strong>Tu cita quedó reservada.</strong> Código <b>${VS.esc(x.codigo || '')}</b>. Te enviamos la confirmación por WhatsApp.${x.revisar ? ' Una asesora revisará tu caso antes de tu visita.' : ''}</p>` : '<p>Tu solicitud está lista. Si WhatsApp no se abrió, toca el botón. <strong>Tu cita queda confirmada cuando la asesora te responda.</strong></p>'}
      <p style="background:var(--soft);padding:1rem;border-radius:16px"><strong>${items.map(s => VS.esc(s.nc || s.n)).join(' + ')}</strong><br>${d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })} · ${fmt(slot)}<br><small>Calle 8 #12-59, Pereira · llega 10 minutos antes</small></p>
      <div class="cta-row" style="justify-content:center"><a class="btn wa" href="${link}" target="_blank" rel="noopener">${VS.icon('wa', 'fill')} ${x.live ? 'Abrir chat en WhatsApp' : 'Abrir WhatsApp'}</a>${x.gestion ? `<a class="btn ghost" href="${x.gestion}">Ver o cambiar mi cita</a>` : ''}<a class="btn ghost" href="${ics(items, d)}" download="cita-valencia-stetic.ics">Añadir al calendario</a></div>
      ${items.some(s => s.cu || s.al) ? `<div class="acc" style="text-align:left;margin-top:1.4rem"><h3>Para que tu cita salga mejor</h3>${items.filter(s => s.cu || s.al).map(s => `<details><summary>${VS.esc(s.nc || s.n)}</summary><p>${VS.esc(s.al || '')} ${VS.esc(s.cu || '')}</p></details>`).join('')}</div>` : ''}
      <p style="margin-top:1.2rem"><a href="${root}">Volver al inicio</a></p></div>`;
    scrollTo({ top: 0 }); confetti();
  }
  function confetti() {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
    const x = c.getContext('2d'), cols = ['#00B7E6', '#7DD3F2', '#ffe9d6', '#fff', '#0E3442'];
    const P = Array.from({ length: 110 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5, r: 4 + Math.random() * 6, v: 2 + Math.random() * 3.5, s: Math.random() * 2 - 1, c: cols[Math.random() * cols.length | 0], a: Math.random() * 6 }));
    let f = 0; (function t() { x.clearRect(0, 0, c.width, c.height); P.forEach(p => { p.y += p.v; p.x += p.s + Math.sin(p.a += .05); x.fillStyle = p.c; x.fillRect(p.x, p.y, p.r, p.r * .6); }); if (++f < 200) requestAnimationFrame(t); else c.remove(); })();
  }
  drawPicker(); drawSum();
  if (!LIVE) $('#modeLead').textContent = 'Elige tu tratamiento y tu horario preferido. Una asesora te confirma por WhatsApp.';
  if (VS.sel.get().length && new URLSearchParams(location.search).get('s')) step(2);
})();
