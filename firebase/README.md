# Firebase · RPM 12.2.8

- `firestore.rules` habilita aislamiento de CRM, expedientes y cobranza, y rechaza acceso con un perfil suspendido. La bandeja pública de solicitudes sin asignar se limita a Administración; el visitante sólo crea su solicitud. Las colecciones históricas `leads` y `clients` se limitan también a Administración.
- `firestore.indexes.json` lista los índices que prevé la 12.2.8. Integra los necesarios con los que ya use tu proyecto; no borres índices existentes. Espera el estado habilitado y prueba contra el entorno de pruebas, porque el emulador no exige índices compuestos como el servicio administrado.
- La configuración SDK del navegador vive únicamente en `config/firebase-config.js`; no es una cuenta de servicio.
- La versión no almacena comprobantes en Firebase Storage: se generan con los datos de Authentication/Firestore y los registros de pago. Imágenes o documentos alojados externamente se respaldan aparte.
- El emulador local usa `firebase.local.json` y un proyecto `demo-` sin acceso a servicios reales. Ver las instrucciones de pruebas en `../README.md`.
