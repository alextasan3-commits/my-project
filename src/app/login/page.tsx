import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { AuthForm } from "@/components/AuthForm";
import { ClientBottomNav } from "@/components/ClientBottomNav";
import { getCurrentSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getCurrentSession();
  if (session) {
    redirect("/panel");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f8fa] px-4 py-10 pb-24 md:pb-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link href="/">
            <BrandLogo subtitle />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Inicia sesión en tu taller
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Accede a tus citas, coches, presupuestos y clientes.
          </p>
          <div className="mt-5">
            <AuthForm mode="login" />
          </div>
        </div>
      </div>
      <ClientBottomNav />
    </div>
  );
}
