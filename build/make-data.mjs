// Genera assets/js/data.js a partir del catálogo oficial (Contexto Maestro → servicios.json)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(here, '../../valencia-stetic-preview/sistema-agendamiento/config/servicios.json');
const j = JSON.parse(fs.readFileSync(src, 'utf8'));

const foto = (s) => {
  const id = s.id, c = s.categoria;
  const map = {
    facial:'limpieza-espuma', limpieza_luxury:'limpieza-real', porcelanizacion:'limpieza-real-2', hollywood_peel:'laser-hollywood',
    peeling_quimico:'facial-aparatologia', dermapen:'dermapen-set', prp:'prp-tubos', nctf:'prp-kit', mesoterapia:'prp-kit',
    tensamax_facial:'facial-calma', radiofrecuencia_fraccionada:'radiofrecuencia', botox_1zona:'retrato-piel', botox_tercio:'retrato-piel',
    acido_hialuronico:'retrato-sonrisa', spa_capilar:'spa-toalla', masaje:'masaje-piedras', masaje_basico:'piedras-calientes',
    masaje_terapeutico:'masaje-piedras', terapia_gold:'piedras-calientes', terapia_gold_pareja:'piedras-calientes',
    plan_cumpleanos:'masaje-piedras', spa_ninas:'spa-facial', micropigmentacion:'cejas', laminado_cejas:'cejas', depilacion_cejas:'cejas',
    sombreado_cejas:'cejas', cejas:'cejas', extension_pestanas:'pestanas', lifting:'pestanas', maderoterapia:'maderoterapia',
    reductor_intensivo:'maderoterapia', gluteos_acero:'corporal-aparatologia', celulitis_pefe:'corporal-aparatologia',
    postop:'corporal-electro', postop20:'corporal-electro', body_detox:'maderoterapia', body_detox_10:'maderoterapia',
    tensamax:'corporal-electro', sueroterapia:'prp-kit', promo_belleza:'cejas', promo_laser_axilas:'laser-especialista', promo_laser_bikini:'laser-equipo'
  };
  if (map[id]) return map[id];
  if (id.startsWith('co2_')) return 'laser-hollywood';
  if (id.startsWith('laser_') || id==='laser') return 'laser-especialista';
  if (id.startsWith('cera_')) return 'spa-facial';
  if (id.startsWith('zona_negris')) return 'laser-hollywood';
  if (id.startsWith('cauter') || id==='tatuajes') return 'laser-equipo';
  if (c==='Cuerpo y postoperatorio') return 'corporal-aparatologia';
  return 'facial-calma';
};
const clean = (v) => (v == null || v === '' ? undefined : v);
const servicios = j.servicios.filter(s => s.activo !== false).map(s => {
  const o = {
    id: s.id, n: s.nombre, nc: s.nombre_corto, c: s.categoria, p: s.precio ?? null, pn: clean(s.precio_nota),
    pk: s.paquete ? 1 : undefined, m: s.duracion_min, mt: clean(s.duracion_texto), d: clean(s.descripcion), inc: clean(s.incluye),
    proc: clean(s.procedimiento), ind: clean(s.indicado_para), con: clean(s.contraindicaciones), cu: clean(s.cuidados),
    ses: clean(s.sesiones), al: clean(s.alerta), res: clean(s.resultados), pago: clean(s.pago), ret: clean(s.retoque),
    val: (s.requiere_valoracion || s.revisar_condiciones) ? 1 : undefined, vig: clean(s.vigente_hasta), f: foto(s)
  };
  Object.keys(o).forEach(k => o[k] === undefined && delete o[k]);
  return o;
});
const out = `/* Generado por build/make-data.mjs — fuente: Contexto Maestro Valencia Stetic */\nwindow.VS_SERVICIOS=${JSON.stringify(servicios)};\n`;
const dest = path.resolve(here, '../assets/js/data.js');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, out);
console.log(servicios.length, 'servicios ->', (out.length/1024).toFixed(0)+' KB');
