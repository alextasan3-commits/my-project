"use client";

import { useState } from "react";
import Link from "next/link";
import { FileText, ChevronRight } from "lucide-react";
import {
  QUOTE_STATUS_META,
  formatCurrencyCents,
  formatDateTimeEs,
  type QuoteStatus,
} from "@/lib/constants";
import { LicensePlate } from "./StatusPill";

export interface WorkshopQuoteItem {
  id: string;
  workOrderId: string;
  title: string;
  notes: string | null;
  status: QuoteStatus;
  totalCents: number;
  sentAt: number | null;
  respondedAt: number | null;
  respondedByName: string | null;
  responseNote: string | null;
  createdAt: number;
  updatedAt: number;
  licensePlate: string;
  makeModel: string;
  customerName: string;
  customerPhone: string;
  items: Array<{
    id: string;
    description: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }>;
}

const FILTER_TABS: Array<{ key: "all" | QuoteStatus; label: string }> = [
  { key: "all", label: "Todos" },
  { key: "draft", label: "Borradores" },
  { key: "sent", label: "Enviados" },
  { key: "approved", label: "Aprobados" },
  { key: "rejected", label: "Rechazados" },
];

export function QuotesBoardClient({
  initialItems,
}: {
  initialItems: WorkshopQuoteItem[];
}) {
  const [filter, setFilter] = useState<"all" | QuoteStatus>("all");

  const counts = new Map<string, number>();
  for (const item of initialItems) {
    counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
  }

  const visible =
    filter === "all"
      ? initialItems
      : initialItems.filter((item) => item.status === filter);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Presupuestos
        </h1>
        <p className="text-sm text-slate-600">
          Revisa todos los presupuestos de tu taller y si cada cliente ya los
          aprobó o rechazó.
        </p>
      </div>

      {/* Filtros por estado */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTER_TABS.map((tab) => {
          const count =
            tab.key === "all"
              ? initialItems.length
              : counts.get(tab.key) ?? 0;
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "border-[#0f4c81] bg-[#0f4c81] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <FileText className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-slate-900">
            {initialItems.length === 0
              ? "Todavía no has creado presupuestos"
              : "No hay presupuestos en este estado"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {initialItems.length === 0
              ? "Abre cualquier coche desde «Coches» para crear y enviar su presupuesto por partidas."
              : "Prueba con otro filtro superior."}
          </p>
          {initialItems.length === 0 && (
            <Link
              href="/panel"
              className="mt-4 inline-flex h-11 items-center rounded-xl bg-[#0f4c81] px-4 text-sm font-semibold text-white hover:bg-[#0b3a63]"
            >
              Ir a Coches
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((quote) => {
            const meta = QUOTE_STATUS_META[quote.status];
            return (
              <article
                key={quote.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <LicensePlate plate={quote.licensePlate} />
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <h2 className="mt-2 text-base font-bold text-slate-900">
                      {quote.title}
                    </h2>
                    <p className="text-xs text-slate-600">
                      {quote.makeModel} · {quote.customerName} (
                      {quote.customerPhone})
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-lg font-extrabold text-slate-900">
                      {formatCurrencyCents(quote.totalCents)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {quote.items.length} partida(s)
                    </div>
                  </div>
                </div>

                {quote.respondedAt && (
                  <div
                    className={`mt-3 rounded-xl border px-3 py-2 text-xs ${
                      quote.status === "approved"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-rose-200 bg-rose-50 text-rose-900"
                    }`}
                  >
                    <strong>
                      {quote.status === "approved" ? "Aprobado" : "Rechazado"}
                    </strong>{" "}
                    por{" "}
                    <strong>{quote.respondedByName ?? "Cliente"}</strong> el{" "}
                    <strong>{formatDateTimeEs(quote.respondedAt)}</strong>.
                    {quote.responseNote && (
                      <span> Nota: {quote.responseNote}</span>
                    )}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500">
                    Actualizado: {formatDateTimeEs(quote.updatedAt)}
                  </span>
                  <Link
                    href={`/panel/coches/${quote.workOrderId}`}
                    className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                  >
                    <span>Ver en ficha</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
