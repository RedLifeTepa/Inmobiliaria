# Informe de pruebas — V12.1.0 Beta limpia

## Aprobado localmente
- `src/js/app.js`: sintaxis válida con `node --check`.
- `index.html` y `rpm/index.html`: sin IDs duplicados.
- Arranque HTTP local: ambas entradas responden correctamente.
- Portal público: no contiene `#rpmView` ni markup del ERP privado.
- Duplicados obsoletos `confi.html` y `portal/index.html`: retirados.
- Un solo listener de `#newAction`.
- Sin números WhatsApp demo hardcodeados.
- Sin siembra automática de propiedades demo.
- Sin fallback automático de 10 unidades TERRASER.
- Operaciones nuevas seleccionan inmueble por ID.
- Cargas privadas iniciales (CRM, Operaciones, Cobranza, Dashboard) condicionadas al modo ERP.
- Rol `consulta` separado como solo lectura en Firestore.
- Versiones visibles y cache-busting unificados en V12.1.0.
- README, ENTREGA, LICENSE y .gitignore presentes.

## Requiere validación en Firebase de pruebas
- Publicar las nuevas `firebase/firestore.rules`.
- Envío real de interesado anónimo y lectura desde RPM.
- Guardado de branding y WhatsApp con usuario administrador.
- CRUD completo con rol `consulta` para confirmar que no pueda escribir.
- Regresión completa CRM → Operación → Cobranza con datos reales.

## Riesgo documentado
El honeypot y validaciones reducen bots básicos, pero Firestore Rules no implementa rate limiting por IP. Para producción con exposición pública importante se recomienda Turnstile/reCAPTCHA o endpoint backend con rate limiting.
