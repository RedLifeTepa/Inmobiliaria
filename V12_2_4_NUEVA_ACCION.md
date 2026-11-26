# V12.2.4 - Correccion del boton Nueva accion

Se incorporo `src/js/quick-actions-standalone.js` como controlador independiente, cargado despues de `app.js` en `rpm/index.html`.

Motivo: el controlador previo estaba integrado en el archivo principal y podia no registrarse si una inicializacion anterior fallaba. El nuevo controlador utiliza delegacion en fase de captura y evita la ejecucion duplicada del manejador anterior.

Pruebas locales: sintaxis JS, 11 acciones visibles, apertura/cierre, tecla Escape y seleccion de accion con navegador aislado. No fue posible cargar el RPM completo mediante HTTP en el navegador de prueba por `ERR_BLOCKED_BY_ADMINISTRATOR`; no se certifica Firebase ni formularios internos en vivo.

Despliegue: subir todo el ZIP a GitHub Pages, comprobar V12.2.4 en Index y RPM, recargar sin cache. Confirmar manualmente apertura de formularios de Propiedades, CRM, Operaciones y Cobranza.
