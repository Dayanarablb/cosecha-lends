"""
D7 - Evaluacion: compara conteo automatico vs manual.

Uso:
    python backend/scripts/evaluar_conteo.py

Lee data/eval/conteos_manuales.csv (columnas: archivo,conteo_manual,notas)
corre el Detector sobre cada imagen y calcula error absoluto y MAE.
Guarda la tabla en docs/resultados-ia.md (seccion D7) y un CSV detalle.
"""
import csv
from pathlib import Path

from app.inference import Detector

RAIZ = Path(__file__).resolve().parents[2]
DIR_EVAL = RAIZ / "data" / "eval"
CSV_MANUAL = DIR_EVAL / "conteos_manuales.csv"
CSV_SALIDA = DIR_EVAL / "salidas" / "evaluacion_detalle.csv"
DOC = RAIZ / "docs" / "resultados-ia.md"


def cargar_manual():
    filas = []
    with CSV_MANUAL.open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            filas.append({"archivo": row["archivo"].strip(), "manual": int(row["conteo_manual"])})
    return filas


def evaluar():
    if not CSV_MANUAL.exists():
        print("Falta data/eval/conteos_manuales.csv (lo genera A1).")
        return

    manual = cargar_manual()
    if not manual:
        print("El CSV manual esta vacio.")
        return

    detector = Detector()  # usa el modelo/umbral configurado en D3
    resultados = []
    for item in manual:
        img_path = DIR_EVAL / item["archivo"]
        if not img_path.exists():
            print(f"AVISO: no se encontro {img_path}, se omite.")
            continue
        detecciones = detector.detect(str(img_path))
        estimado = len(detecciones)
        error_abs = abs(estimado - item["manual"])
        resultados.append({
            "archivo": item["archivo"],
            "manual": item["manual"],
            "estimado": estimado,
            "error_abs": error_abs,
        })
        print(f"{item['archivo']}: manual={item['manual']} estimado={estimado} error={error_abs}")

    if not resultados:
        print("No hubo resultados para evaluar.")
        return

    mae = sum(r["error_abs"] for r in resultados) / len(resultados)
    print(f"\nMAE (error absoluto medio): {mae:.2f} sobre {len(resultados)} imagenes")

    # Guarda detalle en CSV
    CSV_SALIDA.parent.mkdir(parents=True, exist_ok=True)
    with CSV_SALIDA.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["archivo", "manual", "estimado", "error_abs"])
        w.writeheader()
        w.writerows(resultados)

    # Agrega tabla a docs/resultados-ia.md
    lineas = ["\n## D7 - Evaluacion conteo automatico vs manual\n", f"Modelo: `{detector.model_version}` | conf={detector.conf}\n\n", "| archivo | manual | estimado | error_abs |\n", "|---|---:|---:|---:|\n"]
    for r in resultados:
        lineas.append(f"| {r['archivo']} | {r['manual']} | {r['estimado']} | {r['error_abs']} |\n")
    lineas.append(f"\n**MAE:** {mae:.2f} (n={len(resultados)})\n")
    lineas.append("\nNotas: documentar falsos positivos/negativos y casos con frutos superpuestos.\n")

    with DOC.open("a", encoding="utf-8") as f:
        f.writelines(lineas)

    print(f"Detalle: {CSV_SALIDA}")
    print(f"Tabla agregada a: {DOC}")


if __name__ == "__main__":
    evaluar()
