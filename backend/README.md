# Servicio V12.1 · Usuarios y jerarquías

Este servicio debe ejecutarse **solo en el servidor HTTPS de la inmobiliaria**. Usa Firebase Admin SDK para crear/suspender cuentas sin exponer credenciales administrativas al navegador.

## Instalación
1. Instala Node.js 20+.
2. En `backend/`: `npm install`.
3. Configura credenciales de Firebase Admin mediante `GOOGLE_APPLICATION_CREDENTIALS` apuntando al JSON de cuenta de servicio **fuera del directorio público**.
4. Ejecuta `npm test` y después `npm start`.
5. Publica `/api/team/*` detrás del mismo dominio del RPM (proxy inverso a `127.0.0.1:8080`).

No subas el JSON de cuenta de servicio al repositorio.
