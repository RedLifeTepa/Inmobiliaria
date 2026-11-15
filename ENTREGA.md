# Entrega RPM Inmobiliario V12.2.0

## Antes de publicar
1. Probar portal, mapa, filtros y formulario de interesados.
2. Probar login y rol administrador.
3. CRUD de propiedades y desarrollos.
4. CRM: alta, etapas, drag & drop, finalizados y archivados.
5. Operaciones: alta, edición, checklist, cierre/cancelación y disponibilidad por ID.
6. Cobranza: cuenta, abono, saldo, PDF y estado de cuenta.
7. Configuración: marca y WhatsApp.
8. Verificar consola sin `permission-denied` en el portal público.
9. HTTPS activo.

## Proyecto oficial Firebase
Cuando el cliente apruebe la beta:
1. Crear proyecto Firebase `inmobiliaria`.
2. Habilitar Authentication Email/Password y Firestore.
3. Publicar `firebase/firestore.rules`.
4. Crear primer usuario admin y `users/{UID}` con `role: administrador`.
5. Reemplazar solo `config/firebase-config.js` con la configuración del proyecto oficial.
6. No sembrar demos.
7. Cargar marca, WhatsApp y catálogo real desde el ERP.
