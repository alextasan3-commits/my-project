"use client";

import { useState } from "react";
import { Search, Users, Trash2, ShieldAlert, Loader2 } from "lucide-react";
import { formatDateEs } from "@/lib/constants";
import { LicensePlate } from "./StatusPill";

export interface CustomerItem {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  anonymizedAt: number | null;
  createdAt: number;
  vehicles: Array<{
    id: string;
    licensePlate: string;
    makeModel: string;
    year: number | null;
  }>;
}

export function CustomersClient({
  initialItems,
}: {
  initialItems: CustomerItem[];
}) {
  const [items, setItems] = useState<CustomerItem[]>(initialItems);
  const [query, setQuery] = useState("");
  const [confirmTarget, setConfirmTarget] = useState<CustomerItem | null>(null);
  const [confirmCheck, setConfirmCheck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reload(q?: string) {
    const url = q?.trim()
      ? `/api/customers?q=${encodeURIComponent(q.trim())}`
      : "/api/customers";
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    await reload(query);
  }

  async function handleAnonymize() {
    if (!confirmTarget) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/customers/${confirmTarget.id}/anonymize`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudo borrar los datos del cliente.");
        return;
      }
      setFeedback(
        `Datos personales eliminados (RGPD) y ${data.revokedLinksCount} enlace(s) de seguimiento revocados.`
      );
      setConfirmTarget(null);
      setConfirmCheck(false);
      await reload(query);
    } catch {
      setError("Error de conexión.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Clientes
        </h1>
        <p className="text-sm text-slate-600">
          Consulta tus clientes habituales o elimina sus datos personales si lo
          solicitan (RGPD).
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, teléfono o correo..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 text-sm outline-none focus:border-[#0f4c81]"
          />
        </div>
        <button
          type="submit"
          className="h-11 rounded-xl bg-[#0f4c81] px-4 text-sm font-semibold text-white hover:bg-[#0b3a63]"
        >
          Buscar
        </button>
      </form>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {feedback}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-slate-900">
            Sin clientes todavía
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Se crearán automáticamente cuando registres un coche o recibas una
            cita.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((customer) => {
            const isErased = Boolean(customer.anonymizedAt);
            return (
              <article
                key={customer.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {customer.fullName}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {customer.phone}
                      {customer.email ? ` · ${customer.email}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Alta: {formatDateEs(customer.createdAt)}
                      {isErased &&
                        ` · Datos eliminados el ${formatDateEs(
                          customer.anonymizedAt
                        )}`}
                    </p>
                  </div>

                  {!isErased && (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmTarget(customer);
                        setConfirmCheck(false);
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Borrar datos (RGPD)</span>
                    </button>
                  )}
                </div>

                {customer.vehicles.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    {customer.vehicles.map((v) => (
                      <div
                        key={v.id}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                      >
                        <LicensePlate plate={v.licensePlate} />
                        <span className="font-medium text-slate-700">
                          {v.makeModel}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Doble confirmación de borrado RGPD */}
      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Eliminar datos personales
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Se borrará el nombre, teléfono y correo de{" "}
                  <strong>{confirmTarget.fullName}</strong> y se revocarán al
                  instante todos sus enlaces de seguimiento activos. Esta acción
                  no se puede deshacer.
                </p>
              </div>
            </div>

            <label className="mt-4 flex cursor-pointer items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
              <input
                type="checkbox"
                checked={confirmCheck}
                onChange={(e) => setConfirmCheck(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded"
              />
              <span>
                Confirmo que quiero anonimizar los datos personales de este
                cliente.
              </span>
            </label>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="h-11 flex-1 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!confirmCheck || busy}
                onClick={handleAnonymize}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Eliminar datos</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
