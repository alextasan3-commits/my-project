import { getDb } from "@/db";
import { requirePageSession } from "@/lib/auth";
import { listAppointments } from "@/lib/services";
import { AppointmentsBoard } from "@/components/AppointmentsBoard";

export const dynamic = "force-dynamic";

export default async function AppointmentsPage() {
  const session = await requirePageSession();
  const db = await getDb();
  const items = await listAppointments(db, session.workshopId);

  return (
    <AppointmentsBoard
      initialItems={items}
      workshopSlug={session.workshopSlug}
    />
  );
}
