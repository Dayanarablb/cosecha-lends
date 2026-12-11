# Guion de presentación de CosechaLens (10 minutos)

**Participantes:** Daya y Andy.

**Objetivo:** explicar el problema, mostrar el flujo, presentar el modelo de negocio como hipótesis y cerrar con lo que falta validar.

> La demo actual usa datos simulados en el frontend. No presentar sus cajas ni valores como resultados reales de YOLO. Decir siempre **“unidades visibles estimadas”**, no “conteo exacto”.

| Tiempo | Quién | Guion y acción |
| --- | --- | --- |
| 0:00–1:15 | Daya | **Problema.** “Somos CosechaLens. Partimos de una pregunta: ¿cómo puede un productor registrar y comunicar mejor un lote de barraganete cuando necesita revisar cuántas unidades se ven en una foto? Hoy planteamos que hacerlo manualmente puede tomar tiempo; todavía debemos comprobar con productores cuándo ocurre y cuánto les afecta. No venimos a prometer un conteo exacto: queremos ayudar a revisar una estimación visual.” |
| 1:15–2:20 | Andy | **Solución.** “CosechaLens organiza ese flujo en un lote: se agrega una foto, se muestra una estimación de unidades visibles, el productor puede revisar y corregir, y luego se prepara una ficha pública para compartir. La corrección no reemplaza el resultado original de la IA. La ficha no muestra datos privados y aclara que no es una certificación oficial.” |
| 2:20–5:40 | Andy opera; Daya explica | **Demo.** Mostrar el tablero con lotes de ejemplo. Crear un lote, adjuntar una foto de prueba y abrir el análisis. Señalar las cajas de ejemplo y la alerta de baja confianza; explicar que esta pantalla está en modo mock y que esos valores no provienen de YOLO. Ir a “Revisar y corregir”, cambiar el valor, guardar y mostrar que la corrección es un paso separado. Abrir la ficha pública de ejemplo y señalar el código público, el estado y el aviso de estimación visual. No mostrar datos privados ni afirmar que el QR del backend ya está conectado. |
| 5:40–6:50 | Daya | **Valor y límites.** “La propuesta es reducir fricción al registrar y revisar un lote, manteniendo al productor en control. El sistema solo busca apoyar con una estimación de unidades visibles: la luz, la distancia y los frutos tapados pueden afectar el resultado. No detectamos enfermedades ni certificamos calidad. Esta demo valida el recorrido de la interfaz, no la precisión del modelo.” |
| 6:50–8:10 | Andy | **Modelo de negocio.** “Aún no fijamos precios porque no hemos validado disposición de pago. Vamos a comparar tres opciones: plan por usuario para uso frecuente, pago por lote para uso ocasional y plan por volumen para asociaciones o centros de acopio. Para que el servicio sea sostenible también debemos medir alojamiento, almacenamiento, procesamiento y soporte. Elegiremos después de conversar con usuarios y medir el costo real por lote.” |
| 8:10–9:15 | Daya | **Validación pendiente.** “Queremos comprobar si el conteo manual es un problema frecuente, si la estimación revisable les ahorra tiempo, qué datos quieren compartir y qué modalidad de pago prefieren. También debemos probar fotos reales con distintas condiciones de luz, distancia y amontonamiento. No presentamos todavía resultados de precisión ni entrevistas como hechos.” |
| 9:15–10:00 | Ambos | **Cierre.** Daya: “Buscamos que el productor pueda revisar la información antes de compartirla.” Andy: “El siguiente paso es probar el flujo con productores de barraganete, medir sus necesidades y validar el costo y la utilidad. CosechaLens es una estimación visual de apoyo, no una certificación oficial. Gracias.” |

## Preparación de la demo

- Abrir el frontend con el modo mock habilitado y preparar una foto de prueba.
- Tener listo el recorrido: tablero → nuevo lote → análisis → corrección → ficha pública.
- Acordar quién opera el navegador (Andy) y quién narra el flujo (Daya).
- Si el backend o el modelo no están conectados, decirlo antes de mostrar los valores simulados.
- Reservar el último minuto para el cierre; no añadir funciones ni resultados que no estén implementados.
