import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { requirePageSession } from "@/lib/auth";
import { AppError, getWorkOrderDetail } from "@/lib/services";
import { WorkOrderDetailClient } from "@/components/WorkOrderDetailClient";

export const dynamic = "force-dynamic";

export default async function WorkOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requirePageSession();
  const { id } = await params;

  try {
    const db = await getDb();
    const detail = await getWorkOrderDetail(db, session.workshopId, id);
    return <WorkOrderDetailClient initialDetail={detail} />;
  } catch (err) {
    if (err instanceof AppError && err.status === 404) {
      notFound();
    }
    throw err;
  }
}
