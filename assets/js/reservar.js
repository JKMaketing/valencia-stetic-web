(function () {
  const VS = window.VS, $ = VS.$, S = window.VS_SERVICIOS.filter(VS.vigente), root = VS.root;
  // Servicios desde ?s=
  const qs = new URLSearchParams(location.search).get('s');
  if (qs) VS.sel.set([...new Set([...VS.sel.get(), ...qs.split(',')])].filter(VS.byId));
  let day = null, slot = null, filt = '';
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
    for (let m = toM(h[0]); m + Math.min(dur, 120) <= end; m += 30) { if (same && m < nowM + 120) continue; out.push(m); }
    return out;
  }
  const fmt = m => { let h = Math.floor(m / 60), mm = m % 60; const ap = h >= 12 ? 'p. m.' : 'a. m.'; h = h % 12 || 12; return `${h}:${String(mm).padStart(2, '0')} ${ap}`; };
  function drawDays() {
    $('#days').innerHTML = days.map(d => {
      const iso = VS.iso(d), ok = open(d) && slotsFor(d).length > 0;
      return `<button type="button" class="day" data-d="${iso}" ${ok ? '' : 'disabled'} aria-pressed="${day === iso}" aria-label="${d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}${ok ? '' : ' (sin horarios)'}">${DOW[d.getDay()]}<b>${d.getDate()}</b>${d.toLocaleDateString('es-CO', { month: 'short' })}</button>`;
    }).join('');
  }
  function drawSlots() {
    const box = $('#slotsBox'); if (!day) return;
    const d = days.find(x => VS.iso(x) === day); const l = slotsFor(d);
    box.innerHTML = `<p style="font-size:.9rem;margin:.2rem 0 .8rem">Horarios sugeridos para <strong>${d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}</strong>. La asesora confirma disponibilidad real.</p><div class="slots" role="group" aria-label="Elige una hora">${l.map(m => `<button type="button" class="slot" data-m="${m}" aria-pressed="${slot === m}">${fmt(m)}</button>`).join('')}</div>`;
  }
  $('#days').addEventListener('click', e => { const b = e.target.closest('.day'); if (!b) return; day = b.dataset.d; slot = null; drawDays(); drawSlots(); drawSum(); });
  $('#slotsBox').addEventListener('click', e => { const b = e.target.closest('.slot'); if (!b) return; slot = +b.dataset.m; drawSlots(); drawSum(); });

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
  document.addEventListener('vs:sel', () => { drawPicker(); if (day) { drawDays(); drawSlots(); } drawSum(); });

  // Envío
  const err = (id, m) => { $('#e-' + id).textContent = m || ''; };
  $('#form').addEventListener('submit', e => {
    e.preventDefault();
    const nombre = $('#nombre').value.trim(), tel = $('#tel').value.replace(/\D/g, '').replace(/^57/, ''), ok = $('#ok').checked;
    let bad = false;
    err('nombre', nombre.length < 2 ? (bad = true, 'Dinos tu nombre para saludarte.') : '');
    err('tel', !/^3\d{9}$/.test(tel) ? (bad = true, 'Escribe un celular colombiano de 10 dígitos (ej. 3145301120).') : '');
    err('ok', !ok ? (bad = true, 'Necesitamos tu autorización para contactarte.') : '');
    if (!VS.sel.get().length) { bad = true; picker.scrollIntoView({ behavior: 'smooth', block: 'center' }); picker.style.outline = '3px solid #b3261e'; setTimeout(() => picker.style.outline = '', 2000); }
    else if (!day || slot == null) { bad = true; $('#days').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    if (bad) { (document.querySelector('.err:not(:empty)')?.previousElementSibling)?.focus?.(); return; }
    const items = VS.sel.get().map(VS.byId); const d = days.find(x => VS.iso(x) === day);
    let diag = ''; try { diag = (JSON.parse(sessionStorage.getItem('vs_diag') || '{}').summary || ''); } catch { }
    const msg = `Hola Valencia Stetic 👋 Soy ${nombre}. Quiero agendar:\n${items.map(s => `• ${s.n}${s.p != null ? ' (' + VS.cop(s.p) + ')' : ' (según valoración)'}`).join('\n')}\n\n📅 Prefiero: ${d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })} a las ${fmt(slot)}\n📱 Mi WhatsApp: ${tel}${$('#nota').value.trim() ? '\n📝 Nota: ' + $('#nota').value.trim() : ''}${diag ? '\n\n' + diag : ''}\n\n¿Me confirman disponibilidad, por favor? Gracias 💙`;
    const link = VS.waLink(msg);
    done(nombre, items, d, link);
    window.open(link, '_blank', 'noopener');
  });

  function ics(items, d) {
    const p = n => String(n).padStart(2, '0'), start = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(Math.floor(slot / 60))}${p(slot % 60)}00`;
    const e = slot + totalMin(), end = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(Math.floor(e / 60))}${p(e % 60)}00`;
    const t = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Valencia Stetic//ES\r\nBEGIN:VEVENT\r\nUID:${Date.now()}@valenciastetic\r\nDTSTAMP:${start}\r\nDTSTART;TZID=America/Bogota:${start}\r\nDTEND;TZID=America/Bogota:${end}\r\nSUMMARY:Valencia Stetic (por confirmar)\r\nLOCATION:Calle 8 #12-59\\, Pereira\r\nDESCRIPTION:${items.map(s => s.nc || s.n).join(' + ')}. Cita por confirmar con la asesora por WhatsApp.\r\nEND:VEVENT\r\nEND:VCALENDAR`;
    return URL.createObjectURL(new Blob([t], { type: 'text/calendar' }));
  }
  function done(nombre, items, d, link) {
    $('#bookRoot').hidden = true; const box = $('#doneBox'); box.hidden = false;
    box.innerHTML = `<div class="panel done" style="max-width:640px;margin:0 auto"><div class="big">${VS.icon('check')}</div>
      <h2>¡Listo, ${VS.esc(nombre)}!</h2><p>Tu solicitud está lista. Si WhatsApp no se abrió, toca el botón. <strong>Tu cita queda confirmada cuando la asesora te responda.</strong></p>
      <p style="background:var(--soft);padding:1rem;border-radius:16px"><strong>${items.map(s => VS.esc(s.nc || s.n)).join(' + ')}</strong><br>${d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })} · ${fmt(slot)}<br><small>Calle 8 #12-59, Pereira · llega 10 minutos antes</small></p>
      <div class="cta-row" style="justify-content:center"><a class="btn wa" href="${link}" target="_blank" rel="noopener">${VS.icon('wa', 'fill')} Abrir WhatsApp</a><a class="btn ghost" href="${ics(items, d)}" download="cita-valencia-stetic.ics">Añadir al calendario</a></div>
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
  drawPicker(); drawDays(); drawSum();
})();
