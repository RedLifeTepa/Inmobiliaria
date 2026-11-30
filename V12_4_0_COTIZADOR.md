# V12.4.0 - Cotizador inmobiliario

Cotizador publico y administrativo sin nuevas colecciones de Firestore. El portal consulta exclusivamente `publicProperties`; el ERP consulta `properties` sujeto a las reglas existentes. Calcula enganche, saldo, mensualidad, intereses y total bajo tasa fija o pago directo sin intereses. PDF mediante impresion del navegador.

**Limitaciones:** las cotizaciones no se guardan aun en Firestore, no generan folio COT ni se vinculan automaticamente al CRM; se deben confirmar las condiciones comerciales y gastos no incluidos. El PDF es una estimacion, no oferta vinculante.

**Pruebas manuales:** portal y ERP, inmueble publico, 0% de interes, 100% de enganche, validaciones negativas, PDF y compatibilidad movil.
