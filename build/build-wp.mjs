// Genera el tema de WordPress "valencia-stetic" a partir de la web estática ya construida.
// Uso: SITE_URL=https://esteticavalenciastetic.com node build/build.mjs && node build/build-wp.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'wp', 'valencia-stetic');
const SITE = 'https://esteticavalenciastetic.com';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const wr = (f, s) => { const p = path.join(OUT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };

fs.rmSync(OUT, { recursive: true, force: true });

// ───────── Mini parser HTML (las plantillas son propias y regulares) ─────────
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style']);
function parse(html) {
  const re = /<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+|</g;
  const root = { t: 'el', tag: '#root', attrs: '', children: [] }; const st = [root]; let m;
  while ((m = re.exec(html))) {
    const tok = m[0], top = st.at(-1);
    if (tok.startsWith('<!--')) top.children.push({ t: 'text', v: tok });
    else if (tok.startsWith('</')) { const tag = tok.slice(2, -1).trim().toLowerCase(); while (st.length > 1) { const x = st.pop(); if (x.tag === tag) break; } }
    else if (tok.startsWith('<') && tok.length > 1 && /[a-zA-Z]/.test(tok[1])) {
      const mm = tok.match(/^<([a-zA-Z0-9-]+)([\s\S]*?)(\/?)>$/); const tag = mm[1].toLowerCase(); const self = mm[3] === '/' || VOID.has(tag);
      const el = { t: 'el', tag, attrs: mm[2] + (mm[3] && !VOID.has(tag) ? '' : ''), self: mm[3] === '/', children: [] };
      top.children.push(el);
      if (RAW.has(tag)) { const end = html.indexOf('</' + tag, re.lastIndex); el.children.push({ t: 'text', v: html.slice(re.lastIndex, end) }); re.lastIndex = html.indexOf('>', end) + 1; }
      else if (!self) st.push(el);
    } else top.children.push({ t: 'text', v: tok });
  }
  return root;
}
const attr = (el, n) => { const m = el.attrs.match(new RegExp('(?:^|\\s)' + n + '(?:=(?:"([^"]*)"|\'([^\']*)\'))?(?=\\s|/|$)')); return m ? (m[1] ?? m[2] ?? '') : null; };
const hasAttr = (el, n) => attr(el, n) !== null;

// ───────── Conversión HTML interno ↔ marcado ligero ─────────
const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': '\u00a0', '&middot;': '·' };
const dec = s => s.replace(/&(amp|lt|gt|quot|#39|nbsp|middot);/g, m => ENT[m]);
let CUR_ROOT = '';
function linkHref(v) {
  if (/^(https?:|mailto:|tel:|data:|\/\/|#)/.test(v)) return v;
  if (v.startsWith('§R§')) v = v.slice(3); else if (CUR_ROOT && v.startsWith(CUR_ROOT)) v = v.slice(CUR_ROOT.length);
  return '/' + v.replace(/^\//, '');
}
function inlineToLight(node) {
  if (node.t === 'text') return dec(node.v);
  const inner = node.children.map(inlineToLight).join('');
  switch (node.tag) {
    case 'strong': case 'b': return `**${inner}**`;
    case 'em': case 'i': return `_${inner}_`;
    case 'br': return '\n';
    case 'a': return `[${inner}](${linkHref(attr(node, 'href') || '#')})`;
    case 'svg': { const u = node.children.find(c => c.tag === 'use'); const n = (attr(u, 'href') || '').replace('#i-', ''); return `[icono:${n}${/\bfill\b/.test(attr(node, 'class') || '') ? ':fill' : ''}]`; }
    default: return inner;
  }
}
const INLINE_OK = new Set(['em', 'strong', 'b', 'i', 'br', 'svg']);
const LEAF = new Set(['div', 'footer', 'h1', 'h2', 'h3', 'h4', 'p', 'a', 'span', 'strong', 'b', 'small', 'summary', 'li', 'button', 'em', 'cite', 'figcaption', 'label', 'dt', 'dd', 'address']);
function isLeaf(el) {
  if (!LEAF.has(el.tag)) return false;
  let text = false;
  for (const c of el.children) {
    if (c.t === 'text') { if (c.v.replace(/<!--[\s\S]*?-->/g, '').trim()) text = true; if (/<!--/.test(c.v)) return false; continue; }
    if (c.tag === 'a') { if (c.attrs.replace(/\s+(href|target|rel)=("[^"]*")/g, '').trim() || !c.children.every(x => x.t === 'text')) return false; text = true; continue; }
    if (!INLINE_OK.has(c.tag)) return false;
    if (c.tag !== 'svg' && c.tag !== 'br') { if (!c.children.every(x => x.t === 'text')) return false; if (c.children.some(x => x.v.trim())) text = true; }
  }
  const real = el.children.filter(c => c.t !== 'text' || c.v.trim());
  if (real.length === 1 && real[0].t === 'el' && real[0].tag === 'a' && el.tag !== 'a') return false;
  if (el.children.some(c => c.t === 'text' && /\[\[[A-Z]+\]\]/.test(c.v))) return false;
  return text && !hasAttr(el, 'data-open') && !hasAttr(el, 'data-count') && !['openText', 'yr', 'promoHasta'].includes(attr(el, 'id'));
}
const plain = s => s.replace(/\*\*|_(?=\S)|\[icono:[^\]]+\]|\[([^\]]+)\]\([^)]*\)/g, (m, t) => t || '').replace(/\s+/g, ' ').trim();
const TYPE = { h1: 'Título principal', h2: 'Título de sección', h3: 'Subtítulo', h4: 'Subtítulo', p: 'Párrafo', a: 'Botón o enlace', summary: 'Pregunta', li: 'Elemento de lista', span: 'Texto', strong: 'Texto destacado', b: 'Texto destacado', small: 'Texto pequeño', button: 'Botón', figcaption: 'Pie de foto', cite: 'Cita', label: 'Etiqueta', address: 'Dirección', dt: 'Texto', dd: 'Texto', em: 'Texto' };

// ───────── URLs ─────────
function normUrl(v, pageRoot) {
  if (/^(https?:|mailto:|tel:|data:|\/\/)/.test(v) || v.startsWith('#')) return v;
  if (v.startsWith('§R§')) v = v.slice(3); else if (pageRoot && v.startsWith(pageRoot)) v = v.slice(pageRoot.length);
  if (v.startsWith('assets/')) return `[[A:${v.slice(7)}]]`;
  if (v.startsWith('/')) v = v.slice(1);
  return `[[U:/${v}]]`;
}

// ───────── Serializador con extracción ─────────
function makeCtx(prefix, pageRoot) { return { prefix, pageRoot, fields: [], keys: new Set(), section: 'General', faq: [], inFaq: false, faqQ: null }; }
function mkKey(ctx, tag, def) {
  const base = `${ctx.prefix}.${tag}.${crypto.createHash('sha1').update(tag + '|' + def).digest('hex').slice(0, 6)}`;
  let k = base, i = 2; while (ctx.keys.has(k)) k = `${base}-${i++}`; ctx.keys.add(k); return k;
}
function firstHeading(el) { let r = null; (function w(n) { if (r || n.t !== 'el') return; if (/^h[1-3]$/.test(n.tag)) { r = plain(n.children.map(inlineToLight).join('')); return; } n.children.forEach(w); })(el); return r; }
function openTag(el, ctx, extra = '') {
  let a = el.attrs.replace(/\s(href|src|data-src)=("([^"]*)"|'([^']*)')/g, (m, n, q, v1, v2) => ` ${n}="${normUrl(v1 ?? v2, ctx.pageRoot)}"`);
  return `<${el.tag}${a}${extra}${el.self ? ' /' : ''}>`;
}
function rawSer(n) {
  if (n.t === 'text') return n.v;
  const o = `<${n.tag}${n.attrs}${n.self ? ' /' : ''}>`;
  return VOID.has(n.tag) || n.self ? o : o + n.children.map(rawSer).join('') + `</${n.tag}>`;
}
function ser(node, ctx) {
  if (node.t === 'text') return node.v;
  const el = node;
  if (el.tag === 'section' || (el.tag === 'footer' && ctx.prefix === 'site' && false)) {
    const prev = ctx.section; const id = attr(el, 'id'); const h = firstHeading(el);
    ctx.section = h ? h.slice(0, 50) : id ? `Sección «${id}»` : prev;
    const out = serElement(el, ctx); ctx.section = prev; return out;
  }
  return serElement(el, ctx);
}
function serElement(el, ctx) {
  if (RAW.has(el.tag) || el.tag === 'svg' || el.tag === 'iframe') return rawSer(el);
  if (el.tag === 'img') {
    let a = el.attrs; const src = attr(el, 'src'), alt = attr(el, 'alt');
    const nsrc = src ? normUrl(src, ctx.pageRoot) : src;
    if (nsrc && /^\[\[A:/.test(nsrc)) {
      const def = nsrc.slice(4, -2); const k = mkKey(ctx, 'img', def);
      ctx.fields.push({ k, kind: 'img', def, sec: ctx.section, type: 'Imagen', hint: path.basename(def) });
      a = a.replace(/\ssrc=("[^"]*")/, ` src="[[I:${k}|${def}]]"`);
      if (alt) { const ka = mkKey(ctx, 'alt', alt); ctx.fields.push({ k: ka, kind: 'alt', def: alt, sec: ctx.section, type: 'Texto alternativo de la imagen', hint: alt.slice(0, 40) }); a = a.replace(/\salt=("[^"]*")/, ` alt="[[X:${ka}]]"`); }
      return `<img${a}${el.self ? ' /' : ''}>`;
    }
    return openTag(el, ctx);
  }
  // número animado
  let extra = '';
  if (hasAttr(el, 'data-count')) {
    const v = attr(el, 'data-count'); const k = mkKey(ctx, 'num', v);
    ctx.fields.push({ k, kind: 'text', def: v, sec: ctx.section, type: 'Número animado', hint: plain(el.children.map(inlineToLight).join('')) });
    const o = openTag(el, ctx).replace(/data-count="[^"]*"/, `data-count="[[X:${k}]]"`);
    return o + el.children.map(c => ser(c, ctx)).join('') + `</${el.tag}>`;
  }
  const isFaq = /(^|\s)faq(\s|$)/.test(attr(el, 'class') || '');
  if (isLeaf(el)) {
    const def = el.children.map(inlineToLight).join('').replace(/^\s+|\s+$/g, '').replace(/[ \t]*\n[ \t]*/g, '\n');
    const k = mkKey(ctx, el.tag, def);
    ctx.fields.push({ k, kind: 'text', def, sec: ctx.section, type: TYPE[el.tag] || 'Texto', hint: '', tag: el.tag });
    if (ctx.inFaq) { if (el.tag === 'summary') ctx.faqQ = k; else if (ctx.faqQ) { ctx.faq.push([ctx.faqQ, k]); ctx.faqQ = null; } }
    return openTag(el, ctx) + `[[T:${k}]]` + `</${el.tag}>`;
  }
  const prevFaq = ctx.inFaq; if (isFaq) ctx.inFaq = true;
  const o = openTag(el, ctx);
  const inner = el.children.map(c => ser(c, ctx)).join('');
  ctx.inFaq = prevFaq;
  return el.self || VOID.has(el.tag) ? o : o + inner + `</${el.tag}>`;
}
const serAll = (html, ctx) => { CUR_ROOT = ctx.pageRoot; return parse(html).children.map(c => ser(c, ctx)).join(''); };

// ───────── Leer páginas construidas ─────────
const PAGES = [
  { id: 'home', file: 'index.html', root: '', slug: 'inicio', path: '/', name: 'Inicio', nav: '' },
  { id: 'servicios', file: 'servicios/index.html', root: '../', slug: 'servicios', path: '/servicios/', name: 'Tratamientos', nav: 'serv' },
  { id: 'diagnostico', file: 'pre-diagnostico/index.html', root: '../', slug: 'pre-diagnostico', path: '/pre-diagnostico/', name: 'Pre-diagnóstico', nav: 'diag' },
  { id: 'reservar', file: 'reservar/index.html', root: '../', slug: 'reservar', path: '/reservar/', name: 'Agendar cita', nav: 'res' },
  { id: 'privacidad', file: 'politica-de-privacidad/index.html', root: '../', slug: 'politica-de-privacidad', path: '/politica-de-privacidad/', name: 'Privacidad', nav: '' },
  { id: 'terminos', file: 'terminos-y-condiciones/index.html', root: '../', slug: 'terminos-y-condiciones', path: '/terminos-y-condiciones/', name: 'Términos', nav: '' },
];
const map = { pages: {}, site: { fields: [] }, faq: [] };
const siteTok = s => s.split(SITE).join('[[SITE]]');

for (const P of PAGES) {
  const html = rd(P.file);
  let main = html.match(/<main id="main">\n([\s\S]*?)\n<\/main>/)[1];
  main = main.replace(/(<div class="grid" id="grid">)[\s\S]*?(<\/div>\n\s*<div class="empty")/, '$1[[CATALOG]]$2');
  const title = html.match(/<title>([^<]*)<\/title>/)[1].replace(/&amp;/g, '&').replace(/&#39;/g, "'");
  const desc = html.match(/<meta name="description" content="([^"]*)"/)[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"');
  const og = (html.match(/property="og:image" content="[^"]*\/assets\/img\/([^"]+)"/) || [])[1] || 'equipo.webp';
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => siteTok(m[1]));
  const scripts = [...html.matchAll(/<script src="(?:\.\.\/)?assets\/js\/([\w.-]+\.js)"/g)].map(m => m[1]).filter(f => f !== 'app.js');
  const ctx = makeCtx(P.id, P.root);
  const tpl = serAll(main, ctx);
  wr(`templates/${P.id}.html`, tpl);
  const ktitle = `${P.id}.__title`, kdesc = `${P.id}.__desc`;
  const meta = [
    { k: ktitle, kind: 'text', def: title, sec: 'Google (SEO)', type: 'Título en Google y en la pestaña', hint: '' },
    { k: kdesc, kind: 'text', def: desc, sec: 'Google (SEO)', type: 'Descripción en Google', hint: '' },
  ];
  map.pages[P.id] = { name: P.name, slug: P.slug, path: P.path, og, scripts, ld, fields: [...meta, ...ctx.fields] };
  if (ctx.faq.length) map.faq = ctx.faq;
  console.log(P.id, ctx.fields.length, 'campos');
}

// ───────── Encabezado, pie y elementos globales (desde layout.html) ─────────
let L = rd('src/layout.html');
const body = L.slice(L.indexOf('<a class="skip"'), L.indexOf('<script src="{{root}}assets/js/app.js">'));
let [head, foot] = body.split('<main id="main">\n{{content}}\n</main>');
const sprite = rd('src/sprite.html');
head = head.replace(/\{\{root\}\}/g, '§R§').replace('{{a_serv}}', '[[CUR:serv]]').replace('{{a_diag}}', '[[CUR:diag]]').replace('{{a_res}}', '[[CUR:res]]');
foot = foot.replace('<span id="yr">2026</span>', '{año}').replace(/\{\{root\}\}/g, '§R§').replace('{{sprite}}', sprite).replace('https://wa.me/573145301120', 'https://wa.me/[[WA]]');
const sctx = makeCtx('site', '');
sctx.section = 'Encabezado y menú';
const headT = serAll(head, sctx);
sctx.section = 'Pie de página';
const footT = serAll(foot, sctx);
wr('templates/header.html', headT); wr('templates/footer.html', footT);
map.site.fields = sctx.fields;
// el año del pie lo pone el JS; el sprite no se toca
fs.writeFileSync(path.join(OUT, 'map.tmp'), '');
fs.rmSync(path.join(OUT, 'map.tmp'));
wr('inc/map.json', JSON.stringify(map));

// ───────── Datos de servicios (para la pantalla de precios y data.js dinámico) ─────────
const dj = fs.readFileSync(path.join(ROOT, 'assets/js/data.js'), 'utf8');
const win = {}; new Function('window', dj)(win);
wr('inc/servicios.json', JSON.stringify(win.VS_SERVICIOS));

// ───────── Assets ─────────
function cp(src, dst) { fs.mkdirSync(path.dirname(path.join(OUT, dst)), { recursive: true }); fs.cpSync(path.join(ROOT, src), path.join(OUT, dst), { recursive: true }); }
cp('assets/img', 'assets/img'); cp('assets/css/style.css', 'assets/css/style.css');
for (const f of fs.readdirSync(path.join(ROOT, 'assets/js'))) if (!['data.js', 'config.js'].includes(f)) cp('assets/js/' + f, 'assets/js/' + f);
cp('wp/theme-src', '.'); // functions.php, header.php, etc.
console.log('Tema generado en', OUT);
