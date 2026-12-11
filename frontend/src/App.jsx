import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  analyzeImage,
  createLot,
  createUser,
  deleteLot,
  deleteUser,
  getCurrentUser,
  getImageInfo,
  getImageUrl,
  getLots,
  getPublicLot,
  getUsers,
  isMockMode,
  login,
  logout,
  registerAccount,
  saveCorrection,
  shareLot,
  uploadLotImage,
  updateLot,
  updateUser,
} from "./api.js";
import { MOCK_PASSWORD } from "./api.js";
import { AdminBillingPage, PlansPage, ProjectPage, SubscriptionPage } from "./Billing.jsx";

const LOW_CONFIDENCE_THRESHOLD = 0.5;
const AuthContext = createContext(null);
const BANANA_VARIETIES = [
  "Barraganete",
  "Dominico",
  "Hartón",
  "Orito",
  "Maqueño",
  "Seda",
  "Morado",
];

const navigationByRole = {
  productor: [
    { to: "/", label: "Panel principal", shortLabel: "Inicio", icon: "home" },
    { to: "/lotes", label: "Mis lotes", shortLabel: "Lotes", icon: "lots" },
    { to: "/nuevo-analisis", label: "Nuevo análisis", shortLabel: "Nuevo", icon: "camera" },
    { to: "/historial", label: "Historial", shortLabel: "Historial", icon: "history" },
    { to: "/suscripcion", label: "Mi suscripción", shortLabel: "Plan", icon: "history" },
  ],
  tecnico: [
    { to: "/", label: "Panel técnico", shortLabel: "Inicio", icon: "home" },
    { to: "/lotes", label: "Todos los lotes", shortLabel: "Lotes", icon: "lots" },
    { to: "/historial", label: "Revisión", shortLabel: "Revisión", icon: "history" },
    { to: "/suscripcion", label: "Mi suscripción", shortLabel: "Plan", icon: "history" },
  ],
  comprador: [
    { to: "/", label: "Panel de compra", shortLabel: "Inicio", icon: "home" },
    { to: "/lotes", label: "Lotes compartidos", shortLabel: "Lotes", icon: "lots" },
    { to: "/suscripcion", label: "Servicios para compradores", shortLabel: "Plan", icon: "history" },
  ],
  admin: [
    { to: "/", label: "Panel administrador", shortLabel: "Inicio", icon: "home" },
    { to: "/lotes", label: "Todos los lotes", shortLabel: "Lotes", icon: "lots" },
    { to: "/admin/usuarios", label: "Usuarios y roles", shortLabel: "Usuarios", icon: "history" },
    { to: "/admin/planes", label: "Planes y clientes", shortLabel: "Planes", icon: "history" },
    { to: "/suscripcion", label: "Mi suscripción", shortLabel: "Plan", icon: "history" },
  ],
};

function useAuth() {
  return useContext(AuthContext);
}

const iconPaths = {
  home: "M3 10.5 12 3l9 7.5M5.5 9v11h13V9M9 20v-6h6v6",
  lots: "m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7M12 11v10",
  camera: "M4 7h3l1.5-2h7L17 7h3v12H4V7Zm8 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  history: "M3 12a9 9 0 1 0 2.64-6.36L3 8m0-5v5h5m4-1v5l3 2",
};

function NavIcon({ name, className = "h-5 w-5" }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

function NavigationLinks({ role }) {
  const links = navigationByRole[role] || navigationByRole.productor;
  return links.map(({ to, label, icon }) => (
    <NavLink
      key={to}
      to={to}
      end={to === "/"}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
          isActive
            ? "bg-white/15 text-white"
            : "text-emerald-50/75 hover:bg-white/10 hover:text-white"
        }`
      }
    >
      <NavIcon name={icon} />
      <span>{label}</span>
    </NavLink>
  ));
}

function LoginPage({ onAuthenticated, connectionError }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isRegistering) {
        const registered = await registerAccount({ name, email, password });
        if (isMockMode) {
          onAuthenticated(registered);
          return;
        }
      }
      const user = await login({ email, password });
      onAuthenticated(user);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo iniciar sesión");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)]">
      <section className="relative hidden overflow-hidden bg-[#173f30] px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="absolute -right-20 top-24 h-80 w-80 rounded-full border border-white/10" />
        <div className="absolute -right-8 top-36 h-56 w-56 rounded-full border border-white/10" />
        <Link to="/" className="relative flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-[#c8e4c9]">
            <NavIcon name="lots" className="h-6 w-6" />
          </span>
          <span>
            <span className="block text-xl font-bold">CosechaLens</span>
            <span className="block text-xs text-emerald-100/65">Trazabilidad de cosecha</span>
          </span>
        </Link>
        <div className="relative max-w-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#c8e4c9]">
            Del campo a un registro claro
          </p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight xl:text-5xl">
            Cuenta, revisa y comparte tu cosecha.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-emerald-50/75">
            Guarda las fotografías de cada lote, revisa las unidades visibles estimadas y comparte una ficha segura mediante QR.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-emerald-50/85">
            <li className="flex items-center gap-3"><span className="text-[#b9dbb9]">✓</span> Resultados revisables por productor y técnico</li>
            <li className="flex items-center gap-3"><span className="text-[#b9dbb9]">✓</span> Lotes organizados por variedad</li>
            <li className="flex items-center gap-3"><span className="text-[#b9dbb9]">✓</span> Ficha pública sin datos privados</li>
          </ul>
        </div>
        <p className="relative text-xs text-emerald-100/55">
          CosechaLens presenta estimaciones visuales, no una certificación oficial.
        </p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <p className="text-xl font-bold text-[#183d2d]">CosechaLens</p>
            <p className="mt-1 text-sm text-slate-500">Trazabilidad de cosecha</p>
          </div>
          <p className="text-sm font-semibold text-[#4c785e]">
            {isRegistering ? "CREAR CUENTA" : "BIENVENIDO"}
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#183d2d]">
            {isRegistering ? "Registra tu cuenta" : "Inicia sesión"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {isRegistering
              ? "Las cuentas nuevas se crean con el rol Productor."
              : "Accede para gestionar y revisar tus lotes."}
          </p>

          {(connectionError || error) && (
            <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-800">
              {error || connectionError}
            </p>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4">
            {isRegistering && (
              <label className="block text-sm font-medium text-slate-700">
                Nombre
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#4c785e] focus:ring-2 focus:ring-[#4c785e]/15"
                />
              </label>
            )}
            <label className="block text-sm font-medium text-slate-700">
              Correo electrónico
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#4c785e] focus:ring-2 focus:ring-[#4c785e]/15"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Contraseña
              <input
                required
                type="password"
                minLength={isRegistering ? 10 : 1}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={isRegistering ? "new-password" : "current-password"}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#4c785e] focus:ring-2 focus:ring-[#4c785e]/15"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#1d573b] px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-[#17472f] disabled:opacity-60"
            >
              {busy ? "Procesando..." : isRegistering ? "Crear cuenta" : "Iniciar sesión"}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setIsRegistering((value) => !value);
              setError("");
            }}
            className="mt-5 w-full text-center text-sm font-medium text-[#276344] hover:underline"
          >
            {isRegistering ? "Ya tengo una cuenta" : "¿No tienes cuenta? Crear cuenta"}
          </button>
          <div className="mt-4 flex justify-center gap-4 text-sm">
            <Link to="/precios" className="font-medium text-[#276344] hover:underline">Planes</Link>
            <Link to="/proyecto" className="font-medium text-[#276344] hover:underline">Misión y visión</Link>
          </div>

          {isMockMode && (
            <div className="mt-7 rounded-2xl border border-[#e5ece5] bg-[#f7faf6] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#4c785e]">
                Accesos de demostración
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Contraseña común de demo: <strong>{MOCK_PASSWORD}</strong>
              </p>
              <div className="mt-3 grid gap-2">
                {[
                  ["productor@cosechalens.local", "Productor"],
                  ["tecnico@cosechalens.local", "Técnico"],
                  ["comprador@cosechalens.local", "Comprador"],
                  ["admin@cosechalens.local", "Administrador"],
                ].map(([demoEmail, role]) => (
                  <button
                    key={demoEmail}
                    type="button"
                    onClick={() => {
                      setEmail(demoEmail);
                      setPassword(MOCK_PASSWORD);
                    }}
                    className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-left text-xs hover:bg-[#edf5ed]"
                  >
                    <span className="font-medium text-slate-700">{demoEmail}</span>
                    <span className="text-[#276344]">{role}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function StatusBadge({ status }) {
  const colors = {
    Borrador: "bg-slate-100 text-slate-700",
    "Pendiente de revisión": "bg-amber-100 text-amber-800",
    "Pendiente de revision": "bg-amber-100 text-amber-800",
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

function MetricCard({ label, value, icon, helper }) {
  return (
    <article className="rounded-2xl border border-[#e5ece5] bg-white p-5 shadow-[0_8px_24px_rgba(27,62,43,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[#183d2d]">
            {value}
          </p>
        </div>
        <span className="rounded-xl bg-[#edf5ed] p-3 text-[#276344]">
          <NavIcon name={icon} className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-xs text-slate-500">{helper}</p>
    </article>
  );
}

function LotActionLink({ lot, user, className, children }) {
  const isBuyer = user.role === "comprador";
  const isReview = user.role === "tecnico" && lot.latest_analysis;
  const to = isBuyer
    ? `/p/${lot.public_code}`
    : isReview
      ? `/analisis/${lot.latest_analysis.image_id}/correccion`
      : `/lotes/${lot.id}`;
  const state = isReview
    ? { analysis: lot.latest_analysis, lotId: lot.id }
    : undefined;

  return (
    <Link to={to} state={state} className={className}>
      {children}
    </Link>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const role = user.role;
  const isBuyer = role === "comprador";
  const isTechnician = role === "tecnico";
  const isAdmin = role === "admin";
  const [lots, setLots] = useState(null);
  const [userCount, setUserCount] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getLots()
      .then((items) => {
        if (active) setLots(items);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "Error inesperado");
      });
    if (isAdmin) {
      getUsers()
        .then((items) => {
          if (active) setUserCount(items.length);
        })
        .catch((reason) => {
          if (active) setError(reason instanceof Error ? reason.message : "No se pudieron cargar los usuarios");
        });
    }

    return () => {
      active = false;
    };
  }, []);

  const pendingCount = lots
    ? lots.filter((lot) =>
        ["Pendiente de revisión", "Pendiente de revision"].includes(lot.estado),
      ).length
    : 0;
  const metrics = lots
    ? isBuyer
      ? [
          { label: "Lotes compartidos", value: lots.length, icon: "lots", helper: "Fichas habilitadas por sus productores" },
          { label: "Variedades disponibles", value: new Set(lots.map((lot) => lot.variedad)).size, icon: "history", helper: "Variedades registradas en lotes compartidos" },
        ]
      : isAdmin
        ? [
            { label: "Lotes del sistema", value: lots.length, icon: "lots", helper: "Registros en la base de datos" },
            { label: "Cuentas y roles", value: userCount ?? "—", icon: "history", helper: "Usuarios gestionados por administración" },
            { label: "Pendientes de revisión", value: pendingCount, icon: "camera", helper: "Análisis que esperan validación humana" },
          ]
      : [
          { label: "Lotes registrados", value: lots.length, icon: "lots", helper: isTechnician ? "Lotes disponibles para revisión" : "Registros en tu espacio de cosecha" },
          { label: isTechnician ? "Pendientes de revisión" : "Fotos analizadas", value: isTechnician ? pendingCount : lots.reduce((total, lot) => total + (lot.photos_analyzed || 0), 0), icon: isTechnician ? "history" : "camera", helper: isTechnician ? "Resultados que esperan confirmación" : "Fotografías con análisis asociado" },
          { label: isTechnician ? "Fotos analizadas" : "Pendientes de revisión", value: isTechnician ? lots.reduce((total, lot) => total + (lot.photos_analyzed || 0), 0) : pendingCount, icon: isTechnician ? "camera" : "history", helper: isTechnician ? "Análisis registrados en los lotes" : "Resultados que esperan confirmación" },
        ]
    : [];

  const title = isBuyer ? "Lotes compartidos" : isTechnician ? "Panel técnico" : isAdmin ? "Panel administrador" : `Hola, ${user.name}`;
  const description = isBuyer
    ? "Consulta la información que los productores eligieron compartir."
    : isTechnician
      ? "Revisa los resultados pendientes y apoya la validación de los lotes."
      : isAdmin
        ? "Administra las cuentas, los roles y los registros de CosechaLens."
      : "Organiza tus lotes y revisa las unidades visibles estimadas.";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#4c785e]">RESUMEN DE ACTIVIDAD</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#183d2d] sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        {role === "admin" && (
          <Link to="/admin/usuarios" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d573b] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#17472f]">
            Gestionar usuarios y roles
          </Link>
        )}
        {role === "productor" && (
          <Link to="/nuevo-analisis" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d573b] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#17472f]">
            <span className="text-lg leading-none">+</span> Registrar nuevo lote
          </Link>
        )}
      </div>

      {isMockMode && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Estás viendo datos de demostración. Las detecciones del modo demo no son resultados reales de IA.
        </p>
      )}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">No se pudieron cargar los lotes: {error}</p>}
      {!error && lots === null && <p role="status" className="text-sm text-slate-600">Cargando lotes...</p>}

      {lots && (
        <>
          <section className={`grid gap-4 sm:grid-cols-2 ${isBuyer ? "" : "xl:grid-cols-3"}`} aria-label="Resumen">
            {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
          </section>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(250px,0.8fr)]">
            <section className="overflow-hidden rounded-2xl border border-[#e5ece5] bg-white shadow-[0_8px_24px_rgba(27,62,43,0.04)]">
              <div className="flex items-center justify-between gap-3 border-b border-[#edf1ed] px-5 py-4">
                <div>
                  <h2 className="font-semibold text-[#183d2d]">{isBuyer ? "Lotes compartidos" : isTechnician ? "Cola de revisión" : "Lotes recientes"}</h2>
                  <p className="mt-1 text-xs text-slate-500">Consulta registros y su estado.</p>
                </div>
                <Link to="/lotes" className="text-sm font-semibold text-[#276344] hover:underline">Ver todos</Link>
              </div>
              {lots.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-600">
                  {isBuyer ? "Aún no hay lotes compartidos." : isTechnician ? "No hay lotes pendientes de revisión." : "Aún no hay lotes registrados."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="bg-[#f7faf6] text-xs text-slate-500">
                      <tr>
                        <th className="px-5 py-3 font-medium">Código</th>
                        <th className="px-5 py-3 font-medium">Variedad</th>
                        <th className="px-5 py-3 font-medium">Fecha</th>
                        <th className="px-5 py-3 font-medium">Unidades visibles estimadas</th>
                        <th className="px-5 py-3 font-medium">Estado</th>
                        <th className="px-5 py-3 font-medium"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#edf1ed]">
                      {lots.slice(0, 5).map((lot) => (
                        <tr key={lot.id} className="hover:bg-[#fbfcfa]">
                          <td className="px-5 py-4 font-semibold text-[#183d2d]">{lot.public_code}</td>
                          <td className="px-5 py-4 text-slate-600">{lot.variedad}</td>
                          <td className="px-5 py-4 text-slate-600">{lot.fecha}</td>
                          <td className="px-5 py-4 text-slate-600">{lot.count_estimate ?? "—"}</td>
                          <td className="px-5 py-4"><StatusBadge status={lot.estado} /></td>
                          <td className="px-5 py-4 text-right">
                            <LotActionLink lot={lot} user={user} className="font-semibold text-[#276344] hover:underline">
                              {isBuyer ? "Ficha" : isTechnician ? "Revisar" : "Ver"}
                            </LotActionLink>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <aside className="rounded-2xl border border-[#e5ece5] bg-white p-5 shadow-[0_8px_24px_rgba(27,62,43,0.04)]">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf5ed] text-[#276344]">
                <NavIcon name={isBuyer ? "lots" : isTechnician ? "history" : "camera"} />
              </div>
              <h2 className="mt-4 font-semibold text-[#183d2d]">
                {isBuyer ? "Información compartida por el productor" : isTechnician ? "Revisión humana" : isAdmin ? "Cuentas y permisos" : "Una buena foto ayuda al registro"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {isBuyer
                  ? "Consulta únicamente lotes que el productor decidió compartir."
                  : isTechnician
                    ? "Confirma o corrige la estimación visible. El resultado original se conserva."
                    : isAdmin
                      ? "Crea cuentas y asigna roles sin permitir que un registro público acceda a datos privados."
                    : "Procura buena iluminación y un ángulo donde las unidades queden visibles."}
              </p>
              <Link to={isBuyer ? "/lotes" : isTechnician ? "/historial" : isAdmin ? "/admin/usuarios" : "/nuevo-analisis"} className="mt-4 inline-flex text-sm font-semibold text-[#276344] hover:underline">
                {isBuyer ? "Ver fichas" : isTechnician ? "Abrir revisiones" : isAdmin ? "Gestionar usuarios" : "Iniciar un análisis"}
                <span className="ml-1" aria-hidden="true">→</span>
              </Link>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

function LotListPage({ history = false }) {
  const { user } = useAuth();
  const isBuyer = user.role === "comprador";
  const isTechnician = user.role === "tecnico";
  const isAdmin = user.role === "admin";
  const [lots, setLots] = useState(null);
  const [search, setSearch] = useState("");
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

  const visibleLots = (lots || []).filter((lot) =>
    `${lot.public_code} ${lot.variedad} ${lot.estado}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const title = isBuyer
    ? "Lotes compartidos"
    : history
      ? "Historial de lotes"
      : isTechnician
        ? "Todos los lotes"
        : isAdmin
          ? "Todos los lotes"
        : "Mis lotes";

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#4c785e]">
            {history ? "REGISTRO DE ACTIVIDAD" : "TU PRODUCCIÓN"}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#183d2d] sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isBuyer
              ? "Consulta únicamente las fichas que los productores eligieron compartir."
              : history
                ? "Consulta tus lotes registrados y su estado de revisión."
                : "Revisa los lotes, sus estimaciones y el estado de cada uno."}
          </p>
        </div>
        {(user.role === "productor" || isAdmin) && (
          <Link to="/nuevo-analisis" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d573b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#17472f]">
            <span className="text-lg leading-none">+</span> Registrar nuevo lote
          </Link>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          No se pudieron cargar los lotes: {error}
        </p>
      )}
      {lots === null && !error && (
        <p role="status" className="text-sm text-slate-600">Cargando lotes...</p>
      )}

      {lots && (
        <section className="overflow-hidden rounded-2xl border border-[#e5ece5] bg-white shadow-[0_8px_24px_rgba(27,62,43,0.04)]">
          <div className="flex flex-col gap-3 border-b border-[#edf1ed] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-[#183d2d]">{visibleLots.length} lotes</h2>
              <p className="mt-1 text-xs text-slate-500">Los registros se muestran del más reciente al más antiguo.</p>
            </div>
            <label className="relative block sm:w-72">
              <span className="sr-only">Buscar lote</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por código o estado"
                className="w-full rounded-xl border border-[#dce6dc] bg-[#fbfcfa] px-4 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#4c785e] focus:ring-2 focus:ring-[#4c785e]/15"
              />
            </label>
          </div>

          {visibleLots.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-slate-600">
                {lots.length ? "No hay lotes que coincidan con la búsqueda." : "Aún no has registrado lotes."}
              </p>
              {!lots.length && (
                <Link
                  to="/nuevo-analisis"
                  className="mt-3 inline-flex text-sm font-semibold text-[#276344] hover:underline"
                >
                  Crear el primer lote
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-[#f7faf6] text-xs text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">Código público</th>
                      <th className="px-5 py-3 font-medium">Variedad</th>
                      <th className="px-5 py-3 font-medium">Fecha</th>
                      <th className="px-5 py-3 font-medium">Unidades visibles estimadas</th>
                      <th className="px-5 py-3 font-medium">Estado</th>
                      <th className="px-5 py-3 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf1ed]">
                    {visibleLots.map((lot) => (
                      <tr key={lot.id} className="hover:bg-[#fbfcfa]">
                        <td className="px-5 py-4 font-semibold text-[#183d2d]">{lot.public_code}</td>
                        <td className="px-5 py-4 text-slate-600">{lot.variedad}</td>
                        <td className="px-5 py-4 text-slate-600">{lot.fecha}</td>
                        <td className="px-5 py-4 text-slate-600">{lot.count_estimate ?? "—"}</td>
                        <td className="px-5 py-4"><StatusBadge status={lot.estado} /></td>
                        <td className="px-5 py-4 text-right">
                          <LotActionLink lot={lot} user={user} className="font-semibold text-[#276344] hover:underline">
                            {isBuyer ? "Ficha" : isTechnician ? "Revisar" : "Ver detalle"}
                          </LotActionLink>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="divide-y divide-[#edf1ed] sm:hidden">
                {visibleLots.map((lot) => (
                  <LotActionLink
                    key={lot.id}
                    lot={lot}
                    user={user}
                    className="block space-y-3 px-5 py-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-[#183d2d]">{lot.public_code}</span>
                      <StatusBadge status={lot.estado} />
                    </div>
                    <div className="flex justify-between gap-3 text-xs text-slate-500">
                      <span>{lot.fecha} · {lot.variedad}</span>
                      <span>{lot.count_estimate ?? "—"} unidades</span>
                    </div>
                  </LotActionLink>
                ))}
              </div>
            </>
          )}
        </section>
      )}
    </section>
  );
}

function LotDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [lot, setLot] = useState(null);
  const [variety, setVariety] = useState("");
  const [date, setDate] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getLots()
      .then((items) => {
        const found = items.find((item) => String(item.id) === id);
        if (!found) throw new Error("No se encontró el lote");
        if (active) {
          setLot(found);
          setVariety(found.variedad);
          setDate(found.fecha);
        }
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

  const publicBaseUrl = (import.meta.env.VITE_PUBLIC_BASE_URL || window.location.origin).replace(/\/+$/, "");
  const publicUrl = `${publicBaseUrl}/p/${encodeURIComponent(lot.public_code)}`;
  const canEdit = ["productor", "admin"].includes(user.role) && lot.estado === "Borrador" && !lot.photos_count;

  async function saveLotChanges(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const updated = await updateLot(lot.id, { variedad: variety, fecha: date });
      setLot(updated);
      setEditing(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo actualizar el lote");
    } finally {
      setBusy(false);
    }
  }

  async function removeLot() {
    if (!window.confirm("¿Eliminar este borrador? Esta acción no se puede deshacer.")) return;
    setError("");
    setBusy(true);
    try {
      await deleteLot(lot.id);
      navigate("/lotes");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo eliminar el lote");
    } finally {
      setBusy(false);
    }
  }

  async function publishLot() {
    setError("");
    setBusy(true);
    try {
      setLot(await shareLot(lot.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo compartir el lote");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <Link to="/lotes" className="text-sm font-semibold text-[#276344] hover:underline">
          ← Volver a mis lotes
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div>
            <p className="text-sm font-semibold text-[#4c785e]">DETALLE DEL LOTE</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#183d2d] sm:text-3xl">
              {lot.cultivo}
            </h1>
          </div>
          <StatusBadge status={lot.estado} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(250px,0.8fr)]">
        <section className="rounded-2xl border border-[#e5ece5] bg-white p-5 shadow-[0_8px_24px_rgba(27,62,43,0.04)] sm:p-6">
          <div className="flex items-start justify-between gap-4 border-b border-[#edf1ed] pb-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Código público</p>
              <p className="mt-1 text-xl font-semibold text-[#183d2d]">{lot.public_code}</p>
            </div>
            <span className="rounded-full bg-[#edf5ed] px-3 py-1 text-xs font-semibold text-[#276344]">
              {lot.estado}
            </span>
          </div>
          {editing ? (
            <form onSubmit={saveLotChanges} className="grid gap-4 pt-5 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                Variedad
                <input list="banana-varieties" required minLength={2} value={variety} onChange={(event) => setVariety(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5" />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Fecha
                <input type="date" required value={date} onChange={(event) => setDate(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5" />
              </label>
              <datalist id="banana-varieties">{BANANA_VARIETIES.map((item) => <option key={item} value={item} />)}</datalist>
              <div className="flex gap-2 sm:col-span-2">
                <button disabled={busy} className="rounded-xl bg-[#1d573b] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                  {busy ? "Guardando..." : "Guardar cambios"}
                </button>
                <button type="button" onClick={() => setEditing(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <dl className="grid gap-5 pt-5 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-slate-500">Cultivo</dt>
                <dd className="mt-1 font-medium text-slate-800">{lot.cultivo}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Variedad registrada</dt>
                <dd className="mt-1 font-medium text-slate-800">{lot.variedad}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Fecha de registro</dt>
                <dd className="mt-1 font-medium text-slate-800">{lot.fecha}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Unidades visibles estimadas</dt>
                <dd className="mt-1 text-2xl font-semibold text-[#276344]">{lot.count_estimate ?? "—"}</dd>
              </div>
            </dl>
          )}
          <div className="mt-6 rounded-xl bg-[#f7faf6] p-4">
            <p className="text-sm font-semibold text-[#183d2d]">Sobre esta estimación</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              La variedad es la que seleccionó el productor. El modelo estima unidades visibles y no identifica automáticamente la variedad.
            </p>
          </div>
          {lot.latest_analysis && (
            <Link
              to={`/analisis/${lot.latest_analysis.image_id}/correccion`}
              state={{ analysis: lot.latest_analysis, lotId: lot.id }}
              className="mt-5 inline-flex rounded-xl border border-[#1d573b] px-4 py-2.5 text-sm font-semibold text-[#1d573b] hover:bg-[#f1f7f0]"
            >
              {user.role === "tecnico" ? "Revisar análisis" : "Corregir estimación"}
            </Link>
          )}
          {canEdit && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => setEditing(true)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Editar borrador
              </button>
              <button onClick={removeLot} disabled={busy} className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">
                Eliminar borrador
              </button>
            </div>
          )}
          {["productor", "admin"].includes(user.role) && lot.estado === "Revisado" && (
            <button onClick={publishLot} disabled={busy} className="mt-4 rounded-xl bg-[#1d573b] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
              {busy ? "Compartiendo..." : "Compartir ficha"}
            </button>
          )}
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        </section>

        <aside className="rounded-2xl border border-[#e5ece5] bg-white p-5 text-center shadow-[0_8px_24px_rgba(27,62,43,0.04)] sm:p-6">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf5ed] text-[#276344]">
            <NavIcon name="lots" />
          </div>
          <h2 className="mt-3 font-semibold text-[#183d2d]">Ficha pública del lote</h2>
          <p className="mt-1 text-sm text-slate-500">
            {lot.estado === "Compartido"
              ? "Escanea el código para consultar la información autorizada."
              : "Comparte el lote para activar su ficha pública y el código QR."}
          </p>
          {lot.estado === "Compartido" ? (
            <>
              <div className="mx-auto mt-4 flex w-fit items-center justify-center rounded-2xl border border-[#edf1ed] bg-white p-3">
                <QRCodeSVG value={publicUrl} size={176} level="M" includeMargin title="Código QR de la ficha pública" />
              </div>
              <a href={publicUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-[#1d573b] px-4 py-3 text-sm font-semibold text-white hover:bg-[#17472f]">
                Abrir ficha pública
              </a>
            </>
          ) : (
            <div className="mx-auto mt-4 flex h-48 w-48 items-center justify-center rounded-2xl border border-dashed border-[#cbd9cb] bg-[#f7faf6] text-sm text-slate-500">
              QR inactivo
            </div>
          )}
          {isMockMode && (
            <p className="mt-3 text-xs leading-5 text-slate-500">
              En modo demo, el QR abre la ficha dentro de esta aplicación.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}

function NewLotForm() {
  const navigate = useNavigate();
  const [existingLots, setExistingLots] = useState([]);
  const [useExisting, setUseExisting] = useState(false);
  const [selectedLotId, setSelectedLotId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [variety, setVariety] = useState("Barraganete");
  const [file, setFile] = useState(null);
  const [savedLot, setSavedLot] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getLots()
      .then((items) => {
        if (active) setExistingLots(items);
      })
      .catch((reason) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "No se pudieron cargar los lotes");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function saveLot(action) {
    setError("");
    if (action === "analyze" && !file) {
      setError("Selecciona una fotografía antes de analizar.");
      return;
    }
    if (useExisting && !selectedLotId) {
      setError("Selecciona el lote al que pertenece esta fotografía.");
      return;
    }

    setBusy(true);
    let lot = useExisting
      ? existingLots.find((item) => String(item.id) === selectedLotId)
      : savedLot;
    try {
      if (useExisting && !lot) {
        throw new Error("No se encontró el lote seleccionado");
      }
      if (!useExisting && !lot) {
        lot = await createLot({
          cultivo: "Plátano",
          variedad: variety,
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
        state: {
          lotId: lot.id,
          lotCode: lot.public_code,
          lotVariety: lot.variedad,
          imageFile: file,
        },
      });
    } catch (reason) {
      const detail =
        reason instanceof Error ? reason.message : "Error inesperado";
      setError(
        useExisting && lot
          ? `No se pudo completar la acción en el lote ${lot.public_code}: ${detail}`
          : lot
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
          Crea un registro o añade una fotografía a un lote que ya existe.
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          saveLot("draft");
        }}
        className="space-y-5 rounded-2xl border border-farm-100 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="grid gap-2 rounded-xl bg-[#f7faf6] p-1 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setUseExisting(false)}
            className={`rounded-lg px-3 py-2.5 text-sm font-semibold ${!useExisting ? "bg-white text-[#1d573b] shadow-sm" : "text-slate-500"}`}
          >
            Crear lote nuevo
          </button>
          <button
            type="button"
            onClick={() => setUseExisting(true)}
            className={`rounded-lg px-3 py-2.5 text-sm font-semibold ${useExisting ? "bg-white text-[#1d573b] shadow-sm" : "text-slate-500"}`}
          >
            Usar lote existente
          </button>
        </div>

        {useExisting ? (
          <label className="block text-sm font-medium text-slate-700">
            Selecciona un lote
            <select
              required
              value={selectedLotId}
              onChange={(event) => setSelectedLotId(event.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3"
            >
              <option value="">Elige un lote registrado</option>
              {existingLots.map((lot) => (
                <option key={lot.id} value={lot.id}>
                  {lot.public_code} · {lot.variedad} · {lot.estado}
                </option>
              ))}
            </select>
            {!existingLots.length && (
              <span className="mt-2 block text-xs text-slate-500">
                Todavía no tienes lotes. Crea uno para poder seleccionarlo.
              </span>
            )}
          </label>
        ) : (
          <>
            <label className="block text-sm font-medium text-slate-700">
              Fecha de registro
              <input
                type="date"
                required
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Variedad registrada
              <input
                list="banana-varieties"
                required
                minLength={2}
                maxLength={100}
                value={variety}
                onChange={(event) => setVariety(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
              />
              <datalist id="banana-varieties">
                {BANANA_VARIETIES.map((item) => <option key={item} value={item} />)}
              </datalist>
              <span className="mt-1 block text-xs font-normal text-slate-500">
                Puedes escribir otra variedad. El modelo cuenta unidades visibles; no identifica la variedad.
              </span>
            </label>
          </>
        )}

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
            Usa buena iluminación, mantén la cámara estable y procura que las unidades queden visibles dentro del encuadre.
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
  const [lotInfo, setLotInfo] = useState({
    lot_id: location.state?.lotId,
    public_code: location.state?.lotCode,
    variedad: location.state?.lotVariety,
  });
  const lotId = lotInfo?.lot_id || location.state?.lotId;
  const analysisRequests = useRef(new Map());
  const [previewUrl, setPreviewUrl] = useState("");
  const [dimensions, setDimensions] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getImageInfo(imageId)
      .then((info) => {
        if (active) setLotInfo(info);
      })
      .catch((reason) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "No se encontró el lote de la imagen");
        }
      });
    return () => {
      active = false;
    };
  }, [imageId]);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl(getImageUrl(imageId));
      return undefined;
    }

    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile, imageId]);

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
        {lotInfo?.public_code && (
          <p className="mt-2 text-sm font-medium text-[#276344]">
            Lote {lotInfo.public_code} · Variedad registrada: {lotInfo.variedad}
          </p>
        )}
      </div>

      {isMockMode && (
        <p role="note" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Modo demostración: las detecciones mostradas son de ejemplo y no corresponden a un análisis real de la fotografía.
        </p>
      )}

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
                    crossOrigin={isMockMode ? undefined : "use-credentials"}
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
                            <text
                              x={detection.x1}
                              y={Math.max(16, detection.y1 - 5)}
                              fill={low ? "#c2410c" : "#166534"}
                              fontSize={Math.max(14, dimensions.width / 60)}
                              fontWeight="700"
                              paintOrder="stroke"
                              stroke="white"
                              strokeLinejoin="round"
                              strokeWidth={Math.max(3, dimensions.width / 200)}
                            >
                              Plátano visible {index + 1}
                            </text>
                            <title>
                              Plátano visible {index + 1}; confianza: {Math.round(detection.conf * 100)}%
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
              {lotInfo?.variedad && (
                <p className="rounded-xl bg-[#f7faf6] p-3 text-xs leading-5 text-slate-600">
                  Variedad registrada por el productor: <strong>{lotInfo.variedad}</strong>. La IA no clasifica variedades.
                </p>
              )}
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

function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "productor",
  });
  const [passwords, setPasswords] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getUsers()
      .then((items) => {
        if (active) setUsers(items);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "Error inesperado");
      });
    return () => {
      active = false;
    };
  }, []);

  async function refreshUsers() {
    setUsers(await getUsers());
  }

  async function addUser(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      await createUser({ ...form, email: form.email.trim().toLowerCase() });
      setForm({ name: "", email: "", password: "", role: "productor" });
      await refreshUsers();
      setMessage("La cuenta fue creada.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo crear la cuenta");
    } finally {
      setSaving(false);
    }
  }

  async function saveUser(user) {
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const password = passwords[user.id]?.trim();
      await updateUser(user.id, {
        name: user.name,
        role: user.role,
        ...(password ? { password } : {}),
      });
      setPasswords((current) => ({ ...current, [user.id]: "" }));
      await refreshUsers();
      setMessage(`Se actualizó la cuenta de ${user.email}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo actualizar la cuenta");
    } finally {
      setSaving(false);
    }
  }

  async function removeUser(user) {
    if (!window.confirm(`¿Eliminar la cuenta ${user.email}?`)) return;
    setError("");
    setMessage("");
    setSaving(true);
    try {
      await deleteUser(user.id);
      await refreshUsers();
      setMessage("La cuenta fue eliminada.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo eliminar la cuenta");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-[#4c785e]">ADMINISTRACIÓN</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#183d2d] sm:text-3xl">Usuarios y roles</h1>
        <p className="mt-1 text-sm text-slate-500">Crea cuentas, asigna permisos y restablece contraseñas.</p>
      </header>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {message && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{message}</p>}
      {users === null && !error && <p role="status" className="text-sm text-slate-600">Cargando usuarios...</p>}

      <form onSubmit={addUser} className="grid gap-4 rounded-2xl border border-[#e5ece5] bg-white p-5 shadow-sm md:grid-cols-2">
        <h2 className="font-semibold text-[#183d2d] md:col-span-2">Crear cuenta</h2>
        <label className="text-sm font-medium text-slate-700">
          Nombre
          <input required minLength={2} maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-2.5" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Correo
          <input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-2.5" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Contraseña (mínimo 10 caracteres)
          <input required type="password" minLength={10} maxLength={128} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-2.5" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Rol
          <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5">
            <RoleOptions />
          </select>
        </label>
        <button disabled={saving} className="rounded-xl bg-[#1d573b] px-4 py-3 text-sm font-semibold text-white hover:bg-[#17472f] disabled:opacity-60 md:col-span-2">
          {saving ? "Guardando..." : "Crear cuenta"}
        </button>
      </form>

      <section className="space-y-3">
        <h2 className="font-semibold text-[#183d2d]">{users ? `${users.length} cuentas registradas` : "Cuentas"}</h2>
        {(users || []).map((account) => (
          <article key={account.id} className="grid gap-3 rounded-2xl border border-[#e5ece5] bg-white p-4 shadow-sm md:grid-cols-[minmax(0,1fr)_180px_minmax(180px,0.8fr)_auto_auto] md:items-end">
            <label className="text-xs font-medium text-slate-500">
              Nombre · {account.email}
              <input value={account.name} onChange={(event) => setUsers((current) => current.map((item) => item.id === account.id ? { ...item, name: event.target.value } : item))} className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800" />
            </label>
            <label className="text-xs font-medium text-slate-500">
              Rol
              <select value={account.role} onChange={(event) => setUsers((current) => current.map((item) => item.id === account.id ? { ...item, role: event.target.value } : item))} className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800">
                <RoleOptions />
              </select>
            </label>
            <label className="text-xs font-medium text-slate-500">
              Nueva contraseña (opcional)
              <input type="password" minLength={10} maxLength={128} value={passwords[account.id] || ""} onChange={(event) => setPasswords((current) => ({ ...current, [account.id]: event.target.value }))} placeholder="Mínimo 10 caracteres" className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </label>
            <button disabled={saving} onClick={() => saveUser(account)} className="rounded-lg border border-[#dce6dc] px-4 py-2 text-sm font-semibold text-[#276344] hover:bg-[#f5f8f4] disabled:opacity-60">Guardar</button>
            <button disabled={saving || account.id === currentUser.id} onClick={() => removeUser(account)} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40">Eliminar</button>
          </article>
        ))}
      </section>
    </section>
  );
}

function RoleOptions() {
  return (
    <>
      <option value="productor">Productor</option>
      <option value="tecnico">Técnico</option>
      <option value="comprador">Comprador</option>
      <option value="admin">Administrador</option>
    </>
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

function roleLabel(role) {
  return { admin: "Administrador", productor: "Productor", tecnico: "Técnico", comprador: "Comprador" }[role] || role;
}

function AccessDenied() {
  return (
    <section className="rounded-2xl border border-[#e5ece5] bg-white p-6">
      <h1 className="text-xl font-semibold text-[#183d2d]">Acceso no disponible</h1>
      <p className="mt-2 text-sm text-slate-600">Tu rol no tiene permiso para esta sección.</p>
      <Link to="/" className="mt-4 inline-flex text-sm font-semibold text-[#276344] hover:underline">
        Volver al panel
      </Link>
    </section>
  );
}

function AuthenticatedApp({ user, onLogout }) {
  const links = navigationByRole[user.role] || navigationByRole.productor;
  const role = roleLabel(user.role);
  return (
    <div className="min-h-screen bg-[#f4f7f4] text-slate-900 md:pl-64">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-[#173f30] px-4 py-5 text-white md:flex">
        <Link to="/" className="flex items-center gap-3 px-2">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#c8e4c9]">
            <NavIcon name="lots" className="h-6 w-6" />
          </span>
          <span>
            <span className="block text-lg font-bold tracking-tight">CosechaLens</span>
            <span className="block text-xs text-emerald-100/65">Gestión de cosecha</span>
          </span>
        </Link>

        <p className="mb-2 mt-10 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-100/45">
          Espacio {role.toLowerCase()}
        </p>
        <nav className="flex flex-col gap-1" aria-label="Navegación principal">
          <NavigationLinks role={user.role} />
        </nav>

        <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-sm font-semibold">Plátano</p>
          <p className="mt-1 text-xs leading-5 text-emerald-100/65">
            Fotografía, revisión y ficha compartible en un solo lugar.
          </p>
        </div>
      </aside>

      <div className="min-h-screen">
        <header className="sticky top-0 z-10 border-b border-[#e5ece5] bg-white/95 px-4 py-3 backdrop-blur sm:px-7 lg:px-9">
          <div className="mx-auto flex max-w-[1500px] items-center justify-between">
            <Link to="/" className="flex items-center gap-2 md:hidden">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1d573b] text-white">
                <NavIcon name="lots" className="h-5 w-5" />
              </span>
              <span className="font-bold text-[#183d2d]">CosechaLens</span>
            </Link>
            <div className="hidden md:block">
              <p className="text-sm font-semibold text-[#183d2d]">Panel {role.toLowerCase()}</p>
              <p className="text-xs text-slate-500">Administra tus registros de cosecha</p>
            </div>
            <div className="flex items-center gap-2">
              {isMockMode && (
                <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                  Modo demo
                </span>
              )}
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e6f0e5] text-sm font-bold text-[#276344]">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden text-sm font-medium text-slate-700 sm:inline">
                {user.name} · {role}
              </span>
              <button onClick={onLogout} className="ml-1 rounded-lg px-2 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800">
                Salir
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-6 pb-24 sm:px-7 sm:py-8 sm:pb-24 lg:px-9">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route
              path="/lotes/:id"
              element={user.role === "comprador" ? <Navigate to="/lotes" replace /> : <LotDetails />}
            />
            <Route path="/lotes" element={<LotListPage />} />
            <Route path="/planes" element={<PlansPage authenticated />} />
            <Route path="/suscripcion" element={<SubscriptionPage />} />
            <Route
              path="/nuevo-analisis"
              element={["productor", "admin"].includes(user.role) ? <NewLotForm /> : <AccessDenied />}
            />
            <Route
              path="/analisis/:imageId"
              element={user.role !== "comprador" ? <AnalysisPage /> : <AccessDenied />}
            />
            <Route
              path="/analisis/:imageId/correccion"
              element={user.role !== "comprador" ? <CorrectionPage /> : <AccessDenied />}
            />
            <Route
              path="/historial"
              element={user.role !== "comprador" ? <LotListPage history /> : <Navigate to="/lotes" replace />}
            />
            <Route
              path="/admin/usuarios"
              element={user.role === "admin" ? <AdminUsersPage /> : <AccessDenied />}
            />
            <Route
              path="/admin/planes"
              element={user.role === "admin" ? <AdminBillingPage /> : <AccessDenied />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-20 grid border-t border-[#e5ece5] bg-white/95 px-1 py-2 backdrop-blur md:hidden"
        style={{ gridTemplateColumns: `repeat(${links.length}, minmax(0, 1fr))` }}
        aria-label="Navegación principal"
      >
        {links.map(({ to, shortLabel, icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-[10px] font-semibold ${
                isActive ? "text-[#276344]" : "text-slate-500"
              }`
            }
          >
            <NavIcon name={icon} className="h-5 w-5" />
            <span>{shortLabel}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function App() {
  const location = useLocation();
  const isPublicPage =
    location.pathname.startsWith("/p/") ||
    ["/precios", "/proyecto"].includes(location.pathname);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!isPublicPage);
  const [connectionError, setConnectionError] = useState("");

  useEffect(() => {
    if (isPublicPage) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        if (active) setConnectionError("No se pudo conectar con CosechaLens. Verifica que el backend esté ejecutándose.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isPublicPage]);

  if (isPublicPage) {
    return (
      <div className="min-h-screen bg-[#f4f7f4] px-4 py-6 text-slate-900 sm:px-6 sm:py-10">
        <header className="mx-auto mb-6 flex max-w-5xl items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1d573b] text-white">
              <NavIcon name="lots" />
            </span>
            <span>
              <span className="block font-bold text-[#183d2d]">CosechaLens</span>
              <span className="block text-xs text-slate-500">Trazabilidad de cosecha</span>
            </span>
          </Link>
          <nav className="flex items-center gap-3 text-xs font-semibold text-[#276344] sm:text-sm" aria-label="Información">
            <Link to="/precios" className="hover:underline">Planes</Link>
            <Link to="/proyecto" className="hover:underline">Misión y visión</Link>
            {location.pathname.startsWith("/p/") && (
              <span className="hidden rounded-full bg-white px-3 py-1.5 shadow-sm sm:inline">Ficha pública</span>
            )}
          </nav>
        </header>
        <main className="mx-auto max-w-5xl">
          <Routes>
            <Route path="/p/:codigo" element={<PublicLotPage />} />
            <Route path="/precios" element={<PlansPage />} />
            <Route path="/proyecto" element={<ProjectPage />} />
          </Routes>
        </main>
      </div>
    );
  }

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center text-sm text-slate-600">Comprobando sesión...</main>;
  }
  if (!user) {
    return (
      <LoginPage
        onAuthenticated={setUser}
        connectionError={connectionError}
      />
    );
  }

  return (
    <AuthContext.Provider value={{ user }}>
      <AuthenticatedApp
        user={user}
        onLogout={async () => {
          await logout();
          setUser(null);
        }}
      />
    </AuthContext.Provider>
  );
}

export default App;
