import Link from "next/link";
import {
  CalendarCheck,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  ArrowRight,
  Clock,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { getCurrentSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getCurrentSession();

  return (
    <div className="min-h-screen bg-[#f6f8fa]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <BrandLogo subtitle />
          <div className="flex items-center gap-2">
            {session ? (
              <Link
                href="/panel"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0f4c81] px-4 text-sm font-semibold text-white transition hover:bg-[#0b3a63]"
              >
                <span>Ir a mi taller</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center rounded-xl px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Entrar
                </Link>
                <Link
                  href="/registro"
                  className="inline-flex h-10 items-center rounded-xl bg-[#0f4c81] px-4 text-sm font-semibold text-white transition hover:bg-[#0b3a63]"
                >
                  Soy un taller
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12 md:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
            <Smartphone className="h-3.5 w-3.5 text-[#0f4c81]" />
            Aplicación web instalable · Móvil primero
          </span>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Kavanio. Tu coche.
            <br />
            <span className="text-[#0f4c81]">Bajo control.</span>
          </h1>

          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            La herramienta sencilla para talleres de coches: recibe citas,
            actualiza el estado de cada vehículo en dos toques y envía
            presupuestos que el cliente aprueba desde un enlace seguro, sin
            llamar ni crear cuentas complicadas.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={session ? "/panel" : "/registro"}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0f4c81] px-6 text-base font-semibold text-white shadow-sm transition hover:bg-[#0b3a63] sm:w-auto"
            >
              <span>{session ? "Abrir panel del taller" : "Registrar mi taller"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!session && (
              <Link
                href="/login"
                className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-6 text-base font-semibold text-slate-800 transition hover:bg-slate-50 sm:w-auto"
              >
                Ya tengo cuenta
              </Link>
            )}
          </div>
        </div>

        <section className="mt-14 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-[#0f4c81]">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Citas claras sin líos
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Acepta, rechaza con motivo, cambia día y hora o cancela citas.
              Convierte una cita en orden de trabajo con un solo toque.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Clock className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Estado en 1 o 2 toques
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Siete estados claros desde recibido hasta listo para recoger. Tu
              cliente sigue cada paso desde su móvil.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Presupuestos con constancia
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Crea partidas sencillas y comparte el enlace seguro. El cliente
              aprueba o rechaza con fecha y hora registradas.
            </p>
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0f4c81]" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                ¿Eres cliente de un taller?
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Abre directamente el enlace de seguimiento o solicitud de cita
                que te haya enviado tu taller. No necesitas crear ninguna
                cuenta.
              </p>
            </div>
          </div>
        </section>

        <footer className="mt-14 border-t border-slate-200 pt-6 text-center text-xs text-slate-500">
          Kavanio · MVP Fase 1 · Datos aislados por taller y enlaces de cliente
          revocables con caducidad.
        </footer>
      </main>
    </div>
  );
}
