"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, CalendarCheck } from "lucide-react";

function getDefaultDateTime(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setHours(10, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PublicBookingForm({
  slug,
  workshopName,
}: {
  slug: string;
  workshopName: string;
}) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [makeModel, setMakeModel] = useState("");
  const [scheduledFor, setScheduledFor] = useState(getDefaultDateTime);
  const [reason, setReason] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot anti-spam
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`/api/public/workshops/${slug}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          licensePlate,
          makeModel,
          scheduledFor,
          reason,
          privacyAccepted,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudo enviar la solicitud.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Error de conexión. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h2 className="mt-3 text-xl font-bold text-slate-900">
          Solicitud enviada
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          Hemos registrado tu solicitud de cita en{" "}
          <strong>{workshopName}</strong>. El taller la revisará y confirmará
          el día y hora contigo por teléfono.
        </p>
        <p className="mt-3 text-xs text-slate-600">
          Matrícula: <strong>{licensePlate.toUpperCase()}</strong> · Fecha
          preferida:{" "}
          <strong>{scheduledFor.replace("T", " a las ")}</strong>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Honeypot invisible para bots */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-800">
            Tu nombre *
          </label>
          <input
            type="text"
            required
            placeholder="Ej. Laura Martín"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-800">
            Teléfono de contacto *
          </label>
          <input
            type="tel"
            required
            placeholder="Ej. 612 345 678"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-800">
          Correo electrónico{" "}
          <span className="font-normal text-slate-500">(opcional)</span>
        </label>
        <input
          type="email"
          placeholder="tu@correo.es"
          value={customerEmail}
          onChange={(e) => setCustomerEmail(e.target.value)}
          className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-800">
            Matrícula *
          </label>
          <input
            type="text"
            required
            placeholder="Ej. 1234ABC"
            value={licensePlate}
            onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base uppercase tracking-wider outline-none focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-800">
            Marca y modelo *
          </label>
          <input
            type="text"
            required
            placeholder="Ej. Seat León"
            value={makeModel}
            onChange={(e) => setMakeModel(e.target.value)}
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-800">
          Día y hora preferidos *
        </label>
        <input
          type="datetime-local"
          required
          value={scheduledFor}
          onChange={(e) => setScheduledFor(e.target.value)}
          className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-800">
          ¿Qué necesita tu coche? *
        </label>
        <textarea
          required
          rows={3}
          placeholder="Ej. Revisión anual, ruido al frenar, cambio de aceite..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base outline-none focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
        <input
          type="checkbox"
          required
          checked={privacyAccepted}
          onChange={(e) => setPrivacyAccepted(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0f4c81]"
        />
        <span>
          Autorizo a <strong>{workshopName}</strong> a usar estos datos
          únicamente para gestionar esta cita y el seguimiento de mi vehículo.
          Podré solicitar su eliminación al taller en cualquier momento.
        </span>
      </label>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0f4c81] px-4 text-base font-semibold text-white transition hover:bg-[#0b3a63] disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <>
            <CalendarCheck className="h-5 w-5" />
            <span>Solicitar cita</span>
          </>
        )}
      </button>
    </form>
  );
}
