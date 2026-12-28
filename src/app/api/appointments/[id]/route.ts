import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireApiSession } from "@/lib/auth";
import { getRequestOrigin, handleApiError } from "@/lib/http";
import { performAppointmentAction } from "@/lib/services";
import { appointmentActionSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = appointmentActionSchema.parse(body);
    const result = performAppointmentAction(
      getDb(),
      session.workshopId,
      id,
      parsed
    );

    if (
      "trackingToken" in result &&
      typeof result.trackingToken === "string" &&
      result.trackingToken.length > 0
    ) {
      const origin = getRequestOrigin(req);
      return NextResponse.json({
        status: result.status,
        workOrderId: result.workOrderId,
        trackingToken: result.trackingToken,
        trackingUrl: `${origin}/s/${result.trackingToken}`,
      });
    }
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
