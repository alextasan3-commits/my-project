"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  ChevronRight,
  X,
  Loader2,
  Copy,
  Check,
  Car,
  FileText,
  ExternalLink,
} from "lucide-react";
import {
  QUOTE_STATUS_META,
  WORK_ORDER_STATUSES,
  WORK_ORDER_STATUS_META,
  formatCurrencyCents,
  formatDateTimeEs,
  type QuoteStatus,
  type WorkOrderStatus,
} from "@/lib/constants";
import { LicensePlate, StatusPill } from "./StatusPill";

export interface WorkOrderListItem {
  id: string;
  status: WorkOrderStatus;
  summary: string;
  publicNote: string | null;
  isArchived: boolean;
  createdAt: number;
  updatedAt: number;
  vehicleId: string;
  licensePlate: string;
  makeModel: string;
  year: number | null;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAnonymizedAt: number | null;
  latestQuote: {
    id: string;
    status: string;
    totalCents: number;
  } | null;
}

interface SearchHit {
  vehicleId: string;
  licensePlate: string;
  makeModel: string;
  year: number | null;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
}

export function WorkOrdersBoard({
  initialItems,
}: {
  initialItems: WorkOrderListItem[];
}) {
  const [items, setItems] = useState<WorkOrderListItem[]>(initialItems);
  const [filterStatus, setFilterStatus] = useState<WorkOrderStatus | "all">(
    "all"
  );
  const [statusPickerId, setStatusPickerId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Modal de alta rápida (< 30 segundos)
  const [showCreate, setShowCreate] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [makeModel, setMakeModel] = useState("");
  const [summary, setSummary] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Aviso con enlace recién creado
  const [createdBanner, setCreatedBanner] = useState<{
    workOrderId: string;
    trackingUrl: string;
    plate: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!showCreate || searchQuery.trim().length < 2) {
      setSearchHits([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(searchQuery.trim())}`
        );
        if (res.ok) {
          const data = await res.json();
          setSearchHits(data.results ?? []);
        }
      } catch {
        // silent
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery, showCreate]);

  async function reloadItems() {
    const res = await fetch("/api/work-orders", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
  }

  function applySearchHit(hit: SearchHit) {
    setCustomerName(hit.customerName);
    setCustomerPhone(hit.customerPhone);
    setLicensePlate(hit.licensePlate);
    setMakeModel(hit.makeModel);
    setSearchQuery("");
    setSearchHits([]);
  }

  async function handleQuickStatusChange(
    workOrderId: string,
    newStatus: WorkOrderStatus
  ) {
    setStatusPickerId(null);
    setError(null);
    setUpdatingId(workOrderId);

    // Actualización optimista inmediata
    const previous = items;
    setItems((prev) =>
      prev.map((it) =>
        it.id === workOrderId
          ? { ...it, status: newStatus, updatedAt: Date.now() }
          : it
      )
    );

    try {
      const res = await fetch(`/api/work-orders/${workOrderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setItems(previous);
        setError(body.error ?? "No se pudo cambiar el estado.");
      }
    } catch {
      setItems(previous);
      setError("Error de conexión al actualizar el estado.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);

    try {
      const res = await fetch("/api/work-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          licensePlate,
          makeModel,
          summary,
          createTrackingLink: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudo registrar el coche.");
        return;
      }

      if (data.trackingUrl) {
        setCreatedBanner({
          workOrderId: data.workOrderId,
          trackingUrl: data.trackingUrl,
          plate: licensePlate.toUpperCase(),
        });
      }

      setCustomerName("");
      setCustomerPhone("");
      setLicensePlate("");
      setMakeModel("");
      setSummary("");
      setSearchQuery("");
      setShowCreate(false);
      await reloadItems();
    } catch {
      setError("Error de conexión al registrar el coche.");
    } finally {
      setCreating(false);
    }
  }

  async function copyTrackingUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: el usuario puede copiar manualmente desde el campo
    }
  }

  const visibleItems =
    filterStatus === "all"
      ? items
      : items.filter((item) => item.status === filterStatus);

  const countByStatus = new Map<string, number>();
  for (const item of items) {
    countByStatus.set(item.status, (countByStatus.get(item.status) ?? 0) + 1);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Coches en el taller
          </h1>
          <p className="text-sm text-slate-600">
            Toca el estado de cualquier coche para cambiarlo en 2 segundos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setShowCreate(true);
          }}
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#0f4c81] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0b3a63]"
        >
          <Plus className="h-5 w-5" />
          <span>Registrar coche</span>
        </button>
      </div>

      {createdBanner && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-emerald-950">
                Coche {createdBanner.plate} registrado con enlace seguro
              </p>
              <p className="text-xs text-emerald-800">
                Comparte este enlace con el cliente para que siga el proceso.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copyTrackingUrl(createdBanner.trackingUrl)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copied ? "Copiado" : "Copiar enlace"}</span>
              </button>
              <a
                href={createdBanner.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Abrir enlace</span>
              </a>
              <Link
                href={`/panel/coches/${createdBanner.workOrderId}`}
                className="inline-flex h-9 items-center rounded-lg border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-900"
              >
                Abrir ficha
              </Link>
              <button
                type="button"
                onClick={() => setCreatedBanner(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-emerald-800 hover:bg-emerald-100"
                aria-label="Cerrar aviso"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <input
            type="text"
            readOnly
            value={createdBanner.trackingUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="mt-2.5 h-9 w-full rounded-lg border border-emerald-200 bg-white px-2.5 text-xs text-slate-700"
          />
        </div>
      )}

      {error && !showCreate && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      {/* Filtros rápidos por estado */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterStatus("all")}
          className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
            filterStatus === "all"
              ? "border-[#0f4c81] bg-[#0f4c81] text-white"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Todos ({items.length})
        </button>
        {WORK_ORDER_STATUSES.map((st) => {
          const count = countByStatus.get(st) ?? 0;
          const active = filterStatus === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "border-[#0f4c81] bg-[#0f4c81] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {WORK_ORDER_STATUS_META[st].shortLabel} ({count})
            </button>
          );
        })}
      </div>

      {/* Lista de coches */}
      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Car className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-slate-900">
            {items.length === 0
              ? "Todavía no hay coches en el taller"
              : "No hay coches en este estado"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {items.length === 0
              ? "Pulsa «Registrar coche» para añadir el primero o convierte una cita aceptada."
              : "Prueba a seleccionar otro filtro de estado."}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {visibleItems.map((item) => {
            const isPickerOpen = statusPickerId === item.id;
            const quoteMeta = item.latestQuote
              ? QUOTE_STATUS_META[item.latestQuote.status as QuoteStatus]
              : null;

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <LicensePlate plate={item.licensePlate} />
                      {item.latestQuote && quoteMeta && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${quoteMeta.badgeClass}`}
                        >
                          <FileText className="h-3 w-3" />
                          {formatCurrencyCents(item.latestQuote.totalCents)}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 truncate text-base font-bold text-slate-900">
                      {item.makeModel}
                    </h2>
                    <p className="truncate text-xs text-slate-600">
                      {item.customerName} · {item.customerPhone}
                    </p>
                  </div>

                  <Link
                    href={`/panel/coches/${item.id}`}
                    className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
                  >
                    <span>Ficha</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>

                <p className="mt-2 line-clamp-2 text-sm text-slate-700">
                  {item.summary}
                </p>

                {/* Toque 1: botón grande del estado actual */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() =>
                      setStatusPickerId(isPickerOpen ? null : item.id)
                    }
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left transition hover:border-[#0f4c81] hover:bg-sky-50"
                    title="Toca para cambiar estado"
                  >
                    {updatingId === item.id ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#0f4c81]" />
                    ) : (
                      <StatusPill status={item.status} short />
                    )}
                    <span className="text-xs font-semibold text-[#0f4c81]">
                      {isPickerOpen ? "Cerrar" : "Cambiar estado"}
                    </span>
                  </button>

                  <span className="text-[11px] text-slate-500">
                    {formatDateTimeEs(item.updatedAt)}
                  </span>
                </div>

                {/* Toque 2: elegir el nuevo estado en un toque */}
                {isPickerOpen && (
                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 sm:grid-cols-3">
                    {WORK_ORDER_STATUSES.map((st) => {
                      const meta = WORK_ORDER_STATUS_META[st];
                      const active = item.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleQuickStatusChange(item.id, st)}
                          className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-xs font-semibold leading-tight transition ${
                            active
                              ? "border-[#0f4c81] bg-[#0f4c81] text-white"
                              : "border-slate-200 bg-white text-slate-800 hover:border-[#0f4c81]"
                          }`}
                        >
                          {meta.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal rápido: registrar coche (<30 s) */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-create-title"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2
                  id="quick-create-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Registrar coche en taller
                </h2>
                <p className="text-xs text-slate-500">
                  Si ya vino antes, búscalo por matrícula o teléfono.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
                aria-label="Cerrar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Buscador rápido de cliente habitual */}
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar matrícula, teléfono o cliente habitual..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-[#0f4c81] focus:bg-white focus:ring-2 focus:ring-[#0f4c81]/15"
              />
              {searchHits.length > 0 && (
                <ul className="mt-1.5 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
                  {searchHits.map((hit) => (
                    <li key={hit.vehicleId}>
                      <button
                        type="button"
                        onClick={() => applySearchHit(hit)}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm hover:bg-sky-50"
                      >
                        <div>
                          <span className="font-bold text-slate-900">
                            {hit.licensePlate}
                          </span>{" "}
                          <span className="text-slate-600">{hit.makeModel}</span>
                          <div className="text-xs text-slate-500">
                            {hit.customerName} · {hit.customerPhone}
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#0f4c81]">
                          Rellenar
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Matrícula *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="1234ABC"
                    value={licensePlate}
                    onChange={(e) =>
                      setLicensePlate(e.target.value.toUpperCase())
                    }
                    className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm uppercase tracking-wider outline-none focus:border-[#0f4c81]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Marca y modelo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Volkswagen Golf"
                    value={makeModel}
                    onChange={(e) => setMakeModel(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nombre del cliente *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Carlos Ruiz"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Teléfono *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="Ej. 600 123 456"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Motivo de entrada *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Revisión 60.000 km / ruido en frenos"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={creating}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0f4c81] px-4 text-sm font-semibold text-white transition hover:bg-[#0b3a63] disabled:opacity-60"
              >
                {creating ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    <span>Dar de alta y crear enlace</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
