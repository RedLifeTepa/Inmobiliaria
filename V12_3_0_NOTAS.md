# V12.3.0 - Folios, apartados y contrato demostrativo

- Nuevas operaciones reciben folio OPE derivado del ID único de Firestore; los apartados reciben APA. No son folios secuenciales.
- Apartado: vigencia y anticipo propuesto. No registra cobro ni modifica por sí mismo el saldo de Cobranza.
- Contrato: borrador imprimible como PDF desde la ficha de Operaciones; requiere revisión jurídica.
- No se añadieron colecciones ni permisos nuevos.
- IMPORTANTE: el bloqueo atómico de disponibilidad frente a apartados simultáneos NO está implementado. No usar como reserva exclusiva hasta validar esa función.
- No se ha ejecutado prueba contra Firebase real ni prueba visual autenticada.
