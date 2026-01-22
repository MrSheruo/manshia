import { z } from "zod";
import {
  MIN_PASSWORD_LENGTH,
  MIN_NAME_LENGTH,
  MAX_NAME_LENGTH,
  NATIONAL_ID_LENGTH,
} from "./constants";

/**
 * Schema for Step 1 of registration (required fields)
 */
export const registerStep1Schema = z.object({
  full_name_ar: z
    .string()
    .min(MIN_NAME_LENGTH, "الاسم يجب أن يكون 4 أحرف على الأقل")
    .max(MAX_NAME_LENGTH, "الاسم طويل جداً"),
  national_id: z
    .string()
    .length(NATIONAL_ID_LENGTH, "الرقم القومي يجب أن يكون 14 رقم")
    .regex(/^[23]\d{13}$/, "الرقم القومي غير صالح"),
});

/**
 * Schema for Step 2 of registration (password)
 */
export const registerStep2Schema = z
  .object({
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH, "كلمة المرور يجب أن تكون 8 أحرف على الأقل"),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "كلمات المرور غير متطابقة",
    path: ["confirm_password"],
  });

/**
 * Schema for Step 3 of registration (optional fields)
 */
export const registerStep3Schema = z.object({
  email: z
    .string()
    .email("البريد الإلكتروني غير صالح")
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .regex(/^\+?[0-9]{10,15}$/, "رقم الهاتف غير صالح")
    .optional()
    .or(z.literal("")),
  address_area_id: z.string().uuid().optional().or(z.literal("")),
});

/**
 * Full registration schema (all steps combined)
 */
export const registerSchema = z
  .object({
    full_name_ar: z
      .string()
      .min(MIN_NAME_LENGTH)
      .max(MAX_NAME_LENGTH),
    national_id: z.string().length(NATIONAL_ID_LENGTH).regex(/^[23]\d{13}$/),
    password: z.string().min(MIN_PASSWORD_LENGTH),
    email: z.string().email().optional().nullable(),
    phone: z.string().regex(/^\+?[0-9]{10,15}$/).optional().nullable(),
    address_area_id: z.string().uuid().optional().nullable(),
  });

/**
 * Login schema
 */
export const loginSchema = z.object({
  identifier: z.string().min(1, "مطلوب"),
  password: z.string().min(1, "مطلوب"),
});

// Type exports
export type RegisterStep1 = z.infer<typeof registerStep1Schema>;
export type RegisterStep2 = z.infer<typeof registerStep2Schema>;
export type RegisterStep3 = z.infer<typeof registerStep3Schema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
