import { getDb } from "@/db";
import { requirePageSession } from "@/lib/auth";
import { listQuotesForWorkshop } from "@/lib/services";
import { QuotesBoardClient } from "@/components/QuotesBoardClient";

export const dynamic = "force-dynamic";

export default async function PresupuestosPage() {
  const session = await requirePageSession();
  const db = await getDb();
  const items = await listQuotesForWorkshop(db, session.workshopId);

  return <QuotesBoardClient initialItems={items} />;
}
