# Modelo de negocio de CosechaLens

> Este modelo es una propuesta inicial. No se han validado todavía los precios ni la disposición de pago con productores.

## Usuarios objetivo

- **Usuario principal:** productores de plátano barraganete que registran y revisan sus lotes desde un teléfono.
- **Usuarios de apoyo:** asociaciones o centros de acopio que acompañan a varios productores y necesitan organizar información de lotes.
- **Consulta pública:** una persona que recibe el enlace o QR de una ficha compartida. La ficha no expone datos privados ni es una certificación oficial.

Estos segmentos son hipótesis para el piloto, no resultados de un estudio de mercado.

## Problema que queremos validar

Planteamos que contar manualmente los frutos visibles en una foto puede tomar tiempo y que el productor podría beneficiarse de registrar el lote, revisar una estimación visual y corregirla antes de compartirla. Falta confirmar con productores cuándo ocurre este problema, cuánto les afecta y si una foto representa bien el lote.

## Propuesta de valor

CosechaLens permite crear un lote, adjuntar una foto, obtener una estimación de **unidades visibles estimadas**, revisar y corregir el resultado, y compartir una ficha pública mediante un código o QR cuando el backend esté conectado.

La corrección humana se conserva aparte del resultado original de la IA. La estimación no es un conteo exacto, no detecta enfermedades y no constituye una certificación oficial.

## Ingresos posibles

Son alternativas que se deben probar; todavía no son precios ni planes aprobados:

1. **Plan por usuario:** suscripción para productores que usan CosechaLens regularmente.
2. **Pago por lote:** cobro por cada lote o análisis guardado, para uso ocasional.
3. **Plan por volumen:** tarifa para asociaciones o centros de acopio según la cantidad de productores o lotes.

En entrevistas y un piloto se debe comparar qué forma de pago es más comprensible y cuánto valor percibe cada tipo de usuario. No fijaremos precios hasta recoger esa evidencia.

## Sostenibilidad operativa

Para sostener el servicio habría que cubrir alojamiento, almacenamiento de imágenes, procesamiento de análisis, mantenimiento, soporte y generación de fichas o códigos QR. Los costos reales aún no se han medido.

El plan por usuario puede ayudar a prever ingresos; el pago por lote puede relacionar el cobro con el procesamiento y almacenamiento utilizados; el plan por volumen puede repartir el soporte entre varios productores. Antes de escoger un modelo, mediremos frecuencia de uso, costo por lote y capacidad de pago. El MVP local con SQLite no representa todavía el costo de operar un servicio en producción.

## Hipótesis pendientes de validar

| Hipótesis | Cómo comprobarla |
| --- | --- |
| El conteo visual manual es un problema frecuente para los productores objetivo. | Conversar con productores de barraganete y preguntar por su proceso actual y frecuencia. |
| Una estimación visual revisable ahorra tiempo sin quitarle al productor el control del resultado. | Observar a productores usando fotos reales y registrar dónde revisan o corrigen la estimación. |
| La ficha compartible ayuda a comunicar información útil del lote. | Pedir a productores y a quienes reciben la ficha que expliquen qué información les sirve y qué datos no compartirían. |
| El pago por usuario, por lote o por volumen encaja con distintos patrones de uso. | Presentar las tres opciones en entrevistas y después probar una oferta piloto, sin asumir aceptación. |
| Las condiciones de luz, distancia, amontonamiento y conectividad permiten usar el flujo en campo. | Probar con fotos del conjunto de evaluación y observar el flujo con usuarios en sus condiciones habituales. |

No contamos todavía con entrevistas, resultados de precisión del modelo ni evidencia de disposición de pago. Esos resultados deben documentarse cuando se obtengan.
