# RPM Inmobiliario — V12.2.0 Beta limpia

Sistema inmobiliario estático con catálogo público, mapa Leaflet, captación de interesados y ERP interno con inventario, desarrollos, CRM, operaciones, cobranza, reportes, automatizaciones, mapas/zonas y respaldo.

## Entradas oficiales

- **Portal público:** `/index.html`
- **ERP privado:** `/rpm/index.html` (acceso directo; no se enlaza desde el portal público)
- `confi.html` y `portal/index.html` fueron retirados por ser duplicados obsoletos.

## Firebase de pruebas

La beta usa temporalmente `quiniela-mundial-417fa`. Toda la configuración está centralizada en `config/firebase-config.js`. **No crear todavía el proyecto oficial.**

Cuando se apruebe la beta, crear en Firebase el proyecto **inmobiliaria**, habilitar Authentication (Email/Password) y Firestore, publicar `firebase/firestore.rules`, crear el primer usuario administrador y su documento `users/{UID}`, y finalmente sustituir únicamente `window.RPM_FIREBASE_CONFIG` en `config/firebase-config.js`.

## Ejecutar localmente

No abrir con `file://`. Desde la raíz usa cualquier servidor HTTP, por ejemplo:

```bash
python3 -m http.server 8080
```

Abre `http://localhost:8080/` para el portal y `http://localhost:8080/rpm/` para el ERP.

## Primer administrador

1. Firebase Console → Authentication → habilitar Email/Password.
2. Crear el usuario administrador.
3. Copiar su UID.
4. Firestore → colección `users` → documento con ID igual al UID.
5. Campos mínimos: `name` (string) y `role` = `administrador`.
6. Publicar `firebase/firestore.rules`.
7. Iniciar sesión en `/rpm/`.

## Datos demo

La aplicación **no siembra demos automáticamente**. Las propiedades demo pueden permanecer en el Firebase de pruebas, pero el proyecto oficial del cliente debe iniciar vacío. TERRASER y sus unidades deben existir como registros reales en Firestore si se desean mostrar.

## Marca y WhatsApp

En RPM → Configuración se define nombre, URL del logotipo y WhatsApp oficial. El portal no usa números de respaldo hardcodeados: si WhatsApp no está configurado, muestra un estado claro.

## Archivos e imágenes

Por decisión del proyecto, esta beta no depende de Firebase Storage. Los archivos reales se alojarán en el servidor propio. `assets/property-placeholder.svg` sirve como respaldo local. Evitar URLs de terceros en la entrega final.

## Seguridad

- Deny-by-default en Firestore.
- `consulta`: solo lectura.
- Administración de settings: solo `admin`/`administrador`.
- Leads públicos: solo creación validada; lectura/modificación requiere personal autorizado.
- El formulario público incluye validación y honeypot básico. Un CAPTCHA/Turnstile sigue recomendado para producción si el volumen lo requiere.

## Entrega / despliegue

Consulta `ENTREGA.md` para checklist de servidor, Firebase, HTTPS y pruebas de aceptación.


## V12.1 · Usuarios y jerarquías
El RPM incluye administración jerárquica mediante un servicio seguro en `backend/`. Consulta `backend/README.md` y `V12_1_PRUEBAS.md`. No expongas credenciales Firebase Admin en el frontend.

## V12.2.0 · CRM jerárquico
El CRM ahora asigna cada contacto a un usuario por UID y guarda `ownerUid`, `ownerName`, `brokerUid` y `teamPath`. Vendedores consultan únicamente sus contactos; Consultores y Brokers ven descendientes; Administrador y Superadministrador conservan vista global. Los contactos históricos sin `teamPath` no se eliminan: un administrador los asigna una vez desde Editar ficha para migrarlos a la rama correcta.

Antes de activar V12.2 publica `firebase/firestore.rules`, mantén disponible el servicio `backend/` de V12.1 y ejecuta `V12_2_PRUEBAS.md`.
