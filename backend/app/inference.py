"""
Modulo de inferencia intercambiable (D3).

La API solo conoce la clase Detector. Asi se puede cambiar el modelo
(YOLO preentrenado, fine-tuned, etc.) sin tocar el resto del codigo.
"""
from typing import Any


class Detector:
    # Clase banana en el dataset COCO
    CLASE_BANANA = 46

    def __init__(self, model_path: str = "yolo11n.pt", conf: float = 0.25):
        # Guarda configuracion; el modelo se carga de forma perezosa (lazy)
        self.model_path = model_path
        self.conf = conf
        self.model_version = model_path
        self._model = None

    def _cargar_modelo(self):
        # Importa ultralytics aqui para no romper el CI si no esta instalado.
        if self._model is None:
            from ultralytics import YOLO

            self._model = YOLO(self.model_path)
        return self._model

    def detect(self, imagen) -> list[dict[str, Any]]:
        """
        Recibe una ruta de imagen (str/Path) o arreglo y devuelve detecciones.
        Cada deteccion: {x1, y1, x2, y2, conf} en pixeles.
        """
        try:
            model = self._cargar_modelo()
        except Exception:
            # Fallback demo: si no hay ultralytics/modelo, devuelve lista vacia
            # para que el flujo (subir-analizar-corregir) se pueda demostrar.
            self.model_version = f"{self.model_path} (no-disponible)"
            return []

        results = model.predict(
            source=imagen,
            conf=self.conf,
            classes=[self.CLASE_BANANA],
            verbose=False,
        )
        cajas = []
        for box in results[0].boxes:
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            cajas.append(
                {
                    "x1": round(float(x1), 2),
                    "y1": round(float(y1), 2),
                    "x2": round(float(x2), 2),
                    "y2": round(float(y2), 2),
                    "conf": round(float(box.conf[0]), 4),
                }
            )
        return cajas
