import { z } from "zod";
import { WORK_ORDER_STATUSES } from "./constants";

export const registerWorkshopSchema = z.object({
  workshopName: z
    .string()
    .trim()
    .min(2, "Escribe el nombre de tu taller.")
    .max(80, "El nombre es demasiado largo."),
  ownerName: z
    .string()
    .trim()
    .min(2, "Escribe tu nombre.")
    .max(80, "El nombre es demasiado largo."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Introduce un correo electrónico válido."),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(128, "La contraseña es demasiado larga."),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Introduce un correo electrónico válido."),
  password: z.string().min(1, "Introduce tu contraseña."),
});

export const workshopSettingsSchema = z.object({
  name: z.string().trim().min(2, "El nombre del taller es obligatorio.").max(80),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  address: z.string().trim().max(160).optional().or(z.literal("")),
  openingHours: z.string().trim().max(160).optional().or(z.literal("")),
});

export const quickWorkOrderSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Indica el nombre del cliente.")
    .max(100),
  customerPhone: z
    .string()
    .trim()
    .min(6, "Indica un teléfono válido.")
    .max(30),
  customerEmail: z
    .string()
    .trim()
    .email("El correo del cliente no es válido.")
    .optional()
    .or(z.literal("")),
  licensePlate: z
    .string()
    .trim()
    .min(4, "Indica una matrícula válida.")
    .max(15),
  makeModel: z
    .string()
    .trim()
    .min(2, "Indica marca y modelo.")
    .max(80),
  year: z
    .union([z.number().int().min(1950).max(2035), z.null(), z.undefined()])
    .optional(),
  summary: z
    .string()
    .trim()
    .min(2, "Describe brevemente el motivo de entrada.")
    .max(240),
  publicNote: z.string().trim().max(400).optional().or(z.literal("")),
  createTrackingLink: z.boolean().optional().default(true),
});

export const updateWorkOrderStatusSchema = z.object({
  status: z.enum(WORK_ORDER_STATUSES),
  publicNote: z.string().trim().max(400).optional(),
  eventNote: z.string().trim().max(240).optional(),
});

export const createAppointmentSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Indica el nombre del cliente.")
    .max(100),
  customerPhone: z
    .string()
    .trim()
    .min(6, "Indica un teléfono válido.")
    .max(30),
  customerEmail: z
    .string()
    .trim()
    .email("El correo no es válido.")
    .optional()
    .or(z.literal("")),
  licensePlate: z
    .string()
    .trim()
    .min(4, "Indica la matrícula.")
    .max(15),
  makeModel: z
    .string()
    .trim()
    .min(2, "Indica marca y modelo.")
    .max(80),
  scheduledFor: z
    .string()
    .trim()
    .regex(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
      "Selecciona una fecha y hora válidas."
    ),
  reason: z
    .string()
    .trim()
    .min(3, "Describe brevemente el motivo de la cita.")
    .max(300),
});

export const publicAppointmentSchema = createAppointmentSchema.extend({
  privacyAccepted: z.literal(true, {
    errorMap: () => ({
      message: "Debes aceptar el aviso básico de privacidad para enviar la solicitud.",
    }),
  }),
  website: z.string().max(0).optional().or(z.literal("")), // honeypot anti-spam
});

export const appointmentActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("accept") }),
  z.object({
    action: z.literal("reject"),
    reason: z
      .string()
      .trim()
      .min(3, "Indica el motivo del rechazo para que quede registrado.")
      .max(240),
  }),
  z.object({
    action: z.literal("reschedule"),
    scheduledFor: z
      .string()
      .trim()
      .regex(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
        "Selecciona una fecha y hora válidas."
      ),
  }),
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("convert_to_work_order") }),
]);

export const quoteItemInputSchema = z.object({
  description: z
    .string()
    .trim()
    .min(2, "Describe cada partida.")
    .max(160),
  quantity: z.coerce
    .number()
    .int("La cantidad debe ser un número entero.")
    .min(1, "Cantidad mínima: 1.")
    .max(999, "Cantidad máxima: 999."),
  unitPriceEuros: z.coerce
    .number()
    .min(0, "El precio no puede ser negativo.")
    .max(100000, "Precio fuera de rango."),
});

export const saveQuoteSchema = z.object({
  quoteId: z.string().uuid().optional(),
  title: z
    .string()
    .trim()
    .min(2, "Indica un título para el presupuesto.")
    .max(120)
    .default("Presupuesto de reparación"),
  notes: z.string().trim().max(400).optional().or(z.literal("")),
  items: z
    .array(quoteItemInputSchema)
    .min(1, "Añade al menos una partida al presupuesto.")
    .max(40, "Máximo 40 partidas por presupuesto."),
  sendNow: z.boolean().optional().default(false),
});

export const customerQuoteResponseSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  respondedByName: z
    .string()
    .trim()
    .min(2, "Escribe tu nombre para dejar constancia de tu respuesta.")
    .max(100),
  responseNote: z.string().trim().max(300).optional().or(z.literal("")),
});
