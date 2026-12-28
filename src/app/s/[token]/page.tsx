import Link from "next/link";
import { AlertTriangle, Ban, Clock3 } from "lucide-react";
import { getDb } from "@/db";
import { resolvePublicTracking } from "@/lib/services";
import { BrandLogo } from "@/components/BrandLogo";
import { TrackingClientView } from "@/components/TrackingClientView";

export const dynamic = "force-dynamic";

export default async function TrackingPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const db = await getDb();
  const result = await resolvePublicTracking(db, token, true);

  return (
    <div className="min-h-screen bg-[#f6f8fa] px-4 py-6 md:py-10">
      <div className="mx-auto max-w-xl">
        <div className="mb-5 flex items-center justify-between">
          <Link href="/">
            <BrandLogo compact />
          </Link>
          <span className="text-xs font-medium text-slate-500">
            Seguimiento del coche
          </span>
        </div>

        {result.state === "valid" ? (
          <TrackingClientView token={token} initialData={result} />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            {result.state === "revoked" && (
              <>
                <Ban className="mx-auto h-10 w-10 text-rose-600" />
                <h1 className="mt-3 text-lg font-bold text-slate-900">
                  Enlace revocado
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  El taller ha desactivado este enlace por seguridad. Si
                  necesitas consultar el estado de tu coche, pide un nuevo
                  enlace al taller.
                </p>
              </>
            )}
            {result.state === "expired" && (
              <>
                <Clock3 className="mx-auto h-10 w-10 text-amber-600" />
                <h1 className="mt-3 text-lg font-bold text-slate-900">
                  Enlace caducado
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  Por tu privacidad, este enlace ha superado su plazo de
                  validez. Solicita uno nuevo a tu taller si todavía lo
                  necesitas.
                </p>
              </>
            )}
            {result.state === "not_found" && (
              <>
                <AlertTriangle className="mx-auto h-10 w-10 text-slate-500" />
                <h1 className="mt-3 text-lg font-bold text-slate-900">
                  Enlace no válido
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  Comprueba que hayas abierto la dirección completa que te
                  envió tu taller.
                </p>
              </>
            )}
          </div>
        )}

        <p className="mt-6 text-center text-xs text-slate-500">
          Kavanio. Tu coche. Bajo control.
        </p>
      </div>
    </div>
  );
}
