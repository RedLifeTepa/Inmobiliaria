# Informe de pruebas — V12.1.0 Usuarios y jerarquías

## Aprobado localmente
- `node --check src/js/app.js`: PASS.
- `node --check backend/team-policy.cjs`: PASS.
- `node --check backend/server.cjs`: PASS.
- 10/10 pruebas unitarias de jerarquía: PASS.
- Alias `admin → administrador` y `asesor → consultor`: PASS.
- Superadmin crea Administrador/Broker, no otro Superadmin: PASS.
- Administrador crea Broker únicamente: PASS.
- Broker crea Consultor únicamente: PASS.
- Consultor/Asesor crea Vendedor únicamente: PASS.
- Vendedor no crea usuarios: PASS.
- Un Broker no administra ramas ajenas: PASS.
- Un usuario suspendido no administra equipo: PASS.
- Normalización de nombre/correo/teléfono: PASS.
- `index.html` y `rpm/index.html` sin IDs duplicados: PASS.
- Un solo portal y un solo admin: PASS.
- Portal sin enlace visible al ERP: PASS.
- `consulta` permanece fuera de `isWriter()`: PASS.
- Escritura cliente sobre `users`, `teamAudit` y `counters` bloqueada; aprovisionamiento reservado al Admin SDK: PASS estructural.
- Regla de Interesados conserva la corrección de timestamps validada en Firebase: PASS estructural.
- Arranque HTTP estático de `index.html` y `rpm/index.html`: PASS.

## Pendiente de prueba en servidor/Firebase real
- `npm install` del backend no pudo completarse en este entorno por timeout de red.
- Crear usuario real en Firebase Authentication con Admin SDK.
- Generar enlace real de activación de contraseña.
- Suspender/reactivar Authentication y confirmar bloqueo/recuperación de acceso.
- Confirmar escritura de `teamAudit` y contador `USR-######` contra el Firebase de pruebas.
- Confirmar proxy HTTPS `/api/team/*` en el servidor propio.

## Límite de V12.1
La propiedad jerárquica de CRM/Operaciones no se activa todavía. Se implementará en V12.2 tras migrar los registros con `ownerUid/teamPath`, evitando ocultar datos históricos existentes.
