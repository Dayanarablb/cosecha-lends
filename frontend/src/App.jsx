import { NavLink, Route, Routes } from "react-router-dom";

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

function Home() {
  return (
    <section className="rounded-2xl bg-farm-800 p-6 text-white shadow-sm sm:p-8">
      <p className="text-sm font-medium text-farm-100">Bienvenido a CosechaLens</p>
      <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
        Tu cosecha, más fácil de revisar.
      </h2>
      <p className="mt-3 max-w-xl text-sm leading-6 text-farm-50">
        Registra lotes y revisa las unidades visibles estimadas de plátano.
      </p>
    </section>
  );
}

function App() {
  return (
    <div className="min-h-screen bg-farm-50 text-slate-900">
      <header className="border-b border-farm-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <p className="text-lg font-bold text-farm-800">CosechaLens</p>
            <p className="text-xs text-slate-500">Gestión de cosecha</p>
          </div>
          <span className="rounded-full bg-farm-50 px-3 py-1 text-xs font-medium text-farm-800">
            Productor
          </span>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside className="hidden min-h-[calc(100vh-73px)] w-60 shrink-0 border-r border-farm-100 bg-white p-4 md:block">
          <nav className="flex flex-col gap-2" aria-label="Navegación principal">
            <NavigationLinks />
          </nav>
        </aside>

        <main className="w-full px-4 py-6 pb-24 sm:px-6 md:pb-8">
          <div className="mx-auto max-w-5xl">
            <Routes>
              <Route
                path="/"
                element={
                  <div className="space-y-6">
                    <h1 className="text-2xl font-bold">Inicio</h1>
                    <Home />
                  </div>
                }
              />
              <Route path="/lotes" element={<Placeholder title="Mis lotes" />} />
              <Route
                path="/nuevo-analisis"
                element={<Placeholder title="Nuevo análisis" />}
              />
              <Route
                path="/historial"
                element={<Placeholder title="Historial" />}
              />
            </Routes>
          </div>
        </main>
      </div>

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
    </div>
  );
}

export default App;
