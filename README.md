# YB LUXE LIVING INMOBILIARIA · RPM 12.2.8 preliminar

## Puntos de entrada
- `index.html`: sitio público.
- `confi.html`: panel de operación interno; se abre con su enlace directo y requiere una cuenta con perfil autorizado en Firebase.
- No hay botones o enlaces que conecten ambas páginas. El antiguo `rpm/index.html` no forma parte de esta entrega. Al actualizar el alojamiento, retirar esa copia vieja y compartir la nueva URL interna sólo con el equipo.

La separación de las páginas no reemplaza la autenticación ni los permisos de la base de datos. El catálogo y el panel comparten los recursos visuales y la configuración de conexión; el catálogo consulta colecciones públicas y permite recopilar una solicitud de interés.

## Ejecución
Desde esta carpeta, ejecutar `python3 -m http.server --bind 127.0.0.1 8080` y abrir `http://127.0.0.1:8080/index.html` y `http://127.0.0.1:8080/confi.html`. No usar `file://`.

El ZIP no se conecta automáticamente al Firebase de pruebas que venía en 12.2.5. Para una demostración con datos, configura en `config/firebase-config.js` un proyecto dedicado y aprobado, con Authentication Email/Password, perfiles `users/{UID}` y las reglas verificadas de ese entorno. No uses una cuenta de servicio en el navegador, ni publiques datos del cliente para hacer las pruebas. Ve [ENTREGA.md](ENTREGA.md) para los pasos y [DIAGNOSTICO.md](DIAGNOSTICO.md) para los resultados y límites.

En un alojamiento estático se pueden servir las dos páginas, pero la gestión de equipos necesita un proceso Node aparte y un proxy a `/api/team/*` en el mismo dominio. Ve [backend/README.md](backend/README.md). Las pruebas locales de regresión pueden verificar la interfaz sin Firebase ni el servicio real; no son una réplica de las reglas desplegadas.

## Versión 12.2.7
Ver [Cambios y pruebas 12.2.7](V12_2_7_MAPAS_EXPEDIENTES.md) y la [lista de salida](ENTREGA.md). El diagnóstico anterior de 12.2.6 se conserva como comparativo.

## Versión 12.2.8: perfiles, aislamiento y recuperación
- Ver [entrega y salida a piloto](ENTREGA.md) y [guía del servicio de equipos](backend/README.md).
- Para una prueba local: instala Node.js, Java, Firebase CLI, el paquete web Firebase 10.12.2, Python Playwright con Chromium, y ejecuta `npm ci` en `backend/`. Configura `FIREBASE_WEB_DIST` a la carpeta del paquete Firebase que contiene los JS compat. Si usas un Chromium propio, define `CHROMIUM_PATH`.
- Para el ensayo completo (proyecto ficticio; importa y exporta sólo datos sintéticos):
  ```bash
  firebase emulators:exec --project demo-rpm128 --config firebase.local.json \
    --only auth,firestore --export-on-exit=./ruta-privada/qa-backup \
    "tests/run-emulator-pilot.sh"
  firebase emulators:exec --project demo-rpm128 --config firebase.local.json \
    --only auth,firestore --import=./ruta-privada/qa-backup \
    "tests/run-emulator-pilot.sh restore"
  ```
- Las 20 pruebas unitarias se ejecutan con `node --test tests/*.test.cjs`. La regresión de interfaz simulada se ejecuta con `python3 tests/browser-regression.py .`. Las pruebas de emulador no requieren ni admiten bases productivas.
