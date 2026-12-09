import { z } from "zod";

export const passwordResetSchema = z.object({
  password: z.string().min(8, "Use at least 8 characters."),
  confirmPassword: z.string().min(1, "Please confirm your new password."),
}).refine((values) => values.password === values.confirmPassword, {
  message: "The passwords do not match.",
  path: ["confirmPassword"],
});

export type PasswordResetValues = z.infer<typeof passwordResetSchema>;
