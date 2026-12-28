import { notFound } from "next/navigation";
import Link from "next/link";
import { MapPin, Phone, Clock } from "lucide-react";
import { getDb } from "@/db";
import { getPublicWorkshopBySlug } from "@/lib/services";
import { BrandLogo } from "@/components/BrandLogo";
import { PublicBookingForm } from "@/components/PublicBookingForm";

export const dynamic = "force-dynamic";

export default async function PublicWorkshopAppointmentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await getDb();
  const workshop = await getPublicWorkshopBySlug(db, slug);

  if (!workshop) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#f6f8fa] px-4 py-6 md:py-10">
      <div className="mx-auto max-w-xl">
        <div className="mb-5 flex items-center justify-between">
          <Link href="/">
            <BrandLogo compact />
          </Link>
          {Boolean(workshop.isDemo) && (
            <span className="rounded-md border border-amber-300 bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
              DEMO
            </span>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#0f4c81]">
            Solicitud de cita
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {workshop.name}
          </h1>

          {(workshop.phone || workshop.address || workshop.openingHours) && (
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
              {workshop.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  {workshop.phone}
                </span>
              )}
              {workshop.address && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {workshop.address}
                </span>
              )}
              {workshop.openingHours && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {workshop.openingHours}
                </span>
              )}
            </div>
          )}

          <div className="mt-6">
            <PublicBookingForm slug={workshop.slug} workshopName={workshop.name} />
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          Kavanio. Tu coche. Bajo control.
        </p>
      </div>
    </div>
  );
}
