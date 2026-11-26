# V12.2.3 - Marca YB LUXE LIVING INMOBILIARIA

- Logo original proporcionado por el cliente guardado localmente en `assets/logo-yb-luxe-living.png`.
- Marca visible en portal y RPM, favicon y encabezados.
- Actualizados archivos HTML, JS y versionado de recursos a V12.2.3.
- Compatibilidad con `publicSettings/branding`: si Firebase conserva la marca predeterminada Altos Film, se presenta YB sin alterar datos; cualquier marca personalizada distinta se respeta.
- Para persistir YB en Firebase, guardar la marca desde RPM > Configuracion, usando una URL HTTPS publica del logo si se desea compartirlo con otras instalaciones. El logo local ya funciona sin URL externa.
- No se modifican colecciones, reglas ni registros comerciales.
- Pruebas: sintaxis JS, archivos y versionado; la lectura de Firebase en produccion requiere comprobacion manual.
