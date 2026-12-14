# Valencia Stetic · Web nueva (preview, sin publicar)

Sitio estático (HTML + CSS + JS, sin dependencias). Páginas: Inicio, Tratamientos, **Pre-diagnóstico** (subpágina), Agendar.

## Ver el preview
```
node web-nueva/build/serve.mjs      # http://localhost:4173
```
## Regenerar
```
node web-nueva/build/make-data.mjs  # catálogo (fuente: servicios.json = Contexto Maestro)
node web-nueva/build/build.mjs      # páginas, JSON-LD, sitemap, robots, llms.txt
SITE_URL=https://tu-dominio.com node web-nueva/build/build.mjs   # al publicar
```

## Antes de publicar (pendientes de confirmar con el centro)
1. **Dominio**: canonical/sitemap usan `https://DOMINIO-PENDIENTE`. Definir con `SITE_URL`.
2. **WhatsApp**: se usa 314 530 1120 (aparece como WhatsApp en piezas del centro, pero `negocio.json` lo marca "solo llamadas"). Cambiar `VS.wa` en `assets/js/app.js` si hay otra línea.
3. **Disponibilidad real**: la web no tiene agenda en vivo; los horarios son *sugeridos* y la asesora confirma por WhatsApp (así lo dice la interfaz). Si se quiere agenda en vivo, conectar con `sistema-agendamiento`.
4. **Ubicación**: Calle 8 #12-59, Pereira (negocio.json, flyers, Google). Resolver la discrepancia histórica con el Dashboard.
5. "8 años" / "+90 servicios": validar. (`negocio.json` pide validar "más de 10 años" vs "más de 5" del sitio de Google.)
6. Política de cambios (3 h), medios de pago y festivos: confirmar. Política de datos (Ley 1581): falta enlazarla.
7. Fotos: permiso de uso de imagen de clientas (limpieza-real*.webp) y origen de los retratos `retrato-*`/`facial-*` (parecen generados con IA; indicarlo o reemplazar por fotos propias).
8. Reseñas: copiadas de Google (leídas 6-nov-2026). Revisar vigencia.
9. Promoción de aniversario: aparece sola y se oculta tras el 15-dic-2026.

## Agenda 24/7 conectada (activar)

La página `/reservar/` ya sabe hablar con `sistema-agendamiento` (agenda real, cupos por recurso, confirmación automática por WhatsApp, recordatorios). Para activarla:

1. Desplegar `sistema-agendamiento` con el `Dockerfile` (Render/Railway/Fly) con volumen persistente en `/data`.
2. En el servidor definir `CORS_ORIGINS=https://jkmaketing.github.io` (y el dominio final de la web nueva), `PUBLIC_URL`, `PANEL_PASSWORD`, `SESSION_SECRET`, `SIMULADOR=0` y las credenciales de WhatsApp Cloud API.
3. En `assets/js/config.js` poner `window.VS_API = "https://TU-SERVIDOR"` y reconstruir/publicar.

Sin `VS_API` la web funciona en modo respaldo: horarios sugeridos según el horario del centro y mensaje prellenado a WhatsApp.
Probado en local (simulación): horarios libres en vivo, reserva, cupo ocupado desaparece de la lista y la doble reserva se rechaza (409).

## Imágenes
Se retiraron las imágenes generadas por IA. Fotos reales del Instagram @valenciastetic (solo las públicas del perfil): `ig-facial-mascarilla`, `ig-facial-masaje`. Las Stories destacadas piden iniciar sesión; si el equipo comparte originales de alta resolución, se reemplazan.

## WordPress (tema editable)

El tema `valencia-stetic` se genera desde las páginas ya compiladas:

```
SITE_URL=https://esteticavalenciastetic.com node build/build.mjs   # compila con el dominio real
node build/build-wp.mjs                                            # genera wp/valencia-stetic (copia wp/theme-src)
SITE_URL=https://jkmaketing.github.io/valencia-stetic-web PREVIEW=1 node build/build.mjs  # restaura el preview
```

Luego comprimir `wp/valencia-stetic/` en un ZIP (rutas con `/`) y subirlo en Apariencia → Temas → Añadir.
Al activarlo crea las 4 páginas, la portada estática, el rol «Equipo Valencia Stetic» y los permalinks.
El equipo edita desde **Contenido del sitio** (textos e imágenes por página, servicios y precios, ajustes de WhatsApp y agenda).
