# Revisión de RPM 12.2.5 y preliminar 12.2.6

## Hallazgos de la 12.2.5
- En Chromium, con un perfil de administrador y datos simulados, los siete formularios de Nueva acción abrieron. No se reprodujo el fallo de Red en esa corrida; sigue pendiente contrastar con su entorno real. El código tenía dos controladores para la misma acción y el más nuevo reenviaba clics por un temporizador. El CRM inicia consultas antes de validar el perfil y depende del servicio /api/team para mostrar el equipo completo.
- La entrada privada estaba en rpm/index.html, enlazaba al catálogo y traía una segunda copia del catálogo en el HTML. No existía confi.html.
- Con Firebase bloqueado, no aparecía la pantalla de acceso y se registró un error JS al tratar de leer un desarrollo nulo.
- El cargador privado intentaba volver a publicar y conciliar el catálogo. Esa operación mutaba colecciones públicas al entrar, en vez de limitarse a leer.

## Correcciones de la copia 12.2.6
- Los únicos accesos de usuario son index.html y confi.html, sin navegación cruzada. El panel queda bloqueado desde el HTML y no abre si Firebase, la sesión o el perfil no están disponibles.
- Nueva acción tiene un solo controlador; ordena las once opciones por módulo, oculta altas para consulta y no depende de un temporizador para lanzar la acción. Se conserva la opción de eliminar prospectos en dos pasos, con eliminación lógica e historial.
- El CRM inicia tras validar el perfil, evita solicitudes duplicadas del contexto y usa el perfil de la sesión para las acciones básicas si /api/team no responde. La gestión de usuarios y la asignación a equipos completos siguen necesitando el backend. Se evita que la lectura de propiedades o desarrollos reescriba el catálogo público.
- Se conservan la marca YB Luxe Living y el número oficial 378 204 3784. Se actualizaron los avisos de versión y referencias de recursos.

## Resultados locales
20 escenarios de navegador Chromium aprobados, sin excepciones JS en la corrida final. Incluyen las siete altas con formularios, catálogo, captura/WhatsApp interceptado, exportaciones, retiro lógico en dos pasos, ingreso/cierre, sesión sin API, bloqueo sin Firebase y uso a 390 px. Con datos sintéticos se comprobó que una propiedad con ubicación privada no transfiere coordenadas ni datos del propietario a su ficha pública. Las 20 pruebas unitarias existentes de política y jerarquía también pasaron.

Las pruebas usaron la interfaz completa servida por HTTP, Leaflet 1.9.4, un doble de Firebase y del API de equipos; no enviaron WhatsApps ni hicieron cambios en bases reales. No se verificaron la configuración, las reglas efectivamente publicadas, las teselas del mapa, ni el backend o los permisos reales del cliente. Las reglas incluidas otorgan lectura amplia a roles internos sobre operaciones y cobranza; el aislamiento CRM por equipo no debe darse por extendido a esos módulos. Esta copia es para pruebas, no para poner datos del cliente sin validar ese alcance.

## Cómo repetir
- Unitarias: `node --test tests/*.test.cjs`.
- Navegador: con Playwright Python, Chromium y el paquete Leaflet 1.9.4 instalados, ejecutar `LEAFLET_DIST=/ruta/a/leaflet/dist python tests/browser-regression.py .`. Opcional: `CHROMIUM_PATH` con la ruta de un Chromium ya instalado. La prueba levanta su propio servidor local en un puerto libre y bloquea llamadas a servicios reales.
