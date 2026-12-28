import { getDb } from "@/db";
import { requirePageSession } from "@/lib/auth";
import { getWorkshopById } from "@/lib/services";
import { SettingsClient } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await requirePageSession();
  const db = await getDb();
  const workshop = await getWorkshopById(db, session.workshopId);

  return <SettingsClient initialWorkshop={workshop} />;
}
