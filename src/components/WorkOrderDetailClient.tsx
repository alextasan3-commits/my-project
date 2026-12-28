"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  Send,
  Save,
  Link2,
  Copy,
  Check,
  Ban,
  RefreshCw,
  Clock,
  FileText,
  Archive,
  ExternalLink,
} from "lucide-react";
import {
  QUOTE_STATUS_META,
  WORK_ORDER_STATUSES,
  WORK_ORDER_STATUS_META,
  formatCurrencyCents,
  formatDateEs,
  formatDateTimeEs,
  type QuoteStatus,
  type WorkOrderStatus,
} from "@/lib/constants";
import { LicensePlate, StatusPill } from "./StatusPill";

export interface WorkOrderDetailData {
  id: string;
  workshopId: string;
  status: WorkOrderStatus;
  summary: string;
  publicNote: string | null;
  appointmentId: string | null;
  isArchived: boolean;
  createdAt: number;
  updatedAt: number;
  closedAt: number | null;
  vehicleId: string;
  licensePlate: string;
  makeModel: string;
  year: number | null;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  customerAnonymizedAt: number | null;
  events: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string | null;
    actorType: string;
    eventType: string;
    note: string | null;
    createdAt: number;
  }>;
  quotes: Array<{
    id: string;
    title: string;
    notes: string | null;
    status: QuoteStatus;
    totalCents: number;
    sentAt: number | null;
    respondedAt: number | null;
    respondedByName: string | null;
    responseNote: string | null;
    items: Array<{
      id: string;
      description: string;
      quantity: number;
      unitPriceCents: number;
      lineTotalCents: number;
    }>;
  }>;
  links: Array<{
    id: string;
    expiresAt: number;
    revokedAt: number | null;
    lastAccessedAt: number | null;
    createdAt: number;
  }>;
}

interface DraftLine {
  description: string;
  quantity: string;
  unitPriceEuros: string;
}

export function WorkOrderDetailClient({
  initialDetail,
}: {
  initialDetail: WorkOrderDetailData;
}) {
  const router = useRouter();
  const [detail, setDetail] = useState<WorkOrderDetailData>(initialDetail);
  const [publicNote, setPublicNote] = useState(initialDetail.publicNote ?? "");
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Enlace recién creado (el rawToken solo existe al momento de crearlo/regenerarlo)
  const [freshTrackingUrl, setFreshTrackingUrl] = useState<string | null>(null);
  const [copiedFresh, setCopiedFresh] = useState(false);
  const [busyLink, setBusyLink] = useState(false);

  // Editor de presupuesto sencillo
  const [showQuoteEditor, setShowQuoteEditor] = useState(
    initialDetail.quotes.length === 0
  );
  const [quoteTitle, setQuoteTitle] = useState("Presupuesto de reparación");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [lines, setLines] = useState<DraftLine[]>([
    { description: "", quantity: "1", unitPriceEuros: "" },
  ]);
  const [savingQuote, setSavingQuote] = useState(false);

  async function reload() {
    const res = await fetch(`/api/work-orders/${detail.id}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setDetail(data.workOrder);
      setPublicNote(data.workOrder.publicNote ?? "");
    }
  }

  async function changeStatus(nextStatus: WorkOrderStatus) {
    setError(null);
    setFeedback(null);
    setSavingStatus(true);
    try {
      const res = await fetch(`/api/work-orders/${detail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, publicNote }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "No se pudo actualizar el estado.");
        return;
      }
      setFeedback(
        `Estado actualizado a «${WORK_ORDER_STATUS_META[nextStatus].label}».`
      );
      await reload();
    } catch {
      setError("Error de conexión.");
    } finally {
      setSavingStatus(false);
    }
  }

  async function saveNote() {
    setError(null);
    setFeedback(null);
    setSavingNote(true);
    try {
      const res = await fetch(`/api/work-orders/${detail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: detail.status,
          publicNote,
          eventNote: publicNote.trim()
            ? `Nota visible actualizada: ${publicNote.trim()}`
            : undefined,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "No se pudo guardar la nota.");
        return;
      }
      setFeedback("Nota visible para el cliente guardada.");
      await reload();
    } catch {
      setError("Error de conexión.");
    } finally {
      setSavingNote(false);
    }
  }

  async function toggleArchive() {
    const nextArchived = !detail.isArchived;
    const res = await fetch(`/api/work-orders/${detail.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isArchived: nextArchived }),
    });
    if (res.ok) {
      if (nextArchived) {
        router.push("/panel");
        router.refresh();
      } else {
        await reload();
      }
    }
  }

  async function handleSaveQuote(sendNow: boolean) {
    setError(null);
    setFeedback(null);
    setSavingQuote(true);

    try {
      const parsedItems = lines.map((line) => ({
        description: line.description,
        quantity: Number(line.quantity),
        unitPriceEuros: Number(line.unitPriceEuros.replace(",", ".")),
      }));

      const res = await fetch(`/api/work-orders/${detail.id}/quotes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: quoteTitle,
          notes: quoteNotes,
          items: parsedItems,
          sendNow,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "Revisa las partidas del presupuesto.");
        return;
      }

      setFeedback(
        sendNow
          ? "Presupuesto enviado al enlace del cliente."
          : "Presupuesto guardado como borrador."
      );
      setLines([{ description: "", quantity: "1", unitPriceEuros: "" }]);
      setQuoteNotes("");
      setShowQuoteEditor(false);
      await reload();
    } catch {
      setError("Error de conexión al guardar el presupuesto.");
    } finally {
      setSavingQuote(false);
    }
  }

  async function handleSendDraft(quoteId: string) {
    setError(null);
    setFeedback(null);
    const res = await fetch(
      `/api/work-orders/${detail.id}/quotes/${quoteId}/send`,
      { method: "POST" }
    );
    const body = await res.json();
    if (!res.ok) {
      setError(body.error ?? "No se pudo enviar el presupuesto.");
      return;
    }
    setFeedback("Presupuesto enviado al cliente.");
    await reload();
  }

  async function handleGenerateLink(revokePrevious: boolean) {
    setError(null);
    setFeedback(null);
    setBusyLink(true);
    try {
      const res = await fetch(`/api/work-orders/${detail.id}/links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revokePrevious }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "No se pudo generar el enlace.");
        return;
      }
      setFreshTrackingUrl(body.trackingUrl);
      setFeedback(
        revokePrevious
          ? "Enlace anterior revocado y nuevo enlace seguro generado (30 días)."
          : "Nuevo enlace seguro generado (válido 30 días)."
      );
      await reload();
    } catch {
      setError("Error de conexión.");
    } finally {
      setBusyLink(false);
    }
  }

  async function handleRevokeLink(linkId: string) {
    setError(null);
    setFeedback(null);
    setBusyLink(true);
    try {
      const res = await fetch(
        `/api/work-orders/${detail.id}/links/${linkId}/revoke`,
        { method: "POST" }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "No se pudo revocar el enlace.");
        return;
      }
      setFreshTrackingUrl(null);
      setFeedback("Enlace revocado inmediatamente.");
      await reload();
    } catch {
      setError("Error de conexión.");
    } finally {
      setBusyLink(false);
    }
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedFresh(true);
      setTimeout(() => setCopiedFresh(false), 2000);
    } catch {
      // manual copy fallback
    }
  }

  const previewTotalCents = lines.reduce((sum, l) => {
    const qty = Number(l.quantity) || 0;
    const price = Number(l.unitPriceEuros.replace(",", ".")) || 0;
    return sum + Math.round(price * 100) * qty;
  }, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/panel"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver a coches</span>
        </Link>

        <button
          type="button"
          onClick={toggleArchive}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Archive className="h-4 w-4" />
          <span>
            {detail.isArchived ? "Restaurar coche" : "Marcar entregado / archivar"}
          </span>
        </button>
      </div>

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

      {/* Cabecera del vehículo */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <LicensePlate plate={detail.licensePlate} />
              <StatusPill status={detail.status} />
            </div>
            <h1 className="mt-2.5 text-2xl font-bold text-slate-900">
              {detail.makeModel}
            </h1>
            <p className="text-sm text-slate-600">
              {detail.customerName} · {detail.customerPhone}
              {detail.customerEmail ? ` · ${detail.customerEmail}` : ""}
            </p>
          </div>
          <span className="text-xs text-slate-500">
            Entrada: {formatDateTimeEs(detail.createdAt)}
          </span>
        </div>

        <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800">
          <strong>Motivo:</strong> {detail.summary}
        </p>

        {/* Botones de los 7 estados (1 toque) */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Cambiar estado en 1 toque
            </h2>
            {savingStatus && (
              <Loader2 className="h-4 w-4 animate-spin text-[#0f4c81]" />
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {WORK_ORDER_STATUSES.map((st) => {
              const meta = WORK_ORDER_STATUS_META[st];
              const active = detail.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  disabled={savingStatus}
                  onClick={() => changeStatus(st)}
                  className={`min-h-[48px] rounded-xl border px-2.5 py-2 text-xs font-semibold leading-tight transition ${
                    active
                      ? "border-[#0f4c81] bg-[#0f4c81] text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-800 hover:border-[#0f4c81] hover:bg-sky-50"
                  }`}
                >
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Nota visible para el cliente */}
        <div className="mt-4 border-t border-slate-100 pt-4">
          <label className="mb-1.5 block text-xs font-bold text-slate-800">
            Nota visible para el cliente (opcional)
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              placeholder="Ej. Pieza pedida, llega mañana por la mañana."
              value={publicNote}
              onChange={(e) => setPublicNote(e.target.value)}
              className="h-11 flex-1 rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
            />
            <button
              type="button"
              disabled={savingNote}
              onClick={saveNote}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              <Save className="h-4 w-4" />
              <span>Guardar nota</span>
            </button>
          </div>
        </div>
      </section>

      {/* Presupuestos por partidas */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#0f4c81]" />
            <h2 className="text-lg font-bold text-slate-900">
              Presupuestos
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowQuoteEditor((v) => !v)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#0f4c81] px-3 text-xs font-semibold text-[#0f4c81] hover:bg-sky-50"
          >
            <Plus className="h-4 w-4" />
            <span>{showQuoteEditor ? "Cerrar formulario" : "Nuevo presupuesto"}</span>
          </button>
        </div>

        {/* Lista de presupuestos guardados */}
        {detail.quotes.length > 0 && (
          <div className="mt-4 space-y-3">
            {detail.quotes.map((q) => {
              const meta = QUOTE_STATUS_META[q.status];
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {q.title}
                      </h3>
                      <span
                        className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-extrabold text-slate-900">
                        {formatCurrencyCents(q.totalCents)}
                      </div>
                      {q.status === "draft" && (
                        <button
                          type="button"
                          onClick={() => handleSendDraft(q.id)}
                          className="mt-1 inline-flex h-8 items-center gap-1 rounded-lg bg-[#0f4c81] px-2.5 text-xs font-semibold text-white hover:bg-[#0b3a63]"
                        >
                          <Send className="h-3 w-3" />
                          <span>Enviar al cliente</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <ul className="mt-3 divide-y divide-slate-200/70 rounded-lg border border-slate-200 bg-white">
                    {q.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                      >
                        <span>
                          <strong>{item.quantity}×</strong> {item.description} (
                          {formatCurrencyCents(item.unitPriceCents)}/u)
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatCurrencyCents(item.lineTotalCents)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {q.respondedAt && (
                    <div
                      className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
                        q.status === "approved"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                          : "border-rose-200 bg-rose-50 text-rose-900"
                      }`}
                    >
                      <strong>
                        {q.status === "approved" ? "Aprobado" : "Rechazado"}
                      </strong>{" "}
                      por <strong>{q.respondedByName ?? "Cliente"}</strong> el{" "}
                      <strong>{formatDateTimeEs(q.respondedAt)}</strong>.
                      {q.responseNote && <span> Nota: {q.responseNote}</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Editor de nuevo presupuesto */}
        {showQuoteEditor && (
          <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Título
                </label>
                <input
                  type="text"
                  value={quoteTitle}
                  onChange={(e) => setQuoteTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#0f4c81]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Observaciones (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej. IVA incluido / plazo estimado"
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#0f4c81]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">Partidas</div>
              {lines.map((line, index) => (
                <div
                  key={index}
                  className="grid grid-cols-12 items-center gap-2"
                >
                  <input
                    type="text"
                    placeholder="Descripción (ej. Cambio pastillas)"
                    value={line.description}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) =>
                          i === index
                            ? { ...l, description: e.target.value }
                            : l
                        )
                      )
                    }
                    className="col-span-12 h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#0f4c81] sm:col-span-6"
                  />
                  <input
                    type="number"
                    min={1}
                    max={999}
                    placeholder="Ud."
                    value={line.quantity}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) =>
                          i === index ? { ...l, quantity: e.target.value } : l
                        )
                      )
                    }
                    className="col-span-4 h-10 rounded-xl border border-slate-300 bg-white px-2.5 text-sm outline-none focus:border-[#0f4c81] sm:col-span-2"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="€ / ud."
                    value={line.unitPriceEuros}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) =>
                          i === index
                            ? { ...l, unitPriceEuros: e.target.value }
                            : l
                        )
                      )
                    }
                    className="col-span-6 h-10 rounded-xl border border-slate-300 bg-white px-2.5 text-sm outline-none focus:border-[#0f4c81] sm:col-span-3"
                  />
                  <button
                    type="button"
                    disabled={lines.length === 1}
                    onClick={() =>
                      setLines((prev) => prev.filter((_, i) => i !== index))
                    }
                    className="col-span-2 inline-flex h-10 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 sm:col-span-1"
                    aria-label="Eliminar partida"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    { description: "", quantity: "1", unitPriceEuros: "" },
                  ])
                }
                className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#0f4c81] hover:bg-sky-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Añadir otra partida</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
              <div className="text-sm font-bold text-slate-900">
                Total orientativo: {formatCurrencyCents(previewTotalCents)}
                <span className="ml-1 block text-[11px] font-normal text-slate-500">
                  El total definitivo se calcula siempre en el servidor.
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={savingQuote}
                  onClick={() => handleSaveQuote(false)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Guardar borrador</span>
                </button>
                <button
                  type="button"
                  disabled={savingQuote}
                  onClick={() => handleSaveQuote(true)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0f4c81] px-4 text-xs font-semibold text-white hover:bg-[#0b3a63] disabled:opacity-60"
                >
                  {savingQuote ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>Guardar y enviar</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Enlaces seguros del cliente */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-[#0f4c81]" />
            <h2 className="text-lg font-bold text-slate-900">
              Enlace seguro del cliente
            </h2>
          </div>
          <button
            type="button"
            disabled={busyLink}
            onClick={() => handleGenerateLink(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0f4c81] px-3.5 text-xs font-semibold text-white hover:bg-[#0b3a63] disabled:opacity-60"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Regenerar enlace (30 días)</span>
          </button>
        </div>

        <p className="mt-1.5 text-xs text-slate-600">
          Por seguridad, Kavanio solo guarda el código cifrado (hash) en la base
          de datos. Si perdiste el enlace anterior, pulsa «Regenerar enlace»:
          el anterior quedará revocado al instante.
        </p>

        {freshTrackingUrl && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
            <p className="text-xs font-bold text-emerald-900">
              Nuevo enlace listo para copiar y enviar al cliente:
            </p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={freshTrackingUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="h-10 flex-1 rounded-lg border border-emerald-200 bg-white px-2.5 text-xs text-slate-800"
              />
              <button
                type="button"
                onClick={() => copyUrl(freshTrackingUrl)}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                {copiedFresh ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedFresh ? "Copiado" : "Copiar"}</span>
              </button>
              <a
                href={freshTrackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-900"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Abrir</span>
              </a>
            </div>
          </div>
        )}

        <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {detail.links.length === 0 ? (
            <p className="p-3 text-xs text-slate-500">
              No hay enlaces creados todavía para este coche.
            </p>
          ) : (
            detail.links.map((link) => {
              const isRevoked = Boolean(link.revokedAt);
              const isExpired = link.expiresAt <= Date.now();
              return (
                <div
                  key={link.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          isRevoked
                            ? "bg-rose-100 text-rose-800"
                            : isExpired
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-emerald-900"
                        }`}
                      >
                        {isRevoked
                          ? "Revocado"
                          : isExpired
                          ? "Caducado"
                          : "Activo"}
                      </span>
                      <span className="text-slate-600">
                        Creado: {formatDateTimeEs(link.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-slate-500">
                      Caduca: {formatDateEs(link.expiresAt)}
                      {link.lastAccessedAt
                        ? ` · Último acceso: ${formatDateTimeEs(
                            link.lastAccessedAt
                          )}`
                        : " · Sin accesos aún"}
                    </p>
                  </div>

                  {!isRevoked && !isExpired && (
                    <button
                      type="button"
                      disabled={busyLink}
                      onClick={() => handleRevokeLink(link.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>Revocar</span>
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Historial */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-slate-500" />
          <h2 className="text-base font-bold text-slate-900">
            Historial de eventos
          </h2>
        </div>
        <ul className="mt-3 divide-y divide-slate-100">
          {detail.events.map((ev) => (
            <li key={ev.id} className="py-2.5 text-sm">
              <p className="font-medium text-slate-800">{ev.note}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {formatDateTimeEs(ev.createdAt)} ·{" "}
                {ev.actorType === "customer" ? "Cliente" : "Taller"}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
