import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  analyzeImage,
  createLot,
  getLots,
  getLotQrUrl,
  getPublicLot,
  saveCorrection,
  uploadLotImage,
} from "./api.js";

const LOW_CONFIDENCE_THRESHOLD = 0.5;

const navigation = [
  { to: "/", label: "Inicio" },
  { to: "/lotes", label: "Mis lotes" },
  { to: "/nuevo-analisis", label: "Nuevo análisis" },
  { to: "/historial", label: "Historial" },
];

function NavigationLinks() {
  return navigation.map(({ to, label }) => (
    <NavLink
      key={to}
      to={to}
      end={to === "/"}
      className={({ isActive }) =>
        `rounded-xl px-4 py-3 text-sm font-medium transition ${
          isActive
            ? "bg-farm-100 text-farm-900"
            : "text-slate-600 hover:bg-farm-50 hover:text-farm-800"
        }`
      }
    >
      {label}
    </NavLink>
  ));
}

function Placeholder({ title }) {
  return (
    <section className="rounded-2xl border border-farm-100 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm text-slate-600">Pantalla en construcción.</p>
    </section>
  );
}

function StatusBadge({ status }) {
  const colors = {
    Borrador: "bg-slate-100 text-slate-700",
    "Pendiente de revisión": "bg-amber-100 text-amber-800",
    Revisado: "bg-farm-100 text-farm-800",
    Compartido: "bg-blue-100 text-blue-800",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
        colors[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {status}
    </span>
  );
}

function Dashboard() {
  const [lots, setLots] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getLots()
      .then((items) => {
        if (active) setLots(items);
      })
      .catch((reason) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Error inesperado");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const metrics = lots
    ? [
        { label: "Lotes registrados", value: lots.length },
        {
          label: "Fotos analizadas",
          value: lots.reduce((total, lot) => total + (lot.photos_analyzed || 0), 0),
        },
        {
          label: "Pendientes de revisión",
          value: lots.filter((lot) => lot.estado === "Pendiente de revisión").length,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inicio</h1>
          <p className="mt-1 text-sm text-slate-600">
            Resumen de tus lotes registrados.
          </p>
        </div>
        <Link
          to="/nuevo-analisis"
          className="inline-flex items-center justify-center rounded-xl bg-farm-800 px-5 py-3 text-sm font-semibold text-white hover:bg-farm-900"
        >
          + Registrar nuevo lote
        </Link>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          No se pudieron cargar los lotes: {error}
        </p>
      )}

      {!error && lots === null && (
        <p role="status" className="text-sm text-slate-600">
          Cargando lotes...
        </p>
      )}

      {lots && (
        <>
          <section className="grid gap-4 sm:grid-cols-3" aria-label="Resumen">
            {metrics.map((metric) => (
              <article
                key={metric.label}
                className="rounded-2xl border border-farm-100 bg-white p-5 shadow-sm"
              >
                <p className="text-sm text-slate-600">{metric.label}</p>
                <p className="mt-2 text-3xl font-bold text-farm-800">
                  {metric.value}
                </p>
              </article>
            ))}
          </section>

          <section className="overflow-hidden rounded-2xl border border-farm-100 bg-white shadow-sm">
            <div className="border-b border-farm-100 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Lotes recientes</h2>
            </div>
            {lots.length === 0 ? (
              <p className="p-5 text-sm text-slate-600">Aún no hay lotes registrados.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-farm-50 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Código</th>
                      <th className="px-5 py-3 font-semibold">Fecha</th>
                      <th className="px-5 py-3 font-semibold">
                        Unidades visibles estimadas
                      </th>
                      <th className="px-5 py-3 font-semibold">Estado</th>
                      <th className="px-5 py-3 font-semibold">Detalle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-farm-100">
                    {lots.slice(0, 5).map((lot) => (
                      <tr key={lot.id}>
                        <td className="px-5 py-4 font-medium text-slate-900">
                          {lot.public_code}
                        </td>
                        <td className="px-5 py-4 text-slate-600">{lot.fecha}</td>
                        <td className="px-5 py-4 text-slate-600">
                          {lot.count_estimate ?? "—"}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={lot.estado} />
                        </td>
                        <td className="px-5 py-4">
                          <Link
                            to={`/lotes/${lot.id}`}
                            className="font-medium text-farm-800 hover:underline"
                          >
                            Ver detalle
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function LotDetails() {
  const { id } = useParams();
  const [lot, setLot] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getLots()
      .then((items) => {
        const found = items.find((item) => String(item.id) === id);
        if (!found) throw new Error("No se encontró el lote");
        if (active) setLot(found);
      })
      .catch((reason) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Error inesperado");
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (error) return <p role="alert">{error}</p>;
  if (!lot) return <p role="status">Cargando lote...</p>;

  const qrUrl = getLotQrUrl(lot.id);

  return (
    <section className="space-y-5 rounded-2xl border border-farm-100 bg-white p-6 shadow-sm">
      <Link to="/" className="text-sm font-medium text-farm-800 hover:underline">
        Volver al inicio
      </Link>
      <div>
        <p className="text-sm text-slate-500">{lot.public_code}</p>
        <h1 className="mt-1 text-2xl font-bold">{lot.cultivo}</h1>
      </div>
      <StatusBadge status={lot.estado} />
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">Variedad</dt>
          <dd className="mt-1 font-medium">{lot.variedad}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Fecha</dt>
          <dd className="mt-1 font-medium">{lot.fecha}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Unidades visibles estimadas</dt>
          <dd className="mt-1 font-medium">{lot.count_estimate ?? "—"}</dd>
        </div>
      </dl>
      <div className="border-t border-farm-100 pt-5">
        <h2 className="font-semibold">Ficha pública</h2>
        <Link
          to={`/p/${lot.public_code}`}
          className="mt-2 inline-block text-sm font-medium text-farm-800 hover:underline"
        >
          Ver ficha pública
        </Link>
        {qrUrl ? (
          <img
            src={qrUrl}
            alt="Código QR de la ficha pública"
            className="mt-4 h-40 w-40 rounded-lg border border-slate-200 p-2"
          />
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            El código QR estará disponible al conectar el backend.
          </p>
        )}
      </div>
    </section>
  );
}

function NewLotForm() {
  const navigate = useNavigate();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [file, setFile] = useState(null);
  const [savedLot, setSavedLot] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function saveLot(action) {
    setError("");
    if (action === "analyze" && !file) {
      setError("Selecciona una fotografía antes de analizar.");
      return;
    }

    setBusy(true);
    let lot = savedLot;
    try {
      if (!lot) {
        lot = await createLot({
          cultivo: "Plátano",
          variedad: "Barraganete",
          fecha: date,
        });
        setSavedLot(lot);
      }
      if (lot.id == null) throw new Error("La API no devolvió el identificador del lote");

      if (action === "draft") {
        navigate(`/lotes/${lot.id}`);
        return;
      }

      const image = await uploadLotImage(lot.id, file);
      if (image.id == null) throw new Error("La API no devolvió el identificador de la imagen");
      navigate(`/analisis/${image.id}`, {
        state: { lotId: lot.id, imageFile: file },
      });
    } catch (reason) {
      const detail =
        reason instanceof Error ? reason.message : "Error inesperado";
      setError(
        lot
          ? `El lote ${lot.public_code} se guardó, pero no se pudo completar la acción: ${detail}`
          : `No se pudo guardar el lote: ${detail}`,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Nuevo lote</h1>
        <p className="mt-1 text-sm text-slate-600">
          Registra la fecha y agrega una fotografía para comenzar.
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          saveLot("draft");
        }}
        className="space-y-5 rounded-2xl border border-farm-100 bg-white p-5 shadow-sm sm:p-6"
      >
        <label className="block text-sm font-medium text-slate-700">
          Código del lote
          <input
            readOnly
            value={savedLot?.public_code || "Se asignará al guardar"}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-500"
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Fecha
          <input
            type="date"
            required
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Variedad
          <input
            readOnly
            value="Barraganete"
            className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
          />
        </label>

        <div>
          <label
            htmlFor="lot-photo"
            className="block text-sm font-medium text-slate-700"
          >
            Fotografía
          </label>
          <input
            id="lot-photo"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
            className="mt-2 block w-full rounded-xl border border-slate-200 p-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-farm-100 file:px-3 file:py-2 file:font-medium file:text-farm-800"
          />
          {file && <p className="mt-2 text-xs text-slate-500">{file.name}</p>}
        </div>

        <aside className="rounded-xl bg-farm-50 p-4 text-sm text-farm-900">
          <h2 className="font-semibold">Recomendación para la foto</h2>
          <p className="mt-1 leading-6">
            Usa buena iluminación, mantén la cámara estable y procura que los
            plátanos queden visibles dentro del encuadre.
          </p>
        </aside>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl border border-farm-800 px-4 py-3 text-sm font-semibold text-farm-800 hover:bg-farm-50 disabled:opacity-60"
          >
            Guardar borrador
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => saveLot("analyze")}
            className="rounded-xl bg-farm-800 px-4 py-3 text-sm font-semibold text-white hover:bg-farm-900 disabled:opacity-60"
          >
            {busy ? "Guardando..." : "Analizar fotografía"}
          </button>
        </div>
      </form>
    </section>
  );
}

function isDetection(detection) {
  return (
    detection &&
    [detection.x1, detection.y1, detection.x2, detection.y2, detection.conf].every(
      Number.isFinite,
    )
  );
}

function AnalysisPage() {
  const { imageId } = useParams();
  const location = useLocation();
  const imageFile = location.state?.imageFile;
  const lotId = location.state?.lotId;
  const analysisRequests = useRef(new Map());
  const [previewUrl, setPreviewUrl] = useState("");
  const [dimensions, setDimensions] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl("");
      return undefined;
    }

    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    let active = true;
    const request =
      analysisRequests.current.get(imageId) || analyzeImage(imageId);
    analysisRequests.current.set(imageId, request);
    request
      .then((result) => {
        if (
          !Number.isFinite(result?.count_estimate) ||
          !Array.isArray(result?.detections) ||
          !result.detections.every(isDetection)
        ) {
          throw new Error("La API devolvió detecciones con formato inválido");
        }
        if (active) setAnalysis(result);
      })
      .catch((reason) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Error inesperado");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [imageId]);

  const detections = analysis?.detections || [];
  const lowConfidence = detections.filter(
    (detection) => detection.conf < LOW_CONFIDENCE_THRESHOLD,
  ).length;

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Análisis de la fotografía</h1>
        <p className="mt-1 text-sm text-slate-600">
          Revisa las unidades visibles estimadas y las detecciones marcadas.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          No se pudo analizar la fotografía: {error}
        </p>
      )}

      {!previewUrl && (
        <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          No está disponible la previsualización. Regresa y carga la fotografía otra vez.
        </p>
      )}

      {loading && <p role="status">Analizando fotografía...</p>}

      {analysis && (
        <>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-2xl border border-farm-100 bg-slate-100 p-2">
              {previewUrl && (
                <div className="relative inline-block max-h-[65vh] max-w-full">
                  <img
                    src={previewUrl}
                    alt="Fotografía del lote"
                    onLoad={(event) =>
                      setDimensions({
                        width: event.currentTarget.naturalWidth,
                        height: event.currentTarget.naturalHeight,
                      })
                    }
                    className="block max-h-[65vh] max-w-full rounded-lg object-contain"
                  />
                  {dimensions && (
                    <svg
                      viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
                      preserveAspectRatio="none"
                      role="img"
                      aria-label="Cajas de detección sobre la fotografía"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      {detections.map((detection, index) => {
                        const low = detection.conf < LOW_CONFIDENCE_THRESHOLD;
                        return (
                          <g key={`${detection.x1}-${detection.y1}-${index}`}>
                            <rect
                              x={detection.x1}
                              y={detection.y1}
                              width={detection.x2 - detection.x1}
                              height={detection.y2 - detection.y1}
                              fill="none"
                              stroke={low ? "#f97316" : "#16a34a"}
                              strokeWidth="4"
                              vectorEffect="non-scaling-stroke"
                            />
                            <title>
                              Confianza: {Math.round(detection.conf * 100)}%
                            </title>
                          </g>
                        );
                      })}
                    </svg>
                  )}
                </div>
              )}
            </div>

            <aside className="space-y-4 rounded-2xl border border-farm-100 bg-white p-5 shadow-sm">
              <div>
                <p className="text-sm text-slate-600">
                  Unidades visibles estimadas:
                </p>
                <p className="mt-1 text-4xl font-bold text-farm-800">
                  {analysis.count_estimate}
                </p>
              </div>
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                Baja confianza: <strong>{lowConfidence}</strong>
              </p>
              <div className="space-y-2 text-xs text-slate-600">
                <p>
                  <span className="mr-2 inline-block h-3 w-3 rounded-sm bg-farm-600" />
                  Confianza adecuada
                </p>
                <p>
                  <span className="mr-2 inline-block h-3 w-3 rounded-sm bg-orange-500" />
                  Baja confianza; revisar
                </p>
              </div>
              {lotId && (
                <Link
                  to={`/lotes/${lotId}`}
                  className="inline-block text-sm font-medium text-farm-800 hover:underline"
                >
                  Volver al lote
                </Link>
              )}
              <Link
                to={`/analisis/${imageId}/correccion`}
                state={{ analysis, lotId }}
                className="block rounded-xl bg-farm-800 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-farm-900"
              >
                Revisar y corregir
              </Link>
            </aside>
          </div>
        </>
      )}
    </section>
  );
}

function CorrectionPage() {
  const { imageId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const analysis = location.state?.analysis;
  const lotId = location.state?.lotId;
  const [correctedCount, setCorrectedCount] = useState(
    analysis?.count_estimate ?? 0,
  );
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function confirmCorrection(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await saveCorrection(analysis.id, {
        notes,
        corrected_count: correctedCount,
      });
      navigate(lotId ? `/lotes/${lotId}` : "/");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Error inesperado");
    } finally {
      setSaving(false);
    }
  }

  if (!analysis) {
    return (
      <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
        El resultado original no está disponible.{" "}
        <Link
          to={`/analisis/${imageId}`}
          className="font-semibold underline"
        >
          Vuelve a analizar la fotografía
        </Link>
        .
      </p>
    );
  }

  return (
    <section className="mx-auto max-w-xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Revisar unidades visibles</h1>
        <p className="mt-1 text-sm text-slate-600">
          Ajusta la estimación si hace falta. El resultado original de la IA se conserva.
        </p>
      </div>

      <form
        onSubmit={confirmCorrection}
        className="space-y-5 rounded-2xl border border-farm-100 bg-white p-5 shadow-sm sm:p-6"
      >
        <p className="rounded-xl bg-farm-50 p-4 text-sm text-farm-900">
          Unidades visibles estimadas por IA:{" "}
          <strong>{analysis.count_estimate}</strong>
        </p>

        <div>
          <p className="text-sm font-medium text-slate-700">
            Tu estimación de unidades visibles
          </p>
          <div className="mt-2 flex items-center justify-center gap-6">
            <button
              type="button"
              aria-label="Restar una unidad"
              disabled={correctedCount <= 0}
              onClick={() => setCorrectedCount((count) => Math.max(0, count - 1))}
              className="h-12 w-12 rounded-xl border border-farm-200 text-2xl font-semibold text-farm-800 disabled:opacity-40"
            >
              −
            </button>
            <output className="min-w-12 text-center text-3xl font-bold text-farm-800">
              {correctedCount}
            </output>
            <button
              type="button"
              aria-label="Sumar una unidad"
              onClick={() => setCorrectedCount((count) => count + 1)}
              className="h-12 w-12 rounded-xl border border-farm-200 text-2xl font-semibold text-farm-800"
            >
              +
            </button>
          </div>
        </div>

        <label className="block text-sm font-medium text-slate-700">
          Comentario (opcional)
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows="3"
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
            No se pudo guardar la corrección: {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-farm-800 px-4 py-3 text-sm font-semibold text-white hover:bg-farm-900 disabled:opacity-60"
        >
          {saving ? "Guardando..." : "Confirmar"}
        </button>
      </form>
    </section>
  );
}

function PublicLotPage() {
  const { codigo } = useParams();
  const [lot, setLot] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getPublicLot(codigo)
      .then((result) => {
        if (!Array.isArray(result?.images)) {
          throw new Error("La ficha pública tiene un formato inválido");
        }
        if (active) setLot(result);
      })
      .catch((reason) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Error inesperado");
        }
      });

    return () => {
      active = false;
    };
  }, [codigo]);

  if (error) return <p role="alert">{error}</p>;
  if (!lot) return <p role="status">Cargando ficha pública...</p>;

  const estimate =
    lot.count_estimate ??
    lot.analyses?.[lot.analyses.length - 1]?.count_estimate ??
    "—";
  const photos = lot.images.filter((image) => image.url);

  return (
    <article className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-farm-100 bg-white p-5 shadow-sm sm:p-7">
      <header>
        <p className="text-sm font-medium text-farm-800">CosechaLens</p>
        <h1 className="mt-1 text-2xl font-bold">Ficha pública</h1>
        <p className="mt-1 text-sm text-slate-500">{lot.public_code}</p>
      </header>

      <StatusBadge status={lot.estado} />

      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">Cultivo</dt>
          <dd className="mt-1 font-medium">{lot.cultivo}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Variedad</dt>
          <dd className="mt-1 font-medium">{lot.variedad}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Fecha</dt>
          <dd className="mt-1 font-medium">{lot.fecha}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Unidades visibles estimadas</dt>
          <dd className="mt-1 font-medium">{estimate}</dd>
        </div>
      </dl>

      <section>
        <h2 className="font-semibold">Fotografías</h2>
        {photos.length ? (
          <div className="mt-3 grid grid-cols-2 gap-3">
            {photos.map((image) => (
              <img
                key={image.id}
                src={image.url}
                alt={`Fotografía del lote ${lot.public_code}`}
                className="w-full rounded-xl object-cover"
              />
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-600">
            No hay fotografías disponibles.
          </p>
        )}
      </section>

      <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
        Estimación visual, no certificación oficial.
      </p>
    </article>
  );
}

function App() {
  const isPublicPage = useLocation().pathname.startsWith("/p/");

  return (
    <div className="min-h-screen bg-farm-50 text-slate-900">
      <header className="border-b border-farm-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <p className="text-lg font-bold text-farm-800">CosechaLens</p>
            <p className="text-xs text-slate-500">Gestión de cosecha</p>
          </div>
          {!isPublicPage && (
            <span className="rounded-full bg-farm-50 px-3 py-1 text-xs font-medium text-farm-800">
              Productor
            </span>
          )}
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        {!isPublicPage && (
          <aside className="hidden min-h-[calc(100vh-73px)] w-60 shrink-0 border-r border-farm-100 bg-white p-4 md:block">
            <nav className="flex flex-col gap-2" aria-label="Navegación principal">
              <NavigationLinks />
            </nav>
          </aside>
        )}

        <main
          className={`w-full px-4 py-6 sm:px-6 ${
            isPublicPage ? "" : "pb-24 md:pb-8"
          }`}
        >
          <div className="mx-auto max-w-5xl">
            <Routes>
              <Route
                path="/"
                element={<Dashboard />}
              />
              <Route path="/lotes/:id" element={<LotDetails />} />
              <Route path="/lotes" element={<Placeholder title="Mis lotes" />} />
              <Route path="/nuevo-analisis" element={<NewLotForm />} />
              <Route
                path="/analisis/:imageId"
                element={<AnalysisPage />}
              />
              <Route
                path="/analisis/:imageId/correccion"
                element={<CorrectionPage />}
              />
              <Route path="/p/:codigo" element={<PublicLotPage />} />
              <Route
                path="/historial"
                element={<Placeholder title="Historial" />}
              />
            </Routes>
          </div>
        </main>
      </div>

      {!isPublicPage && (
        <nav
          className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-farm-100 bg-white p-2 md:hidden"
          aria-label="Navegación principal"
        >
          {navigation.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `rounded-lg px-1 py-2 text-center text-xs font-medium ${
                  isActive ? "text-farm-800" : "text-slate-500"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}

export default App;
