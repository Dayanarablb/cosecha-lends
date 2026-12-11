# Resultados IA (D2/D7)

## D2 - Prueba YOLO preentrenado (COCO, clase `banana`)

**Fecha:** 2026-06-10  
**Script:** `backend/scripts/probar_yolo.py` (modelos `yolo11n.pt` y `yolo11s.pt`, conf 0.15/0.25/0.35/0.5, solo clase banana=46).

### Estado de la prueba
- Aun no hay fotos reales en `data/eval/` (depende de A1). El script esta listo y se corrio su verificacion de sintaxis; **falta ejecutarlo con las fotos de barraganete** apenas A1 entregue las primeras 5 imagenes.
- Comando: `pip install ultralytics` y luego `python backend/scripts/probar_yolo.py`. Genera imagenes con cajas y `data/eval/salidas/resumen_conteos.csv`.

### Que observar al correrlo (llenar con resultados reales)
| Caso | Que revisar |
|---|---|
| Frutos separados, buena luz | deberia detectarlos bien (baseline COCO) |
| Amontonados / en racimo | probable subconteo (cajas se fusionan) |
| Verdes / poco maduros | posible fallo por color distinto al banana COCO |
| Fondo complejo / lejos | falsos negativos; probar conf 0.15 |

### Umbral elegido
- **Pendiente** (definir tras correr sobre `data/eval/`). Criterio: maximizar detecciones correctas sin disparar falsos positivos; arrancar comparando conf 0.25 vs 0.35.

### Decision
- Si el preentrenado detecta razonablemente frutas separadas: mantenerlo para el MVP y ajustar solo el umbral (seguir con D3).
- Si falla de forma general en barraganete: avisar a Andy para activar plan B (S1 etiquetado + D9 fine-tuning).

## D7 - Evaluacion conteo automatico vs manual
- Script listo: `backend/scripts/evaluar_conteo.py` (lee `data/eval/conteos_manuales.csv`, calcula error absoluto por imagen y MAE, escribe detalle y agrega tabla aqui).
- Comando: `$env:PYTHONPATH='backend'; python backend/scripts/evaluar_conteo.py`
- **Pendiente de numeros reales**: falta que A1 entregue fotos + `conteos_manuales.csv` en `data/eval/`. Correr el script en cuanto esten para llenar la tabla con resultados reales.
