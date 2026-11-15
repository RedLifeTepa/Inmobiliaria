# V12.2.0 · Pruebas de CRM jerárquico

## Flujo de aceptación en Firebase de pruebas
1. Publicar `firebase/firestore.rules` de V12.2.0.
2. Mantener activo el backend V12.1 (`/api/team`).
3. Crear/usar una cadena Superadmin > Administrador > Broker > Consultor > Vendedor.
4. Como Vendedor, crear un contacto CRM. Debe quedar con `ownerUid`, `ownerName`, `brokerUid` y `teamPath`.
5. El mismo Vendedor debe ver ese contacto tras recargar.
6. Otro Vendedor de la misma rama no debe verlo.
7. El Consultor superior debe verlo.
8. El Broker superior debe verlo.
9. Administrador/Superadmin deben verlo.
10. Mover la tarjeta por Kanban y verificar persistencia e historial.
11. Finalizar, archivar y restaurar; el historial debe seguir visible a la misma rama.
12. Para un contacto histórico sin `teamPath`, entrar como Admin, editarlo y asignar responsable. Tras guardar debe aparecer a la rama elegida y sus actividades históricas deben migrarse.

## Importante
Las reglas de Firestore no son filtros. Por eso los perfiles no administrativos consultan `crmContacts` y `crmActivities` con `where('teamPath','array-contains', UID)`; no se descarga primero toda la colección para filtrarla en el navegador.
