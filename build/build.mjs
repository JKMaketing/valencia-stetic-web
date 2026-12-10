// Ensambla las páginas (plantilla + contenido), JSON-LD, sitemap, robots y llms.txt
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const R = p => path.resolve(here, '..', p);
const SITE = process.env.SITE_URL || 'https://DOMINIO-PENDIENTE';
const PREVIEW = process.env.PREVIEW === '1';
const BASE = new URL(SITE).pathname.replace(/\/$/, '');
let layout = fs.readFileSync(R('src/layout.html'), 'utf8');
if (PREVIEW) layout = layout.replace('content="index,follow,max-image-preview:large,max-snippet:-1"', 'content="noindex,nofollow"');
const sprite = fs.readFileSync(R('src/sprite.html'), 'utf8');
globalThis.window = {}; (0, eval)(fs.readFileSync(R('assets/js/data.js'), 'utf8').replace('window.VS_SERVICIOS', 'globalThis.VS_S'));
const S = globalThis.VS_S;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cop = n => '$' + n.toLocaleString('es-CO');

const FAQ = [
  ['¿Cómo agendo mi cita?', 'Puedes hacer el pre-diagnóstico o ir directo a “Agendar”: eliges tratamiento, día y hora preferidos, dejas tu nombre y WhatsApp, y se abre un mensaje listo para enviarnos. Tu cita queda confirmada cuando una asesora te responde. Si prefieres, escríbenos directamente al 314 530 1120.'],
  ['¿Necesito una valoración antes de un tratamiento?', 'Para láser, ácidos, inyectables y aparatología revisamos contigo las contraindicaciones antes de confirmar, y una asesora valida tu caso. Mesoterapia facial, sueroterapia y remoción de tatuajes se cotizan según valoración.'],
  ['Es mi primera vez, ¿por dónde empiezo?', 'Con el pre-diagnóstico de 2 minutos te sugerimos 1 o 2 opciones según lo que quieras mejorar. Una limpieza facial suele ser una forma amable de conocer tu piel. Siempre puedes hablar con una asesora antes de decidir; no hay presión.'],
  ['¿Cuánto cuestan los tratamientos?', 'Publicamos los valores en pesos colombianos (COP). Por ejemplo: limpieza facial básica $100.000, masaje relajante básico $95.000 y depilación láser diodo desde $40.000 por zona y sesión. Algunos valores dependen de la valoración y te los confirma el equipo.'],
  ['¿Hay paquetes y formas de pago?', 'Sí. Reductor intensivo ($1.000.000): 50% al iniciar y el saldo a más tardar en la quinta sesión. Glúteos de acero ($1.100.000): 50% al iniciar y 50% a mitad del tratamiento. Post-operatorio de 20 sesiones ($1.150.000): con pago total. Los medios de pago te los confirma el equipo al agendar.'],
  ['¿Puedo hacerme un tratamiento si estoy embarazada o en lactancia?', 'Muchos tratamientos con láser, ácidos, inyectables o radiofrecuencia están contraindicados en embarazo y lactancia. Cuéntanoslo con confianza al agendar: una asesora te dirá qué opciones sí son adecuadas para ti.'],
  ['¿Cuántas sesiones necesito?', 'Depende de cada persona. Como referencia: la depilación láser diodo suele requerir 10 a 12 sesiones cada 20 a 30 días; el PRP se recomienda 1 vez al mes durante 3 meses; la radiofrecuencia fraccionada, 3 a 4 sesiones. En la valoración te damos un plan realista.'],
  ['¿Qué cuidados debo tener antes y después?', 'Cada tratamiento tiene sus indicaciones, que verás en “Ver detalle” y en tu confirmación. Algunas importantes: con Botox no consumir alcohol durante los 4 días posteriores; con PRP, si aparece un hematoma evitar el sol hasta que desaparezca; para láser diodo, llegar rasurada y sin exposición solar.'],
  ['¿Garantizan resultados?', 'Cada piel y cada cuerpo responde distinto, por eso no prometemos resultados idénticos. Sí te explicamos qué esperar, cuántas sesiones suelen necesitarse y cómo cuidarte para aprovechar mejor tu tratamiento.'],
  ['¿Atienden hombres, parejas o menores?', 'Sí: hay depilación láser para hombres (barba, pecho, espalda), terapia de relajación Gold en pareja y Spa Niñas (grupal, 3 a 4 niñas de 4 a 10 años). Glúteos de acero admite menores con permiso de sus padres. Algunos tratamientos tienen restricciones de edad; pregúntanos.'],
  ['¿Cómo cambio o cancelo mi cita?', 'Escríbenos por WhatsApp con al menos 3 horas de anticipación y reprogramamos contigo.'],
  ['¿Dónde están y qué horario tienen?', 'Estamos en la Calle 8 #12-59, Pereira (Risaralda). Atendemos de lunes a viernes de 8:00 a. m. a 6:00 p. m. y sábados de 8:00 a. m. a 3:00 p. m. Te recomendamos llegar 10 minutos antes.']
];
const faqHTML = FAQ.map(([q, a], i) => `<details class="rv"${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><div class="ans"><p>${esc(a)}</p></div></details>`).join('');

const biz = {
  '@type': ['HealthAndBeautyBusiness', 'DaySpa'], '@id': SITE + '/#negocio', name: 'Valencia Stetic', alternateName: 'Valencia Stetic · Centro de Cuidado Facial y Corporal',
  description: 'Centro estético en Pereira: tratamientos faciales, depilación láser diodo, armonización, spa, masajes, reducción, post-operatorio y sueroterapia.',
  url: SITE + '/', telephone: '+573145301120', image: SITE + '/assets/img/equipo.webp', logo: SITE + '/assets/img/logo.png', priceRange: '$$',
  address: { '@type': 'PostalAddress', streetAddress: 'Calle 8 #12-59', addressLocality: 'Pereira', addressRegion: 'Risaralda', addressCountry: 'CO' },
  geo: { '@type': 'GeoCoordinates', latitude: 4.8088651, longitude: -75.6854501 }, areaServed: { '@type': 'City', name: 'Pereira' },
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '18:00' }, { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '08:00', closes: '15:00' }],
  aggregateRating: { '@type': 'AggregateRating', ratingValue: '4.9', reviewCount: '145', bestRating: '5' },
  sameAs: ['https://www.instagram.com/valenciastetic/', 'https://www.facebook.com/valenciasteticpereira', 'https://www.google.com/maps/place/Valencia+Stetic/@4.8088651,-75.6854501,17z'],
  potentialAction: { '@type': 'ReserveAction', target: SITE + '/reservar/', name: 'Agendar cita' }
};
const crumbs = items => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) });
const schemas = {
  home: [biz, { '@type': 'WebSite', '@id': SITE + '/#web', url: SITE + '/', name: 'Valencia Stetic', inLanguage: 'es-CO', publisher: { '@id': SITE + '/#negocio' } },
    { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  catalog: [crumbs([['Inicio', '/'], ['Tratamientos', '/servicios/']]), {
    '@type': 'ItemList', name: 'Tratamientos y precios de Valencia Stetic', numberOfItems: S.length,
    itemListElement: S.filter(s => !s.vig).map((s, i) => ({
      '@type': 'ListItem', position: i + 1, item: {
        '@type': 'Service', name: s.n, description: s.d || s.inc, category: s.c, provider: { '@id': SITE + '/#negocio' }, areaServed: 'Pereira',
        ...(s.p != null ? { offers: { '@type': 'Offer', price: s.p, priceCurrency: 'COP', url: SITE + '/servicios/?ver=' + s.id } } : {})
      }
    }))
  }],
  quiz: [crumbs([['Inicio', '/'], ['Pre-diagnóstico', '/pre-diagnostico/']]), { '@type': 'WebPage', name: 'Pre-diagnóstico estético gratis', isPartOf: { '@id': SITE + '/#web' }, about: { '@id': SITE + '/#negocio' } }],
  book: [crumbs([['Inicio', '/'], ['Agendar', '/reservar/']]), { '@type': 'WebPage', name: 'Agenda tu cita', potentialAction: { '@type': 'ReserveAction', target: SITE + '/reservar/' } }]
};
const staticCatalog = Object.values(S.filter(s => !s.vig).reduce((o, s) => ((o[s.c] ??= { c: s.c, l: [] }).l.push(s), o), {}))
  .map(g => `<section style="grid-column:1/-1"><h2 style="font-size:1.4rem">${esc(g.c)}</h2><ul>${g.l.map(s => `<li><strong>${esc(s.n)}</strong> — ${s.p != null ? cop(s.p) : 'según valoración'}. ${esc(s.d || '')}</li>`).join('')}</ul></section>`).join('');

const pages = fs.readdirSync(R('src/pages'));
const urls = [];
for (const f of pages) {
  const raw = fs.readFileSync(R('src/pages/' + f), 'utf8');
  const m = raw.match(/^<!--meta (\{.*?\}) -->\r?\n/s); const meta = JSON.parse(m[1]); let body = raw.slice(m[0].length);
  body = body.replace('{{faq_html}}', faqHTML).replace('{{catalog_static}}', staticCatalog);
  const jsonld = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': schemas[meta.schema] })}</script>`;
  const rootPrefix = meta.root;
  let html = layout.replace('<html lang="es-CO" class="no-js">', `<html lang="es-CO" class="no-js" data-root="${rootPrefix}">`);
  const v = { ...meta, site: SITE, jsonld, content: body, sprite, preload: meta.preload || '', scripts: meta.scripts || '', a_serv: meta.a_serv || '', a_diag: meta.a_diag || '', a_res: meta.a_res || '', root: rootPrefix };
  html = html.replace(/\{\{(\w+)\}\}/g, (_, k) => v[k] ?? '');
  const out = R(meta.out); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html);
  urls.push(meta.path);
}
// 404
fs.writeFileSync(R('404.html'), `<!doctype html><html lang="es-CO"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Página no encontrada · Valencia Stetic</title><link rel="stylesheet" href="${BASE}/assets/css/style.css"></head><body><main class="wrap center" style="padding:6rem 0"><img src="${BASE}/assets/img/logo.png" alt="Valencia Stetic" width="180" style="margin:0 auto 2rem"><h1>Esta página se tomó un descanso</h1><p class="lead" style="margin-inline:auto">No encontramos lo que buscas, pero te acompañamos a donde quieras ir.</p><p><a class="btn" href="${BASE}/">Ir al inicio</a> <a class="btn ghost" href="${BASE}/servicios/">Ver tratamientos</a></p></main></body></html>`);
fs.writeFileSync(R('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc><changefreq>weekly</changefreq><priority>${u === '/' ? '1.0' : '0.8'}</priority></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(R('robots.txt'), PREVIEW ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n\n# Rastreadores de IA / GEO: permitidos\nUser-agent: GPTBot\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(R('site.webmanifest'), JSON.stringify({ name: 'Valencia Stetic', short_name: 'Valencia', lang: 'es-CO', start_url: './', display: 'standalone', background_color: '#F7F7F5', theme_color: '#00B7E6', icons: [{ src: 'assets/img/favicon.png', sizes: '192x192', type: 'image/png' }] }));
const llm = `# Valencia Stetic — Centro de Cuidado Facial y Corporal (Pereira, Colombia)

> Centro estético en Pereira, Risaralda. Ofrece tratamientos faciales, depilación láser diodo (tecnología Soprano), armonización facial, spa y masajes, reducción corporal, post-operatorio, sueroterapia y cejas y pestañas. Atención con cita; la confirmación se hace por WhatsApp.

## Datos clave
- Dirección: Calle 8 #12-59, Pereira, Risaralda, Colombia
- Teléfono / WhatsApp: +57 314 530 1120
- Horario: lunes a viernes 8:00–18:00; sábados 8:00–15:00; domingos y festivos cerrado (hora de Colombia)
- Valoración en Google: 4,9 de 5 (145 reseñas)
- Moneda: pesos colombianos (COP). Precios sujetos a cambio y confirmación del centro.
- Los tratamientos con láser, inyectables, ácidos o aparatología requieren valoración y revisión de contraindicaciones. No se prometen resultados idénticos.

## Páginas
- [Inicio](${SITE}/): propuesta de valor, preguntas frecuentes, ubicación
- [Tratamientos y precios](${SITE}/servicios/): catálogo de ${S.filter(s => !s.vig).length} servicios
- [Pre-diagnóstico gratis](${SITE}/pre-diagnostico/): orientación guiada de 5 preguntas
- [Agendar cita](${SITE}/reservar/): solicitud de cita con confirmación por WhatsApp

## Catálogo (resumen con precios COP)
${S.filter(s => !s.vig).map(s => `- ${s.n} (${s.c}): ${s.p != null ? cop(s.p) : 'según valoración'}${s.mt ? ' · ' + s.mt : ''}`).join('\n')}

## Preguntas frecuentes
${FAQ.map(([q, a]) => `**${q}** ${a}`).join('\n\n')}
`;
fs.writeFileSync(R('llms.txt'), llm);
console.log('Páginas:', urls.join(', '));
