# V12.1 · Usuarios, roles, jerarquías, suspensión y permisos

## Matriz
- Superadministrador: visibilidad total; crea Administrador/Broker; eliminación excepcional.
- Administrador: crea Broker; supervisa estructura.
- Broker: crea Consultor/Asesor de su rama.
- Consultor/Asesor: crea Vendedor de su rama.
- Vendedor: no crea usuarios.
- Consulta: solo lectura en Firestore.

## Flujo de aceptación en Firebase de pruebas
1. Crear/confirmar un `users/{uid}` con rol `superadmin`.
2. Superadmin crea Broker y obtiene `USR-######` + enlace de activación.
3. Activar contraseña del Broker y entrar.
4. Broker crea Consultor. Debe fallar si intenta crear Broker/Administrador.
5. Consultor crea Vendedor. Debe fallar si intenta crear Consultor/Broker.
6. Suspender Vendedor: Authentication queda disabled y perfil `status=suspendido`.
7. Reactivar: Authentication vuelve a enabled sin perder historial.
8. Confirmar bitácora en `teamAudit`.

## Límite deliberado
V12.1 no restringe todavía CRM/Operaciones por rama. V12.2 añadirá `ownerUid/teamPath` y migración segura antes de aplicar esas reglas.
