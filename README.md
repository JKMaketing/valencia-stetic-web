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
