import z from "zod";

const getChargesQuerySchema = z.object({
  billing_date_gte: z.iso.date("Date format must be YYYY-MM-DD").optional(),
  billing_date_lte: z.iso.date("Date format must be YYYY-MM-DD").optional(),
  sort: z.enum(["billing_date", "amount"]).default("billing_date"),
  sort_order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const checkChargeIDSchema = z
  .string()
  .regex(/^[1-9]\d*$/, {
    message: "Charge ID must be a positive integer",
  })
  .transform(Number);

export { getChargesQuerySchema, checkChargeIDSchema };
