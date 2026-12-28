"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Car,
  CalendarDays,
  FileText,
  Users,
  Settings,
  LogOut,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";

/**
 * Navegación EXCLUSIVA del modo taller.
 * Aquí NO aparecen nunca secciones de cliente (Inicio, Buscar talleres, Mi coche).
 * Al pulsar «Salir», se cierra la sesión y vuelve la navegación normal de cliente.
 */
const WORKSHOP_NAV_ITEMS = [
  { href: "/panel", label: "Coches", icon: Car, exact: true },
  { href: "/panel/citas", label: "Citas", icon: CalendarDays, exact: false },
  {
    href: "/panel/presupuestos",
    label: "Presupuestos",
    icon: FileText,
    exact: false,
  },
  { href: "/panel/clientes", label: "Clientes", icon: Users, exact: false },
  { href: "/panel/ajustes", label: "Ajustes", icon: Settings, exact: false },
];

export function PanelShell({
  workshopName,
  workshopIsDemo,
  userName,
  children,
}: {
  workshopName: string;
  workshopIsDemo: boolean;
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f6f8fa] pb-20 md:pb-8">
      {/* Cabecera exclusiva de modo taller */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/panel" className="shrink-0">
              <BrandLogo compact />
            </Link>
            <div className="hidden h-6 w-px bg-slate-200 sm:block" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-slate-900">
                  {workshopName}
                </span>
                <span className="hidden shrink-0 rounded-md border border-[#0f4c81]/20 bg-[#0f4c81]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0f4c81] sm:inline-flex">
                  Modo taller
                </span>
                {workshopIsDemo && (
                  <span className="shrink-0 rounded-md border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                    DEMO
                  </span>
                )}
              </div>
              <p className="hidden truncate text-xs text-slate-500 sm:block">
                {userName}
              </p>
            </div>
          </div>

          {/* Navegación escritorio (solo taller) */}
          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Navegación del taller"
          >
            {WORKSHOP_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href ||
                  pathname.startsWith("/panel/coches/")
                : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-[#0f4c81] text-white"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" />
              <span>Salir</span>
            </button>
          </nav>

          {/* Botón salir rápido móvil (vuelve a modo cliente) */}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 md:hidden"
            aria-label="Salir del modo taller"
            title="Salir del modo taller"
          >
            <LogOut className="h-4 w-4" />
            <span>Salir</span>
          </button>
        </div>
      </header>

      {workshopIsDemo && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          Entorno <strong>DEMO</strong>: estos datos son únicamente de ejemplo y
          están separados de cualquier taller real.
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-5 md:py-7">{children}</main>

      {/* Barra inferior móvil EXCLUSIVA del taller (5 apartados) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white md:hidden"
        aria-label="Navegación móvil del taller"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {WORKSHOP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href || pathname.startsWith("/panel/coches/")
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[62px] flex-col items-center justify-center gap-1 px-0.5 text-[10px] font-semibold transition ${
                  active ? "text-[#0f4c81]" : "text-slate-500"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${active ? "stroke-[2.5]" : "stroke-[2]"}`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
