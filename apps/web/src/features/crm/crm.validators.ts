import { z } from "zod";

export const createLeadSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must have at least 2 characters."),
  email: z
    .string()
    .trim()
    .email("Email format is invalid.")
    .optional()
    .or(z.literal("")),
  company: z.string().trim().optional(),
});

export const createContactSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must have at least 2 characters."),
  email: z
    .string()
    .trim()
    .email("Email format is invalid.")
    .optional()
    .or(z.literal("")),
  title: z.string().trim().optional(),
});

export const createDealSchema = z.object({
  name: z.string().trim().min(2, "Deal name must have at least 2 characters."),
  value: z.coerce.number().min(0, "Value must be a non-negative number."),
});
