"""
D2 - Prueba rapida de YOLO preentrenado (COCO) sobre fotos de barraganete.

Uso (desde la raiz del repo):
    python backend/scripts/probar_yolo.py

Requiere: pip install ultralytics
- Lee imagenes de data/eval/
- Prueba yolo11n y yolo11s con conf 0.15 a 0.5
- Guarda imagenes con cajas y un resumen CSV en data/eval/salidas/
"""
from pathlib import Path
import csv

from ultralytics import YOLO

# Rutas base (relativas a la raiz del repo)
RAIZ = Path(__file__).resolve().parents[2]
DIR_EVAL = RAIZ / "data" / "eval"
DIR_SALIDAS = DIR_EVAL / "salidas"

# Modelos COCO preentrenados a comparar (n = rapido, s = un poco mas preciso)
MODELOS = ["yolo11n.pt", "yolo11s.pt"]
# Umbrales de confianza a probar
UMBRALES = [0.15, 0.25, 0.35, 0.5]
# En COCO la clase "banana" es el id 46
CLASE_BANANA = 46


def listar_imagenes():
    # Toma imagenes comunes dentro de data/eval/
    exts = {".jpg", ".jpeg", ".png", ".webp"}
    return sorted([p for p in DIR_EVAL.iterdir() if p.suffix.lower() in exts])


def correr_prueba():
    imagenes = listar_imagenes()
    if not imagenes:
        print("No hay imagenes en data/eval/. Agrega fotos (A1) y vuelve a correr.")
        return

    DIR_SALIDAS.mkdir(parents=True, exist_ok=True)
    resumen = []

    for nombre_modelo in MODELOS:
        print(f"\nCargando modelo {nombre_modelo} ...")
        model = YOLO(nombre_modelo)  # descarga el peso preentrenado si no existe

        for conf in UMBRALES:
            for img_path in imagenes:
                # Ejecuta la deteccion filtrando solo la clase banana
                results = model.predict(
                    source=str(img_path),
                    conf=conf,
                    classes=[CLASE_BANANA],
                    verbose=False,
                )
                r = results[0]
                cajas = r.boxes
                conteo = len(cajas)

                # Guarda imagen con las cajas dibujadas
                nombre_salida = f"{img_path.stem}_{nombre_modelo.replace('.pt','')}_conf{conf}.jpg"
                r.save(filename=str(DIR_SALIDAS / nombre_salida))

                resumen.append({
                    "imagen": img_path.name,
                    "modelo": nombre_modelo,
                    "conf": conf,
                    "conteo_detectado": conteo,
                })
                print(f"{img_path.name} | {nombre_modelo} conf={conf} -> {conteo} platanos")

    # Guarda resumen en CSV para comparar umbrales/modelos
    csv_path = DIR_SALIDAS / "resumen_conteos.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["imagen", "modelo", "conf", "conteo_detectado"])
        writer.writeheader()
        writer.writerows(resumen)

    print(f"\nListo. Imagenes con cajas y resumen en: {DIR_SALIDAS}")
    print(f"Resumen CSV: {csv_path}")


if __name__ == "__main__":
    correr_prueba()
