# RPM 12.2.7 preliminar · Mapas y Expedientes

## Qué se comparó
- 12.0.6 Reportes/Mapas, 12.0.6.8 Documentos/Cobranza, 9.0 Cobranza/Abonos, y los archivos 12.2.4–12.2.6.
- Los mapas seguían en 12.2.6, pero el código Leaflet se cargaba desde un CDN y el mapa interno podía inicializarse antes de hacerse visible.
- La acción de seguimiento existía en el CRM, y el abono en Cobranza. El expediente de operación no tenía accesos directos a los dos flujos. Un historial legado que no fuera lista también impedía actualizar el checklist.

## Qué se entrega
- **Mapa público:** botón Ver mapa, Leaflet local, aviso de carga incompleta o coordenadas ausentes, ubicaciones privadas excluidas. **Mapa privado:** Mapas y zonas, inicialización al mostrarlo y filtros por tipo y zona.
- **Operaciones → Ver expediente:** Registrar acción abre el contacto vinculado y deja volver al expediente después de guardar. La actividad queda en el historial CRM con referencia a la operación. Checklist compatible con historiales anteriores que no sean listas. PDF conservado.
- **Registrar abono:** busca cuentas activas vinculadas; pide elegir si hay más de una. También funciona desde Cobranza. Vuelve a comprobar el saldo antes de guardar; la cuenta y su pago se guardan juntos. Comprobante y WhatsApp son acciones explícitas desde el estado de cuenta, no ventanas abiertas automáticamente.
- Se conservan el logo, el WhatsApp oficial y las entradas pública y privada separadas. No se publicaron reglas, ni se cambió el proyecto Firebase. La configuración del ZIP queda pendiente de vincular a un entorno de pruebas aprobado.

## Pruebas locales
24 escenarios con Chromium, el portal y el RPM reales, y Firebase/equipos simulados: incluye clics en el mapa público e interno, filtros, checklist/PDF, acción y abono desde los botones reales del expediente, retorno, permiso simulado denegado, cuenta ausente, elección entre varias, cambio del saldo antes de confirmar, nuevo saldo, comprobante y perfil de consulta. También pasaron las 20 pruebas unitarias de jerarquía.
 
`node --test tests/*.test.cjs` y, con Playwright Python y Chromium, `python3 tests/browser-regression.py .`. Puede indicarse el ejecutable con `CHROMIUM_PATH`. No se probaron las reglas publicadas de un proyecto real, teselas externas, accesos de clientes, ni concurrencia real de Firestore. No usar en producción hasta validar esos puntos. Referencia para repetir con el SDK y permisos reales en local: https://firebase.google.com/docs/firestore/security/test-rules-emulator
