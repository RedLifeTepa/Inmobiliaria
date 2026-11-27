# Entrega y salida a piloto · RPM 12.2.8

**La 12.2.8 sí requiere su propio archivo de reglas de Firestore**, a diferencia de 12.2.7. No lo publiques primero en producción.

## En un entorno de pruebas dedicado
1. Conserva el ZIP y configuración anterior y prepara recuperación de Firestore y Authentication. El JSON del botón «Respaldo operativo» es una exportación de diagnóstico, no reemplaza un respaldo de recuperación.
2. Revisa el proyecto, operadores, dependencias y permisos. Ejecuta la prevalidación de propiedad o realiza el piloto con datos ficticios de principio a fin. No copies contactos reales a entornos no aprobados.
3. Sigue `backend/README.md`, configura SDK web y servicio de equipos contra el mismo proyecto. Publica las reglas `firebase/firestore.rules` únicamente en el proyecto de pruebas. Sirve ambos HTML de forma independiente, con sus recursos y versión coherentes. No sirvas ZIP, `tests/`, credenciales ni `backend/`.
4. Prueba que el navegador llega a `/api/team/me` en el mismo dominio. Luego valida alta, activación, login nuevo, suspensión y nuevo login rechazado, además del flujo completo de catálogo a abono, en desktop y móvil.
5. Para usar datos anteriores: el script de inventario lista los registros sin vínculo/propietario y propuestas de cambios; **no escribe**. Los registros sin ruta de equipo quedan accesibles sólo para Administración. Revisa también las rutas existentes antes de publicar estas reglas. No infieras responsable a partir de teléfonos ni nombres; revisa registros y conserva el enlace original con el prospecto cuando exista. Un operador autorizado debe conciliar datos legados antes de abrir acceso a equipos; repite todas las verificaciones con los datos migrados.
6. Probar restauración a un destino limpio, no sobre la base que atiende a clientes. Esta entrega prueba restauración local de Auth/Firestore. Los PDFs se generan desde los datos del expediente y pago; esta beta no guarda PDFs en Firebase Storage. Imágenes u otros archivos alojados fuera de Firebase requieren su propia copia.
7. Sólo tras esos controles programa cambio coordinado de frontend, reglas y API. Mantén producción sin modificar hasta tener aprobación. Si falla, protege el acceso, conserva registros nuevos y no reinstales reglas antiguas más permisivas solo para destrabar una pantalla.
