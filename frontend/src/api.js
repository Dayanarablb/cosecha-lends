const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

let mockLots = [
  {
    id: 1,
    public_code: "CL-DEMO01",
    owner: "Productor demo",
    cultivo: "Plátano",
    variedad: "Barraganete",
    fecha: "2026-12-10",
    estado: "Revisado",
    count_estimate: 3,
    photos_analyzed: 1,
  },
  {
    id: 2,
    public_code: "CL-DEMO02",
    owner: "Productor demo",
    cultivo: "Plátano",
    variedad: "Barraganete",
    fecha: "2026-12-09",
    estado: "Pendiente de revisión",
    count_estimate: 5,
    photos_analyzed: 2,
  },
  {
    id: 3,
    public_code: "CL-DEMO03",
    owner: "Productor demo",
    cultivo: "Plátano",
    variedad: "Barraganete",
    fecha: "2026-12-08",
    estado: "Borrador",
    count_estimate: null,
    photos_analyzed: 0,
  },
];
let mockImages = [];
let mockAnalyses = [];
let mockCorrections = [];

function copy(value) {
  return structuredClone(value);
}

async function request(path, { method = "GET", data, form } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: form ? undefined : data ? { "Content-Type": "application/json" } : undefined,
    body: form || (data ? JSON.stringify(data) : undefined),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Error de API (${response.status})`);
  }

  return response.status === 204 ? null : response.json();
}

function newPublicCode() {
  return `CL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export async function getLots() {
  const lots = USE_MOCK ? copy(mockLots) : await request("/lots");
  if (!Array.isArray(lots)) throw new Error("La API no devolvió una lista de lotes");
  return lots;
}

export async function createLot(lot) {
  if (!USE_MOCK) return request("/lots", { method: "POST", data: lot });

  const created = {
    ...lot,
    id: Date.now(),
    public_code: newPublicCode(),
    estado: "Borrador",
    count_estimate: null,
    photos_analyzed: 0,
  };
  mockLots = [created, ...mockLots];
  return copy(created);
}

export async function uploadLotImage(lotId, file) {
  if (!USE_MOCK) {
    const form = new FormData();
    form.append("file", file);
    return request(`/lots/${lotId}/images`, { method: "POST", form });
  }

  if (!mockLots.some((lot) => lot.id === Number(lotId))) {
    throw new Error("No se encontró el lote");
  }

  const image = {
    id: Date.now(),
    lote_id: Number(lotId),
    file_path: file.name,
    captured_at: new Date().toISOString(),
    url: URL.createObjectURL(file),
  };
  mockImages.push(image);
  return copy(image);
}

export async function analyzeImage(imageId) {
  if (!USE_MOCK) {
    return request(`/images/${imageId}/analyze`, { method: "POST" });
  }

  const image = mockImages.find((item) => item.id === Number(imageId));
  if (!image) {
    throw new Error("No se encontró la imagen");
  }

  const detections = [
    { x1: 20, y1: 24, x2: 96, y2: 112, conf: 0.94 },
    { x1: 112, y1: 36, x2: 188, y2: 124, conf: 0.88 },
    { x1: 204, y1: 48, x2: 280, y2: 136, conf: 0.42 },
  ];
  const analysis = {
    id: Date.now(),
    image_id: Number(imageId),
    model_version: "mock-v1",
    count_estimate: detections.length,
    detections,
  };
  mockAnalyses.push(analysis);
  mockLots = mockLots.map((lot) =>
    lot.id === image.lote_id
      ? {
          ...lot,
          count_estimate: analysis.count_estimate,
          photos_analyzed: mockImages.filter(
            (item) =>
              item.lote_id === lot.id &&
              mockAnalyses.some((saved) => saved.image_id === item.id),
          ).length,
          estado: "Pendiente de revisión",
        }
      : lot,
  );
  return copy(analysis);
}

export async function saveCorrection(analysisId, correction) {
  if (!USE_MOCK) {
    return request(`/analyses/${analysisId}/correction`, {
      method: "PUT",
      data: correction,
    });
  }

  const analysis = mockAnalyses.find((item) => item.id === Number(analysisId));
  if (!analysis) throw new Error("No se encontró el análisis");

  const saved = {
    id: Date.now(),
    analysis_id: Number(analysisId),
    ...correction,
    created_at: new Date().toISOString(),
  };
  mockCorrections.push(saved);
  const image = mockImages.find((item) => item.id === analysis.image_id);
  mockLots = mockLots.map((lot) =>
    lot.id === image?.lote_id ? { ...lot, estado: "Revisado" } : lot,
  );
  return copy(saved);
}

export async function getPublicLot(publicCode) {
  if (!USE_MOCK) {
    return request(`/public/lots/${encodeURIComponent(publicCode)}`);
  }

  const lot = mockLots.find((item) => item.public_code === publicCode);
  if (!lot) throw new Error("No se encontró el lote público");

  const images = mockImages
    .filter((image) => image.lote_id === lot.id)
    .map(({ id, captured_at, url }) => ({ id, captured_at, url }));
  return copy({
    public_code: lot.public_code,
    cultivo: lot.cultivo,
    variedad: lot.variedad,
    fecha: lot.fecha,
    estado: lot.estado,
    count_estimate: lot.count_estimate,
    images,
    analyses: mockAnalyses.filter((analysis) =>
      images.some((image) => image.id === analysis.image_id),
    ),
  });
}

export function getLotQrUrl(lotId) {
  return USE_MOCK ? null : `${API_URL}/lots/${lotId}/qr`;
}
