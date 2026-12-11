const API_HOST = typeof window === "undefined" ? "localhost" : window.location.hostname;
const API_URL = import.meta.env.VITE_API_URL || `http://${API_HOST}:8000`;
const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
export const isMockMode = USE_MOCK;
export const MOCK_PASSWORD = "CosechaDemo123";

const mockUsers = [
  { id: 0, name: "Admin Demo", email: "admin@cosechalens.local", role: "admin" },
  { id: 1, name: "Productor Demo", email: "productor@cosechalens.local", role: "productor" },
  { id: 2, name: "Técnico Demo", email: "tecnico@cosechalens.local", role: "tecnico" },
  { id: 3, name: "Comprador Demo", email: "comprador@cosechalens.local", role: "comprador" },
];
const mockPasswords = new Map(mockUsers.map((user) => [user.email, MOCK_PASSWORD]));

function getMockUser() {
  const saved = window.sessionStorage.getItem("cosechalens-demo-user");
  return saved ? JSON.parse(saved) : null;
}

let mockLots = [
  {
    id: 1,
    public_code: "CL-DEMO01",
    owner: "Productor Demo",
    cultivo: "Plátano",
    variedad: "Barraganete",
    fecha: "2026-12-10",
    estado: "Compartido",
    count_estimate: 3,
    photos_analyzed: 1,
  },
  {
    id: 2,
    public_code: "CL-DEMO02",
    owner: "Productor Demo",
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
    owner: "Productor Demo",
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
    credentials: "include",
  });

  if (!response.ok) {
    const detail = await response.text();
    let message = detail;
    try {
      message = JSON.parse(detail).detail || detail;
    } catch {
      message = detail;
    }
    const error = new Error(message || `Error de API (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return response.status === 204 ? null : response.json();
}

function newPublicCode() {
  return `CL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export async function getCurrentUser() {
  if (USE_MOCK) return getMockUser();
  try {
    return await request("/auth/me");
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export async function login(credentials) {
  if (!USE_MOCK) return request("/auth/login", { method: "POST", data: credentials });

  const user = mockUsers.find(
    (item) =>
      item.email === credentials.email.toLowerCase() &&
      credentials.password === mockPasswords.get(item.email),
  );
  if (!user) throw new Error("Correo o contraseña incorrectos");
  window.sessionStorage.setItem("cosechalens-demo-user", JSON.stringify(user));
  return copy(user);
}

export async function registerAccount(account) {
  if (!USE_MOCK) {
    return request("/auth/register", { method: "POST", data: account });
  }

  const email = account.email.trim().toLowerCase();
  if (mockUsers.some((user) => user.email === email)) {
    throw new Error("Ya existe una cuenta con ese correo");
  }
  const user = {
    id: Date.now(),
    name: account.name.trim(),
    email,
    role: "productor",
  };
  mockUsers.push(user);
  mockPasswords.set(email, account.password);
  window.sessionStorage.setItem("cosechalens-demo-user", JSON.stringify(user));
  return copy(user);
}

export async function logout() {
  if (!USE_MOCK) {
    await request("/auth/logout", { method: "POST" });
    return;
  }
  window.sessionStorage.removeItem("cosechalens-demo-user");
}

export async function getUsers() {
  if (!USE_MOCK) return request("/auth/users");
  if (getMockUser()?.role !== "admin") throw new Error("Se requiere el rol Administrador");
  return copy(mockUsers);
}

export async function createUser(userData) {
  if (!USE_MOCK) return request("/auth/users", { method: "POST", data: userData });
  if (getMockUser()?.role !== "admin") throw new Error("Se requiere el rol Administrador");
  if (mockUsers.some((user) => user.email === userData.email.toLowerCase())) {
    throw new Error("Ya existe una cuenta con ese correo");
  }
  const user = {
    id: Date.now(),
    name: userData.name,
    email: userData.email.toLowerCase(),
    role: userData.role,
  };
  mockUsers.push(user);
  mockPasswords.set(user.email, userData.password);
  return copy(user);
}

export async function updateUser(userId, values) {
  if (!USE_MOCK) return request(`/auth/users/${userId}`, { method: "PATCH", data: values });
  if (getMockUser()?.role !== "admin") throw new Error("Se requiere el rol Administrador");
  const user = mockUsers.find((item) => item.id === Number(userId));
  if (!user) throw new Error("No se encontró el usuario");
  const { password, ...profile } = values;
  Object.assign(user, profile);
  if (password) mockPasswords.set(user.email, password);
  return copy(user);
}

export async function deleteUser(userId) {
  if (!USE_MOCK) return request(`/auth/users/${userId}`, { method: "DELETE" });
  if (getMockUser()?.role !== "admin") throw new Error("Se requiere el rol Administrador");
  if (Number(userId) === getMockUser().id) throw new Error("No puedes eliminar tu propia cuenta");
  const index = mockUsers.findIndex((user) => user.id === Number(userId));
  if (index < 0) throw new Error("No se encontró el usuario");
  mockPasswords.delete(mockUsers[index].email);
  mockUsers.splice(index, 1);
}

export async function getLots() {
  const user = USE_MOCK ? getMockUser() : null;
  const lots = USE_MOCK
    ? mockLots
        .filter((lot) =>
            user?.role === "comprador"
              ? lot.estado === "Compartido"
              : user?.role !== "productor" ||
                lot.owner?.toLowerCase() === user.name.toLowerCase(),
        )
        .map((lot) => {
            const images = mockImages.filter((image) => image.lote_id === lot.id);
            const analyses = mockAnalyses.filter((analysis) =>
              images.some((image) => image.id === analysis.image_id),
            );
            const latest = analyses.reduce(
              (current, item) => (!current || item.id > current.id ? item : current),
              null,
            );
            return {
              ...lot,
              photos_count: images.length,
              photos_analyzed: analyses.length,
              latest_analysis: latest ? copy(latest) : null,
            };
        })
    : await request("/lots");
  if (!Array.isArray(lots)) throw new Error("La API no devolvió una lista de lotes");
  return lots;
}

export async function createLot(lot) {
  if (!USE_MOCK) return request("/lots", { method: "POST", data: lot });

  const created = {
    ...lot,
    id: Date.now(),
    public_code: newPublicCode(),
    owner: getMockUser()?.name,
    estado: "Borrador",
    count_estimate: null,
    photos_analyzed: 0,
  };
  mockLots = [created, ...mockLots];
  return copy(created);
}

export async function updateLot(lotId, values) {
  if (!USE_MOCK) {
    return request(`/lots/${lotId}`, { method: "PUT", data: values });
  }
  const lot = mockLots.find((item) => item.id === Number(lotId));
  if (!lot || lot.estado !== "Borrador") {
    throw new Error("Solo se pueden editar lotes en borrador");
  }
  Object.assign(lot, values);
  return copy(lot);
}

export async function deleteLot(lotId) {
  if (!USE_MOCK) {
    return request(`/lots/${lotId}`, { method: "DELETE" });
  }
  const lot = mockLots.find((item) => item.id === Number(lotId));
  if (!lot || lot.estado !== "Borrador") {
    throw new Error("Solo se pueden eliminar lotes en borrador");
  }
  if (mockImages.some((image) => image.lote_id === lot.id)) {
    throw new Error("No se puede eliminar un lote que ya tiene fotografías");
  }
  mockLots = mockLots.filter((item) => item.id !== lot.id);
}

export async function shareLot(lotId) {
  if (!USE_MOCK) {
    return request(`/lots/${lotId}/share`, { method: "POST" });
  }
  const lot = mockLots.find((item) => item.id === Number(lotId));
  if (!lot || !["Revisado", "Compartido"].includes(lot.estado)) {
    throw new Error("Revisa el lote antes de compartirlo");
  }
  lot.estado = "Compartido";
  return copy(lot);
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

export async function getImageInfo(imageId) {
  if (!USE_MOCK) return request(`/images/${imageId}`);
  const image = mockImages.find((item) => item.id === Number(imageId));
  const lot = image && mockLots.find((item) => item.id === image.lote_id);
  if (!image || !lot) throw new Error("No se encontró la fotografía asociada al lote");
  return {
    id: image.id,
    lot_id: lot.id,
    public_code: lot.public_code,
    variedad: lot.variedad,
    fecha: lot.fecha,
  };
}

export function getImageUrl(imageId) {
  if (!USE_MOCK) return `${API_URL}/images/${imageId}/file`;
  return mockImages.find((image) => image.id === Number(imageId))?.url || "";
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
    const result = await request(`/public/lots/${encodeURIComponent(publicCode)}`);
    if (Array.isArray(result?.images)) return result;
    if (!Array.isArray(result?.imagenes)) {
      throw new Error("La API no devolvió las imágenes de la ficha pública");
    }

    const images = result.imagenes.map((image) => ({
      id: image.image_id,
      count_estimate: image.conteo_estimado,
    }));
    const latestImage = images[images.length - 1];
    return {
      ...result,
      count_estimate: latestImage?.count_estimate ?? null,
      images,
      analyses: images.map((image) => ({
        image_id: image.id,
        count_estimate: image.count_estimate,
      })),
    };
  }

  const lot = mockLots.find((item) => item.public_code === publicCode);
  if (!lot) throw new Error("No se encontró el lote público");
  if (lot.estado !== "Compartido") throw new Error("El lote todavía no se ha compartido");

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
