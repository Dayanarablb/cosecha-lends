# Pruebas de funcionamiento

## Alcance

Pruebas ejecutadas el 11 de diciembre de 2026 en el frontend React/Vite, con `VITE_USE_MOCK` en su valor predeterminado. Este checkout no incluye el backend ni un modelo YOLO conectado; por eso los resultados de análisis son simulados. Las pruebas de carga y análisis no demuestran validación del archivo en servidor ni precisión del modelo.

La compilación `npm run build` terminó correctamente antes de estas pruebas.

## Casos ejecutados

| # | Caso | Resultado esperado | Resultado obtenido | Estado y evidencia |
| --- | --- | --- | --- | --- |
| 1 | Intentar analizar sin seleccionar una foto. | Mostrar un aviso y no iniciar el análisis. | Se mostró “Selecciona una fotografía antes de analizar.” y la página permaneció en el formulario. | Aprobado. [Captura](./evidencias-a10/01_sin_foto.png) |
| 2 | Subir una foto JPEG válida (`img01.jpg`). | Guardar el lote y abrir el análisis. | El flujo abrió el análisis mock y mostró 3 unidades visibles estimadas y 1 detección de baja confianza. No es una salida de YOLO. | Aprobado, solo flujo de interfaz. [Captura](./evidencias-a10/02_foto_valida_mock.png) |
| 3 | Intentar subir un archivo de texto (`modelo-negocio.md`). | Rechazar el archivo y no analizarlo. | El frontend mock aceptó el archivo y mostró el resultado fijo de 3 detecciones; la previsualización no pudo cargarlo. No hay backend que valide el contenido. | Fallido; validación pendiente en el backend. [Captura](./evidencias-a10/03_archivo_no_imagen.png) |
| 4 | Enviar una imagen sin plátanos (captura del tablero). | No mostrar detecciones de plátano. | El mock devolvió sus 3 detecciones fijas y 1 de baja confianza, igual que con una foto válida. Este resultado no permite evaluar el modelo real. | No verificable en mock; requiere conectar el modelo. [Captura](./evidencias-a10/04_foto_sin_platanos_mock.png) |
| 5 | Aumentar la corrección de 3 a 4 y guardarla. | Guardar la corrección aparte y conservar el valor original de IA. | El formulario mostró 4; al guardar, el lote quedó “Revisado” y conservó 3 como unidades visibles estimadas originales. | Aprobado en mock. [Captura](./evidencias-a10/05_correccion_mas.png) |
| 6 | Disminuir la corrección de 3 a 2 y guardarla. | Guardar la corrección aparte y conservar el valor original de IA. | El formulario mostró 2; al guardar, el lote quedó “Revisado” y conservó 3 como unidades visibles estimadas originales. | Aprobado en mock. [Captura](./evidencias-a10/06_correccion_menos.png) |
| 7 | Abrir la ficha pública del lote corregido. | Mostrar los datos públicos y el aviso; no exponer datos privados. | La ficha mostró código público, cultivo, variedad, fecha, estado, estimación visual y aviso. No mostró el propietario. | Aprobado en mock. [Captura](./evidencias-a10/07_ficha_publica.png) |

## Pendiente antes de validar el flujo completo

- Conectar el backend para comprobar la validación real de archivos no-imagen.
- Conectar el modelo para repetir los casos con y sin plátanos y registrar resultados reales.
- Repetir estas pruebas contra la integración de `develop` antes de presentar la demo.

La captura [inicio.png](./evidencias-a10/inicio.png) es una imagen de interfaz usada únicamente como entrada negativa de prueba; no forma parte del conjunto de fotos de evaluación.
