import { getDb } from "@/db";
import { requirePageSession } from "@/lib/auth";
import { listCustomers } from "@/lib/services";
import { CustomersClient } from "@/components/CustomersClient";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const session = await requirePageSession();
  const items = listCustomers(getDb(), session.workshopId);

  return <CustomersClient initialItems={items} />;
}
