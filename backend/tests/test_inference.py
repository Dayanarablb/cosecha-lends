# Pruebas del modulo de inferencia (D3).
# No se carga YOLO real: se usa un modelo falso para probar la logica.
from types import SimpleNamespace

from app.inference import Detector


class FakeTensor:
    # Simula un tensor de ultralytics con .tolist() y acceso por indice.
    def __init__(self, data):
        self.data = data

    def tolist(self):
        return self.data

    def __getitem__(self, idx):
        return FakeTensor(self.data[idx])

    def __float__(self):
        return float(self.data)


class FakeBoxes:
    def __init__(self):
        # Dos cajas de ejemplo
        self.xyxy = [FakeTensor([10, 20, 30, 40]), FakeTensor([50, 60, 70, 80])]
        self.conf = [FakeTensor(0.91), FakeTensor(0.42)]

    def __len__(self):
        return len(self.xyxy)

    def __iter__(self):
        # Cada "box" expone xyxy[0] y conf[0] como el objeto real
        for i in range(len(self.xyxy)):
            yield SimpleNamespace(xyxy=[self.xyxy[i]], conf=[self.conf[i]])


class FakeModel:
    def predict(self, source, conf, classes, verbose):
        # Devuelve una estructura parecida a la de ultralytics
        return [SimpleNamespace(boxes=FakeBoxes())]


def test_detect_devuelve_cajas_con_formato_esperado():
    detector = Detector(model_path="fake.pt", conf=0.25)
    detector._model = FakeModel()  # inyecta modelo falso (sin cargar YOLO real)

    detecciones = detector.detect("imagen.jpg")

    assert len(detecciones) == 2
    assert detecciones[0] == {"x1": 10.0, "y1": 20.0, "x2": 30.0, "y2": 40.0, "conf": 0.91}
    assert detecciones[1]["conf"] == 0.42
    # campos esperados en cada deteccion
    for d in detecciones:
        assert set(d.keys()) == {"x1", "y1", "x2", "y2", "conf"}


def test_detector_expone_version_y_config():
    detector = Detector(model_path="yolo11n.pt", conf=0.3)
    assert detector.model_version == "yolo11n.pt"
    assert detector.conf == 0.3
    assert detector.CLASE_BANANA == 46
