import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  assignClientPlan,
  getBillingClients,
  getBillingPlans,
  getMySubscription,
  getPaymentHistory,
  getAdminPlans,
  getPlanRequests,
  requestPlan,
  updateAdminPlan,
  updatePlanRequest,
} from "./api.js";

const cardClass = "rounded-2xl border border-[#e5ece5] bg-white p-5 shadow-[0_8px_24px_rgba(27,62,43,0.04)]";
const fieldClass = "mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm";

function PageTitle({ eyebrow, title, children }) {
  return (
    <header>
      <p className="text-sm font-semibold uppercase tracking-wide text-[#4c785e]">{eyebrow}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#183d2d]">{title}</h1>
      {children && <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{children}</p>}
    </header>
  );
}

function formatPrice(cents) {
  if (cents === null || cents === undefined) return "Cotizar";
  if (cents === 0) return "Gratis";
  return `$${(cents / 100).toFixed(2)} / mes`;
}

function formatLimit(value, unit) {
  if (value === null || value === undefined) return "A convenir";
  if (value === 0) return "No incluido";
  return `${value} ${unit}`;
}

function PlanCard({ plan, authenticated, onRequest, busy }) {
  const isQuote = plan.price_cents === null;
  return (
    <article className={`${cardClass} flex flex-col ${plan.code === "premium" ? "ring-2 ring-[#4c785e]" : ""}`}>
      <div>
        <p className="text-sm font-semibold text-[#4c785e]">{plan.name}</p>
        <p className="mt-3 text-3xl font-bold text-[#183d2d]">{formatPrice(plan.price_cents)}</p>
        <p className="mt-1 text-xs text-slate-500">Precio mensual de demostración</p>
      </div>
      <dl className="mt-5 space-y-2 border-y border-[#edf1ed] py-4 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Análisis</dt><dd className="font-medium">{formatLimit(plan.analysis_limit, "al mes")}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Lotes</dt><dd className="font-medium">{formatLimit(plan.lot_limit, "al mes")}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Almacenamiento</dt><dd className="font-medium">{formatLimit(plan.storage_gb, "GB")}</dd></div>
        {plan.audience === "buyer" && (
          <div className="flex justify-between gap-3"><dt className="text-slate-500">Proveedores</dt><dd className="font-medium">{formatLimit(plan.supplier_limit, "proveedores")}</dd></div>
        )}
      </dl>
      <ul className="my-4 flex-1 space-y-2 text-sm text-slate-600">
        {plan.features.map((feature) => <li key={feature}>✓ {feature}</li>)}
      </ul>
      {authenticated ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => onRequest(plan.code)}
          className="w-full rounded-xl bg-[#1d573b] px-4 py-3 text-sm font-semibold text-white hover:bg-[#17472f] disabled:opacity-60"
        >
          {busy ? "Enviando..." : isQuote ? "Solicitar contacto" : "Solicitar plan"}
        </button>
      ) : (
        <Link to="/" className="block rounded-xl bg-[#1d573b] px-4 py-3 text-center text-sm font-semibold text-white hover:bg-[#17472f]">
          Inicia sesión para solicitar
        </Link>
      )}
    </article>
  );
}

export function PlansPage({ authenticated = false }) {
  const [plans, setPlans] = useState([]);
  const [busyPlan, setBusyPlan] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getBillingPlans()
      .then((items) => { if (active) setPlans(items); })
      .catch((reason) => { if (active) setError(reason.message || "No se pudieron cargar los planes"); });
    return () => { active = false; };
  }, []);

  async function submitRequest(planCode) {
    setError("");
    setMessage("");
    setBusyPlan(planCode);
    try {
      const result = await requestPlan(planCode);
      setMessage(result.message);
    } catch (reason) {
      setError(reason.message || "No se pudo registrar la solicitud");
    } finally {
      setBusyPlan("");
    }
  }

  return (
    <div className="space-y-7">
      <PageTitle eyebrow="CosechaLens SaaS" title="Planes y suscripciones">
        Elige la capacidad que se ajuste a tu operación. Los precios y límites visibles son valores de demostración y se pueden configurar desde administración.
      </PageTitle>
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
        Esta versión no está conectada a una pasarela de pago. Solicitar un plan solo registra una solicitud de contacto; no se realiza ni se simula ningún cobro.
      </p>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {message && <p role="status" className="rounded-xl bg-[#edf5ed] p-3 text-sm text-[#183d2d]">{message}</p>}
      {plans.length ? (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard key={plan.code} plan={plan} authenticated={authenticated} onRequest={submitRequest} busy={busyPlan === plan.code} />
          ))}
        </section>
      ) : !error ? <p role="status">Cargando planes...</p> : null}
      <section className={`${cardClass} bg-[#f7faf6]`}>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#4c785e]">Oportunidades futuras</p>
        <h2 className="mt-1 text-lg font-semibold text-[#183d2d]">Publicidad agrícola y patrocinios</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Se podrán explorar espacios patrocinados por proveedores agrícolas y alianzas comerciales. No están activos y se mantendrán fuera de las pantallas principales del producto.
        </p>
      </section>
    </div>
  );
}

export function ProjectPage() {
  return (
    <div className="space-y-5">
      <PageTitle eyebrow="Nuestro propósito" title="Misión y visión">
        Tecnología práctica para mejorar el registro y la comunicación de la cosecha.
      </PageTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <section className={cardClass}>
          <h2 className="text-xl font-semibold text-[#183d2d]">Misión</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Facilitar a productores y organizaciones el registro digital de sus lotes mediante estimaciones visuales revisables, historial y fichas compartibles, conservando siempre la decisión humana.
          </p>
        </section>
        <section className={cardClass}>
          <h2 className="text-xl font-semibold text-[#183d2d]">Visión</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Ser una herramienta accesible de trazabilidad agrícola que conecte a productores, técnicos, asociaciones y compradores con información clara y responsable sobre cada cosecha.
          </p>
        </section>
      </div>
      <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
        Las estimaciones son visuales y no constituyen una certificación oficial ni un diagnóstico de calidad o enfermedades.
      </p>
    </div>
  );
}

function QuotaCard({ label, used, limit }) {
  const noLimit = limit === null || limit === undefined;
  const exhausted = !noLimit && limit > 0 && used >= limit;
  const nearLimit = !noLimit && limit > 0 && used / limit >= 0.8;
  return (
    <div className="rounded-xl bg-[#f7faf6] p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-[#183d2d]">
        {used} / {noLimit ? "Ilimitado" : limit}
      </p>
      {exhausted && <p className="mt-2 text-xs font-medium text-red-700">Límite alcanzado. Solicita un cambio de plan.</p>}
      {!exhausted && nearLimit && <p className="mt-2 text-xs font-medium text-amber-800">Estás cerca del límite de este período.</p>}
      {!noLimit && limit === 0 && <p className="mt-2 text-xs text-slate-500">No incluido en el plan actual.</p>}
    </div>
  );
}

export function SubscriptionPage() {
  const [subscription, setSubscription] = useState(null);
  const [payments, setPayments] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getMySubscription(), getPaymentHistory()])
      .then(([current, history]) => {
        if (active) {
          setSubscription(current);
          setPayments(history);
        }
      })
      .catch((reason) => { if (active) setError(reason.message || "No se pudo cargar la suscripción"); });
    return () => { active = false; };
  }, []);

  if (error) return <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>;
  if (!subscription) return <p role="status">Cargando suscripción...</p>;

  const { plan } = subscription;
  return (
    <div className="space-y-6">
      <PageTitle eyebrow="Cuenta" title="Mi suscripción">Consulta tu plan, el uso del período y las solicitudes de cambio.</PageTitle>
      <section className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Plan actual</p>
            <h2 className="mt-1 text-2xl font-semibold text-[#183d2d]">{plan.name}</h2>
            <p className="mt-1 text-sm text-slate-600">Estado: {subscription.status === "assigned_by_admin" ? "Asignado por administración (sin cobro en la aplicación)" : subscription.status}</p>
            <p className="mt-1 text-sm text-slate-600">Precio de demostración: {formatPrice(plan.price_cents)}</p>
          </div>
          <Link to="/planes" className="rounded-xl bg-[#1d573b] px-4 py-3 text-sm font-semibold text-white">Ver planes</Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <QuotaCard label="Análisis este mes" used={subscription.analysis_used} limit={plan.analysis_limit} />
          <QuotaCard label="Lotes registrados este mes" used={subscription.lot_used} limit={plan.lot_limit} />
        </div>
        {subscription.pending_requests?.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Solicitudes pendientes: {subscription.pending_requests.map((item) => item.plan_name).join(", ")}. No se ha realizado ningún cobro.
          </div>
        )}
      </section>

      <section className={cardClass}>
        <h2 className="text-lg font-semibold text-[#183d2d]">Historial de pagos</h2>
        {payments.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500"><tr><th className="py-2">Fecha</th><th>Referencia</th><th>Estado</th><th>Importe</th></tr></thead>
              <tbody>{payments.map((payment) => (
                <tr key={payment.id} className="border-t border-slate-100">
                  <td className="py-3">{payment.paid_at ? new Date(payment.paid_at).toLocaleDateString() : new Date(payment.created_at).toLocaleDateString()}</td>
                  <td>{payment.reference || "—"}</td>
                  <td>{payment.status}</td>
                  <td>{(payment.amount_cents / 100).toFixed(2)} {payment.currency}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2 text-sm leading-6 text-slate-600">
            No hay pagos registrados. No se ha conectado una pasarela; las solicitudes de plan no generan pagos.
          </p>
        )}
      </section>
    </div>
  );
}

function PlanEditor({ plan, onSave }) {
  const [values, setValues] = useState({
    price: plan.price_cents == null ? "" : (plan.price_cents / 100).toFixed(2),
    analysis_limit: plan.analysis_limit ?? "",
    lot_limit: plan.lot_limit ?? "",
    storage_gb: plan.storage_gb ?? "",
    active: plan.active,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const optionalNumber = (value) => value === "" ? null : Number(value);
      await onSave(plan.code, {
        price_cents: optionalNumber(values.price) === null ? null : Math.round(Number(values.price) * 100),
        analysis_limit: optionalNumber(values.analysis_limit),
        lot_limit: optionalNumber(values.lot_limit),
        storage_gb: optionalNumber(values.storage_gb),
        active: values.active,
      });
    } catch (reason) {
      setError(reason.message || "No se pudo guardar el plan");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${cardClass} space-y-3`}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold text-[#183d2d]">{plan.name}</h3>
        <label className="flex items-center gap-2 text-xs text-slate-600">
          <input type="checkbox" checked={values.active} onChange={(event) => setValues({ ...values, active: event.target.checked })} />
          Disponible
        </label>
      </div>
      <label className="block text-xs text-slate-600">Precio mensual USD (vacío = cotizar)
        <input className={fieldClass} type="number" min="0" step="0.01" value={values.price} onChange={(event) => setValues({ ...values, price: event.target.value })} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-slate-600">Análisis/mes
          <input className={fieldClass} type="number" min="0" value={values.analysis_limit} onChange={(event) => setValues({ ...values, analysis_limit: event.target.value })} />
        </label>
        <label className="text-xs text-slate-600">Lotes/mes
          <input className={fieldClass} type="number" min="0" value={values.lot_limit} onChange={(event) => setValues({ ...values, lot_limit: event.target.value })} />
        </label>
      </div>
      <label className="block text-xs text-slate-600">Almacenamiento GB
        <input className={fieldClass} type="number" min="0" value={values.storage_gb} onChange={(event) => setValues({ ...values, storage_gb: event.target.value })} />
      </label>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      <button disabled={busy} className="rounded-lg bg-[#1d573b] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Guardando..." : "Guardar valores"}</button>
    </form>
  );
}

export function AdminBillingPage() {
  const [plans, setPlans] = useState([]);
  const [clients, setClients] = useState([]);
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [assignments, setAssignments] = useState({});

  async function load() {
    const [allPlans, allClients, allRequests] = await Promise.all([getAdminPlans(), getBillingClients(), getPlanRequests()]);
    setPlans(allPlans);
    setClients(allClients);
    setRequests(allRequests);
    setAssignments(Object.fromEntries(allClients.map((client) => [client.id, client.plan_code])));
  }

  useEffect(() => {
    let active = true;
    Promise.all([getAdminPlans(), getBillingClients(), getPlanRequests()])
      .then(([allPlans, allClients, allRequests]) => {
        if (!active) return;
        setPlans(allPlans);
        setClients(allClients);
        setRequests(allRequests);
        setAssignments(Object.fromEntries(allClients.map((client) => [client.id, client.plan_code])));
      })
      .catch((reason) => { if (active) setError(reason.message || "No se pudo cargar la administración"); });
    return () => { active = false; };
  }, []);

  async function savePlan(code, values) {
    setError("");
    setNotice("");
    try {
      await updateAdminPlan(code, values);
      await load();
      setNotice("Plan actualizado. El precio sigue siendo demostrativo.");
    } catch (reason) {
      setError(reason.message || "No se pudo actualizar el plan");
      throw reason;
    }
  }

  async function saveAssignment(userId) {
    setError("");
    setNotice("");
    try {
      await assignClientPlan(userId, assignments[userId]);
      await load();
      setNotice("Plan asignado por administración; no se registró ningún pago.");
    } catch (reason) {
      setError(reason.message || "No se pudo asignar el plan");
    }
  }

  async function saveRequestStatus(requestId, nextStatus) {
    setError("");
    try {
      await updatePlanRequest(requestId, nextStatus);
      await load();
    } catch (reason) {
      setError(reason.message || "No se pudo actualizar la solicitud");
    }
  }

  if (error && !plans.length && !clients.length) return <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>;

  return (
    <div className="space-y-7">
      <PageTitle eyebrow="Administración" title="Planes y clientes">Configura valores de demostración, revisa solicitudes y asigna planes manualmente. Esta pantalla no procesa pagos.</PageTitle>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-[#edf5ed] p-3 text-sm text-[#183d2d]">{notice}</p>}

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#183d2d]">Configuración de planes</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => <PlanEditor key={plan.code} plan={plan} onSave={savePlan} />)}
        </div>
      </section>

      <section className={`${cardClass} overflow-x-auto`}>
        <h2 className="text-xl font-semibold text-[#183d2d]">Clientes</h2>
        <table className="mt-4 w-full min-w-[700px] text-left text-sm">
          <thead className="text-xs uppercase text-slate-500"><tr><th className="py-2">Cuenta</th><th>Rol</th><th>Uso mensual</th><th>Plan</th><th></th></tr></thead>
          <tbody>{clients.map((client) => (
            <tr key={client.id} className="border-t border-slate-100">
              <td className="py-3"><span className="block font-medium">{client.name}</span><span className="text-xs text-slate-500">{client.email}</span></td>
              <td>{client.role}</td>
              <td>{client.analysis_used} análisis · {client.lot_used} lotes</td>
              <td><select className="rounded-lg border border-slate-200 px-2 py-2" value={assignments[client.id] || client.plan_code} onChange={(event) => setAssignments({ ...assignments, [client.id]: event.target.value })}>{plans.map((plan) => <option key={plan.code} value={plan.code}>{plan.name}</option>)}</select></td>
              <td><button onClick={() => saveAssignment(client.id)} className="rounded-lg border border-[#1d573b] px-3 py-2 text-xs font-semibold text-[#1d573b]">Asignar</button></td>
            </tr>
          ))}</tbody>
        </table>
      </section>

      <section className={`${cardClass} overflow-x-auto`}>
        <h2 className="text-xl font-semibold text-[#183d2d]">Solicitudes de planes</h2>
        {requests.length ? (
          <table className="mt-4 w-full min-w-[650px] text-left text-sm">
            <thead className="text-xs uppercase text-slate-500"><tr><th className="py-2">Cliente</th><th>Plan</th><th>Fecha</th><th>Estado</th></tr></thead>
            <tbody>{requests.map((item) => (
              <tr key={item.id} className="border-t border-slate-100">
                <td className="py-3"><span className="block font-medium">{item.name}</span><span className="text-xs text-slate-500">{item.email}</span></td>
                <td>{item.plan_name}</td>
                <td>{new Date(item.created_at).toLocaleDateString()}</td>
                <td><select className="rounded-lg border border-slate-200 px-2 py-2" value={item.status} onChange={(event) => saveRequestStatus(item.id, event.target.value)}><option value="pending">Pendiente</option><option value="contacted">Contactado</option><option value="rejected">Rechazada</option><option value="closed">Cerrada</option></select></td>
              </tr>
            ))}</tbody>
          </table>
        ) : <p className="mt-2 text-sm text-slate-600">Aún no hay solicitudes.</p>}
      </section>
    </div>
  );
}
