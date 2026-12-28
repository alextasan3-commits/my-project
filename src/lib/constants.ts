export const WORK_ORDER_STATUSES = [
  "received",
  "diagnosis",
  "awaiting_quote_approval",
  "awaiting_parts",
  "in_repair",
  "quality_check",
  "ready_for_pickup",
] as const;

export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number];

export interface StatusMeta {
  value: WorkOrderStatus;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  dotClass: string;
  step: number;
}

export const WORK_ORDER_STATUS_META: Record<WorkOrderStatus, StatusMeta> = {
  received: {
    value: "received",
    label: "Recibido",
    shortLabel: "Recibido",
    description: "El coche ha llegado al taller y está pendiente de revisión.",
    badgeClass: "bg-slate-100 text-slate-800 border-slate-200",
    dotClass: "bg-slate-500",
    step: 1,
  },
  diagnosis: {
    value: "diagnosis",
    label: "Diagnóstico",
    shortLabel: "Diagnóstico",
    description: "El equipo está revisando el vehículo para localizar la avería.",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
    dotClass: "bg-sky-500",
    step: 2,
  },
  awaiting_quote_approval: {
    value: "awaiting_quote_approval",
    label: "Esperando aprobación de presupuesto",
    shortLabel: "Presupuesto",
    description: "Hemos preparado el presupuesto y esperamos tu respuesta para continuar.",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-200",
    dotClass: "bg-amber-500",
    step: 3,
  },
  awaiting_parts: {
    value: "awaiting_parts",
    label: "Esperando piezas",
    shortLabel: "Piezas",
    description: "Estamos esperando la recepción del recambio necesario.",
    badgeClass: "bg-orange-50 text-orange-900 border-orange-200",
    dotClass: "bg-orange-500",
    step: 4,
  },
  in_repair: {
    value: "in_repair",
    label: "En reparación",
    shortLabel: "Reparando",
    description: "Tu coche está ahora mismo en manos del mecánico.",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
    dotClass: "bg-indigo-600",
    step: 5,
  },
  quality_check: {
    value: "quality_check",
    label: "Control de calidad",
    shortLabel: "Control",
    description: "Estamos realizando las comprobaciones finales de seguridad.",
    badgeClass: "bg-violet-50 text-violet-800 border-violet-200",
    dotClass: "bg-violet-500",
    step: 6,
  },
  ready_for_pickup: {
    value: "ready_for_pickup",
    label: "Listo para recoger",
    shortLabel: "Listo",
    description: "¡Todo listo! Ya puedes pasar a recoger tu coche.",
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-200",
    dotClass: "bg-emerald-600",
    step: 7,
  },
};

export const APPOINTMENT_STATUSES = [
  "pending",
  "accepted",
  "rejected",
  "cancelled",
  "completed",
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_STATUS_META: Record<
  AppointmentStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: "Pendiente",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-200",
  },
  accepted: {
    label: "Aceptada",
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-200",
  },
  rejected: {
    label: "Rechazada",
    badgeClass: "bg-rose-50 text-rose-900 border-rose-200",
  },
  cancelled: {
    label: "Cancelada",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  completed: {
    label: "En taller / Realizada",
    badgeClass: "bg-sky-50 text-sky-900 border-sky-200",
  },
};

export const QUOTE_STATUSES = ["draft", "sent", "approved", "rejected"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_STATUS_META: Record<
  QuoteStatus,
  { label: string; badgeClass: string }
> = {
  draft: {
    label: "Borrador",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  sent: {
    label: "Enviado (pendiente de respuesta)",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-200",
  },
  approved: {
    label: "Aprobado por el cliente",
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-200",
  },
  rejected: {
    label: "Rechazado por el cliente",
    badgeClass: "bg-rose-50 text-rose-900 border-rose-200",
  },
};

export const DEFAULT_TRACKING_LINK_TTL_DAYS = Number(
  process.env.TRACKING_LINK_TTL_DAYS ?? 30
) || 30;

export const SESSION_COOKIE_NAME = "kavanio_session";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 días

export function formatCurrencyCents(cents: number): string {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

export function formatDateTimeEs(value: number | string | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "number" ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Madrid",
  }).format(date);
}

export function formatDateEs(value: number | string | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "number" ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium",
    timeZone: "Europe/Madrid",
  }).format(date);
}

export function normalizePlate(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function slugifyWorkshopName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "taller";
}
