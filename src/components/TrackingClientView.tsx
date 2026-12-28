"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  XCircle,
  Loader2,
  Phone,
  Clock,
  FileText,
  ShieldCheck,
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

interface TrackingData {
  linkExpiresAt: number;
  order: {
    id: string;
    status: WorkOrderStatus;
    summary: string;
    publicNote: string | null;
    createdAt: number;
    updatedAt: number;
    licensePlate: string;
    makeModel: string;
    workshopName: string;
    workshopPhone: string | null;
    workshopSlug: string;
    workshopIsDemo: boolean;
  };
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
}

export function TrackingClientView({
  token,
  initialData,
}: {
  token: string;
  initialData: TrackingData;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [activeQuoteId, setActiveQuoteId] = useState<string | null>(null);
  const [respondedByName, setRespondedByName] = useState("");
  const [responseNote, setResponseNote] = useState("");
  const [submitting, setSubmitting] = useState<"approved" | "rejected" | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const currentStep = WORK_ORDER_STATUS_META[data.order.status].step;

  async function refresh() {
    const res = await fetch(`/api/public/tracking/${token}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const next = await res.json();
      setData(next);
    } else {
      router.refresh();
    }
  }

  async function handleQuoteDecision(
    quoteId: string,
    decision: "approved" | "rejected"
  ) {
    setError(null);
    setFeedback(null);

    if (respondedByName.trim().length < 2) {
      setError("Escribe tu nombre completo para dejar constancia de la respuesta.");
      setActiveQuoteId(quoteId);
      return;
    }

    setSubmitting(decision);
    try {
      const res = await fetch(
        `/api/public/tracking/${token}/quotes/${quoteId}/respond`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            respondedByName: respondedByName.trim(),
            responseNote: responseNote.trim(),
          }),
        }
      );
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "No se pudo registrar tu respuesta.");
        return;
      }

      setFeedback(
        decision === "approved"
          ? `Presupuesto aprobado correctamente por ${body.respondedByName} el ${formatDateTimeEs(body.respondedAt)}.`
          : `Presupuesto rechazado correctamente por ${body.respondedByName} el ${formatDateTimeEs(body.respondedAt)}.`
      );
      setActiveQuoteId(null);
      setResponseNote("");
      await refresh();
    } catch {
      setError("Error de conexión. Inténtalo de nuevo.");
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <div className="space-y-4">
      {data.order.workshopIsDemo && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-xs font-semibold text-amber-900">
          DEMO — Este seguimiento pertenece a un taller de ejemplo.
        </div>
      )}

      {/* Tarjeta principal del coche */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {data.order.workshopName}
            </p>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              {data.order.makeModel}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <LicensePlate plate={data.order.licensePlate} />
              <StatusPill status={data.order.status} />
            </div>
          </div>

          {data.order.workshopPhone && (
            <a
              href={`tel:${data.order.workshopPhone}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              <Phone className="h-4 w-4 text-[#0f4c81]" />
              <span>Llamar al taller</span>
            </a>
          )}
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
          <div className="font-semibold text-slate-900">Motivo de entrada</div>
          <p className="mt-0.5">{data.order.summary}</p>
          {data.order.publicNote && (
            <>
              <div className="mt-2.5 font-semibold text-slate-900">
                Nota del taller
              </div>
              <p className="mt-0.5">{data.order.publicNote}</p>
            </>
          )}
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Última actualización: {formatDateTimeEs(data.order.updatedAt)} · Enlace
          válido hasta: {formatDateEs(data.linkExpiresAt)}
        </p>
      </section>

      {feedback && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900"
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      {/* Presupuestos visibles para el cliente */}
      {data.quotes.map((quote) => {
        const meta = QUOTE_STATUS_META[quote.status];
        const canRespond = quote.status === "sent";
        const isExpanded = canRespond && (activeQuoteId === null || activeQuoteId === quote.id);

        return (
          <section
            key={quote.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#0f4c81]" />
                <h2 className="text-base font-bold text-slate-900">
                  {quote.title}
                </h2>
              </div>
              <span
                className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
            </div>

            {quote.notes && (
              <p className="mt-2 text-sm text-slate-600">{quote.notes}</p>
            )}

            <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {quote.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">
                      {item.description}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.quantity} × {formatCurrencyCents(item.unitPriceCents)}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-slate-900">
                    {formatCurrencyCents(item.lineTotalCents)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between bg-slate-50 px-3.5 py-3 text-base font-bold text-slate-900">
                <span>Total presupuesto</span>
                <span>{formatCurrencyCents(quote.totalCents)}</span>
              </div>
            </div>

            {quote.respondedAt && (
              <div
                className={`mt-4 rounded-xl border p-3.5 text-sm ${
                  quote.status === "approved"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
                }`}
              >
                <div className="font-semibold">
                  {quote.status === "approved"
                    ? "Presupuesto aprobado"
                    : "Presupuesto rechazado"}
                </div>
                <p className="mt-0.5 text-xs">
                  Respondido por{" "}
                  <strong>{quote.respondedByName ?? "Cliente"}</strong> el{" "}
                  <strong>{formatDateTimeEs(quote.respondedAt)}</strong>.
                </p>
                {quote.responseNote && (
                  <p className="mt-1 text-xs">Nota: {quote.responseNote}</p>
                )}
              </div>
            )}

            {isExpanded && (
              <div className="mt-4 space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <p className="text-sm font-semibold text-slate-900">
                  Confirma tu decisión para continuar
                </p>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tu nombre y apellidos *
                  </label>
                  <input
                    type="text"
                    placeholder="Nombre de quien aprueba o rechaza"
                    value={respondedByName}
                    onChange={(e) => {
                      setActiveQuoteId(quote.id);
                      setRespondedByName(e.target.value);
                    }}
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Observación o motivo{" "}
                    <span className="font-normal text-slate-500">
                      (opcional)
                    </span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Ej. Adelante, o prefiero posponer el cambio de neumáticos..."
                    value={responseNote}
                    onChange={(e) => {
                      setActiveQuoteId(quote.id);
                      setResponseNote(e.target.value);
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
                  />
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={submitting !== null}
                    onClick={() => handleQuoteDecision(quote.id, "approved")}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {submitting === "approved" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    <span>Aprobar presupuesto</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitting !== null}
                    onClick={() => handleQuoteDecision(quote.id, "rejected")}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-rose-300 bg-white px-4 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
                  >
                    {submitting === "rejected" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                    <span>Rechazar presupuesto</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-600">
                  Tu respuesta quedará registrada junto con la fecha y hora
                  exactas.
                </p>
              </div>
            )}
          </section>
        );
      })}

      {/* Paso a paso de los 7 estados */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">
          Estado paso a paso
        </h2>
        <ol className="mt-4 space-y-3">
          {WORK_ORDER_STATUSES.map((st) => {
            const meta = WORK_ORDER_STATUS_META[st];
            const isCompleted = meta.step < currentStep;
            const isCurrent = meta.step === currentStep;
            return (
              <li key={st} className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                    isCurrent
                      ? "border-[#0f4c81] bg-[#0f4c81] text-white"
                      : isCompleted
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-400"
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    meta.step
                  )}
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-sm font-semibold ${
                      isCurrent
                        ? "text-[#0f4c81]"
                        : isCompleted
                        ? "text-slate-900"
                        : "text-slate-400"
                    }`}
                  >
                    {meta.label}
                  </div>
                  {(isCurrent || isCompleted) && (
                    <p className="text-xs text-slate-600">{meta.description}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Historial cronológico */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-slate-500" />
          <h2 className="text-base font-bold text-slate-900">
            Historial de actualizaciones
          </h2>
        </div>
        {data.events.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            Aún no hay movimientos registrados.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {data.events.map((ev) => (
              <li key={ev.id} className="py-2.5 text-sm">
                <p className="font-medium text-slate-800">{ev.note}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatDateTimeEs(ev.createdAt)} ·{" "}
                  {ev.actorType === "customer" ? "Cliente" : "Taller"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>
          Enlace privado de un solo coche. No lo compartas con terceros.
        </span>
      </div>
    </div>
  );
}
