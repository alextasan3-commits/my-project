"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, CarFront, Wrench } from "lucide-react";

/**
 * Barra inferior móvil EXCLUSIVA del modo cliente (cuando NO se ha iniciado
 * sesión como taller). Al entrar en modo taller, desaparece por completo y se
 * sustituye por la barra propia del taller (Coches, Citas, Presupuestos,
 * Clientes y Ajustes).
 */
export function ClientBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white md:hidden"
      aria-label="Navegación móvil de cliente"
    >
      <div className="mx-auto grid max-w-lg grid-cols-3">
        <Link
          href="/"
          className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
            pathname === "/" ? "text-[#0f4c81]" : "text-slate-500"
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Inicio</span>
        </Link>
        <Link
          href="/#mi-coche"
          className="flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-semibold text-slate-500 transition"
        >
          <CarFront className="h-5 w-5" />
          <span>Mi coche</span>
        </Link>
        <Link
          href="/login"
          className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
            pathname === "/login" || pathname === "/registro"
              ? "text-[#0f4c81]"
              : "text-slate-500"
          }`}
        >
          <Wrench className="h-5 w-5" />
          <span>Soy un taller</span>
        </Link>
      </div>
    </nav>
  );
}
