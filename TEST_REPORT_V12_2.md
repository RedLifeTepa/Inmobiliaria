# Informe de pruebas · V12.2.0 CRM jerárquico

## Aprobado localmente
- 20/20 pruebas Node: política de usuarios V12.1 + visibilidad jerárquica CRM V12.2.
- `src/js/app.js` pasa `node --check`.
- `backend/server.cjs` pasa `node --check`.
- `index.html` y `rpm/index.html` sin IDs duplicados.
- Portal público sin modales CRM ni acceso visible al ERP.
- Vendedor: política esperada = solo contactos cuyo `teamPath` contiene su UID.
- Consultor/Broker: visibilidad descendiente por `teamPath`.
- Admin/Superadmin: visibilidad global, incluidos históricos sin asignar.
- Contactos nuevos guardan ownerUid/ownerName/brokerUid/teamPath.
- Actividades nuevas y cambios de etapa conservan la misma propiedad jerárquica.
- Al asignar un contacto histórico desde Admin se migran sus actividades históricas.

## Pendiente de prueba real
- Publicación/compilación de reglas V12.2 en Firebase de pruebas.
- Consultas reales `array-contains` con cuentas Vendedor/Consultor/Broker.
- Backend Firebase Admin activo en el servidor.
- Prueba de regresión real con datos actuales del CRM.

No se declara producción hasta completar `V12_2_PRUEBAS.md` en el Firebase de pruebas.
- Arranque HTTP local verificado: `index.html` = 200 y `rpm/index.html` = 200.
