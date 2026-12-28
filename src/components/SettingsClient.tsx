"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Copy,
  Check,
  ExternalLink,
  LogOut,
  Loader2,
  ShieldCheck,
} from "lucide-react";

export function SettingsClient({
  initialWorkshop,
}: {
  initialWorkshop: {
    id: string;
    name: string;
    slug: string;
    phone: string | null;
    address: string | null;
    openingHours: string | null;
    isDemo: number;
  };
}) {
  const router = useRouter();
  const [name, setName] = useState(initialWorkshop.name);
  const [phone, setPhone] = useState(initialWorkshop.phone ?? "");
  const [address, setAddress] = useState(initialWorkshop.address ?? "");
  const [openingHours, setOpeningHours] = useState(
    initialWorkshop.openingHours ?? ""
  );
  const [bookingUrl, setBookingUrl] = useState(
    `/t/${initialWorkshop.slug}/cita`
  );
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBookingUrl(`${window.location.origin}/t/${initialWorkshop.slug}/cita`);
  }, [initialWorkshop.slug]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/workshop/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, address, openingHours }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudieron guardar los ajustes.");
        return;
      }
      setFeedback("Datos del taller actualizados.");
      router.refresh();
    } catch {
      setError("Error de conexión.");
    } finally {
      setSaving(false);
    }
  }

  async function copyBooking() {
    try {
      await navigator.clipboard.writeText(bookingUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Ajustes del taller
        </h1>
        <p className="text-sm text-slate-600">
          Comparte tu enlace de cita y mantén los datos básicos de tu taller al
          día.
        </p>
      </div>

      {/* Enlace público de cita */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">
          Enlace público para pedir cita
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Envíalo a tus clientes por WhatsApp o ponlo en tu ficha de Google.
          Las solicitudes llegan directamente a la pestaña «Pendientes» de tus
          Citas.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            readOnly
            value={bookingUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="h-11 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-800"
          />
          <button
            type="button"
            onClick={copyBooking}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0f4c81] px-4 text-sm font-semibold text-white hover:bg-[#0b3a63]"
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            <span>{copied ? "Copiado" : "Copiar enlace"}</span>
          </button>
          <a
            href={`/t/${initialWorkshop.slug}/cita`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <ExternalLink className="h-4 w-4" />
            <span>Abrir</span>
          </a>
        </div>
      </section>

      {/* Datos básicos del taller */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Datos del taller</h2>

        {feedback && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-900">
            {feedback}
          </div>
        )}
        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-4 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nombre del taller *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Teléfono
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Horario habitual
              </label>
              <input
                type="text"
                placeholder="Ej. L-V 8:30–14:00 / 16:00–19:30"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Dirección
            </label>
            <input
              type="text"
              placeholder="Calle, número y ciudad"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0f4c81]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0f4c81] px-5 text-sm font-semibold text-white hover:bg-[#0b3a63] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Guardar cambios</span>
          </button>
        </form>
      </section>

      {/* Nota de seguridad / RGPD */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0f4c81]" />
          <div className="text-xs leading-relaxed text-slate-600">
            <strong className="text-slate-900">Privacidad y fase piloto:</strong>{" "}
            Esta Fase 1 incluye aislamiento entre talleres, enlaces con caducidad
            de 30 días revocables y borrado/anonimización de clientes. Antes de
            operar con clientes reales se recomienda migrar la base de datos a
            PostgreSQL gestionado y realizar una revisión legal profesional de
            textos y obligaciones RGPD.
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={handleLogout}
        className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
      >
        <LogOut className="h-4 w-4" />
        <span>Cerrar sesión</span>
      </button>
    </div>
  );
}
