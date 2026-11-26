# RPM V12.2.2 - correcciones y pruebas

- Nueva accion: escucha delegada del boton #newAction, sin listeners duplicados.
- CRM: eliminacion logica de prospectos solo para superadmin/administrador, con dos confirmaciones; se conservan Firestore e historial.
- Fotografias: URLs ilustrativas de Unsplash para ocho inmuebles de ejemplo cuando no tengan imagen; nunca reemplazan una URL real guardada. Requieren internet y disponibilidad del tercero.
- Cache busting en Index y RPM: V12.2.2.

## Pruebas pendientes en Firebase
1. Abrir Nueva accion en cada panel y ejecutar cada acceso.
2. Eliminar prospecto con admin; cancelar en cada paso; confirmar y recargar.
3. Comprobar que un vendedor no pueda eliminar y que los registros y actividades sigan en Firestore.
4. Comprobar que el catalogo use imagenes reales cuando existan y fotos ilustrativas solo en los ejemplos.

## Nota
La eliminacion es logica, no borra datos. No se agregan registros demo a Firestore.
