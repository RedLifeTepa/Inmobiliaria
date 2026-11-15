# RPM Inmobiliario V12.1.0 — Gestión de equipos (entrega técnica de prueba)

## Alcance implementado
- Conserva los módulos y archivos de V12.0.6.8 BETA; no borra datos.
- Nueva pantalla **Usuarios y equipos** en `rpm/index.html` y `confi.html`.
- Jerarquía segura: superadministrador > administrador > broker > consultor > vendedor. Admin puede crear brokers; broker consultores; consultor vendedores. Superadmin puede crear administradores y brokers.
- Backend separado (`backend/server.cjs`) usando Firebase Admin SDK: creación de cuentas, folio `USR-000001` mediante transacción, enlace de activación de contraseña, consulta de descendientes, suspensión/reactivación y bitácora `teamAudit`.
- No existe eliminación de usuarios en el API. No se exponen contraseñas ni claves privadas al navegador.
- Roles nuevos **no tienen todavía acceso al CRM/operaciones/cobranza**. La visibilidad jerárquica de esos registros es parte de V12.2; las reglas deniegan acceso a estos módulos para roles nuevos mientras se completa el aislamiento. No habilitar esos módulos para equipos sin completar V12.2.

## Requisitos de despliegue
1. **No sobrescribas las reglas de Firestore actuales a ciegas**. El archivo `firebase/firestore.rules` parte del ZIP BETA, que puede ser anterior a las reglas que ya publicaste para `publicLeads`. Combina exclusivamente los cambios de V12.1 en `isStaff`, `isAdmin` y `/users` con las reglas que actualmente funcionan; prueba las reglas antes de publicar.
2. Servidor Node.js 20+ en tu servidor propio, con `npm install --omit=dev` dentro de `backend/`. Configura `GOOGLE_APPLICATION_CREDENTIALS` con la ruta a una credencial de servicio **solo en el servidor**, fuera de la carpeta pública. Alternativamente utiliza credenciales de aplicación de Google Cloud. No subir credenciales a GitHub ni al hosting público.
3. Ejecuta `node backend/server.cjs` y configura el proxy HTTPS de tu servidor para dirigir `/api/team/*` a `http://127.0.0.1:8080/api/team/*`. El frontend y la API deben compartir origen; no publiques el puerto 8080 directamente.
4. Mantén los archivos `backend/`, `tests/` y credenciales fuera del directorio público del hosting. Publica solo HTML/CSS/JS/config/assets/rpm/portal.
5. Los usuarios existentes en `/users/{uid}` conservan su rol. Para designar el superadministrador inicial, un administrador autorizado del proyecto debe actualizar manualmente el rol de su propia cuenta en Firestore tras validar su identidad. El API nunca permite crear otro superadministrador.
6. El nuevo usuario recibe un enlace de activación generado por Firebase. El sistema lo muestra al superior para entrega privada; **no envía correo automáticamente**. La contraseña la establece el nuevo usuario mediante el enlace.

## Pruebas automáticas ejecutables
`node --test tests/*.test.cjs` desde la raíz del ZIP. `node --check src/js/app.js` y `node --check backend/server.cjs`.

## Limitaciones de validación
Las pruebas de código y navegador no equivalen a una prueba contra tu Firebase real ni a una auditoría de seguridad de producción. Las altas, activaciones, suspensiones y permisos efectivos requieren el backend desplegado y pruebas con cuentas de prueba en tu proyecto. No se debe declarar V12.1 estable hasta entonces.

## Deuda técnica previa detectada
La BETA de origen contiene un error de tipo en algunos `checklist` de operaciones y errores de permisos en la configuración WhatsApp. No se consideran reparados por la implementación de usuarios; se deben tratar en la estabilización del módulo correspondiente sin borrar registros.

## Resultados de la revisión interna
- 12 pruebas automatizadas de políticas e integridad: **12 aprobadas**.
- Sintaxis JavaScript del frontend y backend: **aprobada**.
- Existencia de la pantalla de usuarios en ambos accesos administrativos: **verificada**.
- Prueba de interfaz en Chromium: **no ejecutable**; el entorno de pruebas bloquea la navegación a páginas locales. No se declara aprobada.
- Pruebas reales de Firebase Authentication, Firestore, aprovisionamiento, suspensión y activación: **pendientes de entorno conectado**.

**Esta entrega es candidata técnica para pruebas, no una versión de producción ni un CRM jerárquico terminado.**
