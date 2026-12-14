(function () {
  const VS = window.VS, $ = VS.$, S = window.VS_SERVICIOS.filter(VS.vigente);
  const root = VS.root;
  const cats = ['Todos', ...new Set(S.map(s => s.c))];
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let cat = 'Todos', q = '';
  const pills = $('#cats'), grid = $('#grid'), count = $('#count'), empty = $('#empty');
  pills.innerHTML = cats.map(c => `<button class="pill" type="button" data-c="${VS.esc(c)}" aria-pressed="false">${VS.esc(c)}</button>`).join('');
  function render() {
    pills.querySelectorAll('.pill').forEach(p => p.setAttribute('aria-pressed', p.dataset.c === cat));
    const list = S.filter(s => (cat === 'Todos' || s.c === cat) && (!q || norm([s.n, s.c, s.d, s.ind, s.inc].join(' ')).includes(q)));
    grid.innerHTML = list.map(s => VS.card(s, root)).join('');
    empty.hidden = list.length > 0;
    count.textContent = `${list.length} ${list.length === 1 ? 'tratamiento' : 'tratamientos'}${cat !== 'Todos' ? ' en ' + cat : ''}`;
    grid.querySelectorAll('.rv').forEach((e, i) => { e.style.setProperty('--d', Math.min(i, 8) * 40 + 'ms'); }); VS.reveal(grid);
  }
  pills.addEventListener('click', e => { const b = e.target.closest('.pill'); if (!b) return; cat = b.dataset.c; history.replaceState(null, '', cat === 'Todos' ? location.pathname : '#' + encodeURIComponent(cat)); render(); });
  $('#q').addEventListener('input', e => { q = norm(e.target.value.trim()); render(); });
  const fromHash = () => { const h = decodeURIComponent(location.hash.slice(1)); if (cats.includes(h)) cat = h; };
  fromHash(); addEventListener('hashchange', () => { fromHash(); render(); });
  const open = new URLSearchParams(location.search).get('ver'); if (open) setTimeout(() => VS.detail(open), 300);
  render();
})();
