import { z } from "zod";

export const idSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
export const objectId = (value) => idSchema.parse(value);
export const moneySchema = z.coerce.number().positive().finite().max(100000000);
export const dateSchema = z.coerce.date();
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10)
});
export const transactionSchema = z.object({
  amount: moneySchema,
  type: z.enum(["income", "expense"]),
  categoryId: idSchema,
  date: dateSchema,
  paymentMode: z.enum(["cash", "card", "bank", "wallet", "other"]).default("other"),
  note: z.string().trim().max(500).default(""),
  recurring: z.boolean().default(false)
});
export const budgetSchema = z.object({
  categoryId: idSchema,
  amount: moneySchema,
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000).max(2200)
});
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(72)
});
