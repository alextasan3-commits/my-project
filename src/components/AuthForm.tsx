"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ArrowRight } from "lucide-react";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [workshopName, setWorkshopName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegister = mode === "register";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? { workshopName, ownerName, phone, email, password }
        : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "No se pudo completar la operación.");
        return;
      }

      router.push("/panel");
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isRegister && (
        <>
          <div>
            <label
              htmlFor="workshopName"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              Nombre del taller
            </label>
            <input
              id="workshopName"
              type="text"
              required
              autoComplete="organization"
              placeholder="Ej. Talleres García"
              value={workshopName}
              onChange={(e) => setWorkshopName(e.target.value)}
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none transition focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
            />
          </div>

          <div>
            <label
              htmlFor="ownerName"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              Tu nombre
            </label>
            <input
              id="ownerName"
              type="text"
              required
              autoComplete="name"
              placeholder="Nombre y apellidos"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none transition focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
            />
          </div>

          <div>
            <label
              htmlFor="phone"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              Teléfono del taller{" "}
              <span className="font-normal text-slate-500">(opcional)</span>
            </label>
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              placeholder="Ej. 600 123 456"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none transition focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
            />
          </div>
        </>
      )}

      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-sm font-semibold text-slate-800"
        >
          Correo electrónico
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          placeholder="taller@ejemplo.es"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none transition focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-sm font-semibold text-slate-800"
        >
          Contraseña
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={isRegister ? 8 : 1}
          autoComplete={isRegister ? "new-password" : "current-password"}
          placeholder={isRegister ? "Mínimo 8 caracteres" : "Tu contraseña"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none transition focus:border-[#0f4c81] focus:ring-2 focus:ring-[#0f4c81]/15"
        />
      </div>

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
            <span>{isRegister ? "Crear cuenta del taller" : "Entrar al panel"}</span>
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>

      <p className="pt-2 text-center text-sm text-slate-600">
        {isRegister ? (
          <>
            ¿Ya tienes cuenta?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#0f4c81] hover:underline"
            >
              Inicia sesión
            </Link>
          </>
        ) : (
          <>
            ¿Aún no usas Kavanio?{" "}
            <Link
              href="/registro"
              className="font-semibold text-[#0f4c81] hover:underline"
            >
              Registra tu taller
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
