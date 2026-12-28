"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  CalendarDays,
  Check,
  X,
  Clock,
  Ban,
  Wrench,
  Loader2,
  Phone,
  Copy,
} from "lucide-react";
import {
  APPOINTMENT_STATUS_META,
  type AppointmentStatus,
} from "@/lib/constants";
import { LicensePlate } from "./StatusPill";

export interface AppointmentItem {
  id: string;
  scheduledFor: string;
  reason: string;
  source: "manual" | "public_request";
  status: AppointmentStatus;
  rejectionReason: string | null;
  createdAt: number;
  updatedAt: number;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  vehicleId: string;
  licensePlate: string;
  makeModel: string;
}

function defaultSlot(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setHours(9, 30, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AppointmentsBoard({
  initialItems,
  workshopSlug,
}: {
  initialItems: AppointmentItem[];
  workshopSlug: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<AppointmentItem[]>(initialItems);
  const [tab, setTab] = useState<"pending" | "upcoming" | "history">("pending");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedBooking, setCopiedBooking] = useState(false);

  // Modales ligeros de acción
  const [showNew, setShowNew] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<AppointmentItem | null>(
    null
  );
  const [rejectReason, setRejectReason] = useState("");
  const [rescheduleTarget, setRescheduleTarget] =
    useState<AppointmentItem | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");

  // Formulario cita manual
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [makeModel, setMakeModel] = useState("");
  const [scheduledFor, setScheduledFor] = useState(defaultSlot);
  const [reason, setReason] = useState("");
  const [creating, setCreating] = useState(false);

  async function reload() {
    const res = await fetch("/api/appointments", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
  }

  async function runAction(
    id: string,
    payload: Record<string, unknown>,
    successMsg?: string
  ) {
    setError(null);
    setFeedback(null);
    setBusyId(id);

    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudo actualizar la cita.");
        return;
      }

      if (payload.action === "convert_to_work_order" && data.workOrderId) {
        router.push(`/panel/coches/${data.workOrderId}`);
        return;
      }

      if (successMsg) setFeedback(successMsg);
      setRejectTarget(null);
      setRejectReason("");
      setRescheduleTarget(null);
      await reload();
    } catch {
      setError("Error de conexión al actualizar la cita.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateManual(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          licensePlate,
          makeModel,
          scheduledFor,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudo crear la cita.");
        return;
      }
      setShowNew(false);
      setCustomerName("");
      setCustomerPhone("");
      setLicensePlate("");
      setMakeModel("");
      setReason("");
      setTab("upcoming");
      setFeedback("Cita manual añadida al calendario.");
      await reload();
    } catch {
      setError("Error de conexión al crear la cita.");
    } finally {
      setCreating(false);
    }
  }

  async function copyBookingLink() {
    const url = `${window.location.origin}/t/${workshopSlug}/cita`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedBooking(true);
      setTimeout(() => setCopiedBooking(false), 2000);
    } catch {
      setFeedback(`Enlace público de cita: ${url}`);
    }
  }

  const pendingItems = items.filter((i) => i.status === "pending");
  const upcomingItems = items.filter((i) => i.status === "accepted");
  const historyItems = items.filter(
    (i) =>
      i.status === "rejected" ||
      i.status === "cancelled" ||
      i.status === "completed"
  );

  const displayed =
    tab === "pending"
      ? pendingItems
      : tab === "upcoming"
      ? upcomingItems
      : historyItems;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Calendario y citas
          </h1>
          <p className="text-sm text-slate-600">
            Gestiona solicitudes entrantes y citas manuales de tu taller.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copyBookingLink}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            {copiedBooking ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            <span>{copiedBooking ? "Enlace copiado" : "Enlace de cita"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowNew(true);
            }}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0f4c81] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#0b3a63]"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva cita</span>
          </button>
        </div>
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

      {/* Pestañas */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setTab("pending")}
          className={`min-h-[42px] rounded-xl text-xs font-bold transition sm:text-sm ${
            tab === "pending"
              ? "bg-[#0f4c81] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Pendientes ({pendingItems.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("upcoming")}
          className={`min-h-[42px] rounded-xl text-xs font-bold transition sm:text-sm ${
            tab === "upcoming"
              ? "bg-[#0f4c81] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Próximas ({upcomingItems.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("history")}
          className={`min-h-[42px] rounded-xl text-xs font-bold transition sm:text-sm ${
            tab === "history"
              ? "bg-[#0f4c81] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Historial ({historyItems.length})
        </button>
      </div>

      {/* Lista de citas */}
      {displayed.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <CalendarDays className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-slate-900">
            Sin citas en esta vista
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Comparte tu{" "}
            <Link
              href={`/t/${workshopSlug}/cita`}
              target="_blank"
              className="font-semibold text-[#0f4c81] underline"
            >
              enlace público de solicitud de cita
            </Link>{" "}
            o crea una cita manual.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayed.map((appt) => {
            const meta = APPOINTMENT_STATUS_META[appt.status];
            const isBusy = busyId === appt.id;
            const [datePart, timePart] = appt.scheduledFor.split("T");

            return (
              <article
                key={appt.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                        <Clock className="h-3.5 w-3.5" />
                        {datePart} · {timePart}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {appt.source === "public_request"
                          ? "Solicitud web"
                          : "Cita manual"}
                      </span>
                    </div>

                    <h2 className="mt-2.5 text-base font-bold text-slate-900">
                      {appt.makeModel} · {appt.customerName}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <LicensePlate plate={appt.licensePlate} />
                      <a
                        href={`tel:${appt.customerPhone}`}
                        className="inline-flex items-center gap-1 font-medium text-[#0f4c81] hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        {appt.customerPhone}
                      </a>
                    </div>
                  </div>
                </div>

                <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-800">
                  {appt.reason}
                </p>

                {appt.rejectionReason && (
                  <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                    Motivo del rechazo: {appt.rejectionReason}
                  </p>
                )}

                {/* Botones de acción */}
                {(appt.status === "pending" || appt.status === "accepted") && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    {appt.status === "pending" && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              appt.id,
                              { action: "accept" },
                              "Cita aceptada."
                            )
                          }
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <Check className="h-4 w-4" />
                          <span>Aceptar</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRejectTarget(appt);
                            setRejectReason("");
                          }}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <X className="h-4 w-4" />
                          <span>Rechazar</span>
                        </button>
                      </>
                    )}

                    {appt.status === "accepted" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(appt.id, {
                            action: "convert_to_work_order",
                          })
                        }
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0f4c81] px-3.5 text-xs font-semibold text-white hover:bg-[#0b3a63] disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Wrench className="h-4 w-4" />
                        )}
                        <span>Pasar a taller</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setRescheduleTarget(appt);
                        setRescheduleDate(appt.scheduledFor);
                      }}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Clock className="h-4 w-4" />
                      <span>Cambiar día/hora</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(
                          appt.id,
                          { action: "cancel" },
                          "Cita cancelada."
                        )
                      }
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Ban className="h-4 w-4" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: nueva cita manual */}
      {showNew && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Nueva cita manual
              </h2>
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateManual} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Cliente *
                  </label>
                  <input
                    type="text"
                    required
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
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Matrícula *
                  </label>
                  <input
                    type="text"
                    required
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
                    value={makeModel}
                    onChange={(e) => setMakeModel(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Día y hora *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Motivo de la cita *
                </label>
                <textarea
                  rows={2}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0f4c81]"
                />
              </div>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0f4c81] px-4 text-sm font-semibold text-white hover:bg-[#0b3a63] disabled:opacity-60"
              >
                {creating ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <span>Guardar cita</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: rechazar con motivo */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">
              Rechazar solicitud de cita
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {rejectTarget.customerName} · {rejectTarget.licensePlate}
            </p>
            <textarea
              rows={3}
              required
              placeholder="Ej. Agenda completa esa mañana. Podemos atenderte el jueves."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="mt-3 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0f4c81]"
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="h-11 flex-1 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
              >
                Volver
              </button>
              <button
                type="button"
                disabled={rejectReason.trim().length < 3 || busyId !== null}
                onClick={() =>
                  runAction(
                    rejectTarget.id,
                    { action: "reject", reason: rejectReason.trim() },
                    "Solicitud rechazada con motivo."
                  )
                }
                className="h-11 flex-1 rounded-xl bg-rose-600 text-sm font-semibold text-white disabled:opacity-50"
              >
                Confirmar rechazo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: reprogramar */}
      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">
              Cambiar día y hora
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {rescheduleTarget.customerName} · {rescheduleTarget.licensePlate}
            </p>
            <input
              type="datetime-local"
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              className="mt-3 h-12 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="h-11 flex-1 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
              >
                Volver
              </button>
              <button
                type="button"
                disabled={!rescheduleDate || busyId !== null}
                onClick={() =>
                  runAction(
                    rescheduleTarget.id,
                    { action: "reschedule", scheduledFor: rescheduleDate },
                    "Día y hora actualizados."
                  )
                }
                className="h-11 flex-1 rounded-xl bg-[#0f4c81] text-sm font-semibold text-white disabled:opacity-50"
              >
                Guardar cambio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
