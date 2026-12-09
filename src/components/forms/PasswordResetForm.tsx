import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { authService } from "@/lib/auth";
import { passwordResetSchema, type PasswordResetValues } from "@/lib/validations";

export default function PasswordResetForm() {
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<PasswordResetValues>({
    resolver: zodResolver(passwordResetSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const submit = (values: PasswordResetValues) => authService.updatePassword(values.password)
    .then(() => {
      toast.success("Your password has been updated.");
      navigate("/", { replace: true });
    })
    .catch((error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Could not update your password. Please try again.");
    });
  const fields = [
    { name: "password", label: "New password" },
    { name: "confirmPassword", label: "Confirm new password" },
  ] as const;

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-6" noValidate>
      {fields.map(({ name, label }) => (
        <div key={name} className="space-y-2">
          <label htmlFor={name} className="block text-base font-medium text-card-foreground">{label}</label>
          <input id={name} type="password" autoComplete="new-password" disabled={isSubmitting}
            {...register(name)} aria-invalid={Boolean(errors[name])}
            aria-describedby={errors[name] ? `${name}-error` : name === "password" ? "password-help" : undefined}
            className="min-h-[48px] w-full rounded-xl border border-input bg-background px-4 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60" />
          {name === "password" && <p id="password-help" className="text-base text-foreground/75">Use at least 8 characters.</p>}
          {errors[name] && <p id={`${name}-error`} role="alert" className="flex items-start gap-2 text-base font-medium text-foreground"><AlertCircle size={18} className="mt-1 shrink-0 text-destructive" />{errors[name]?.message}</p>}
        </div>
      ))}
      <button type="submit" disabled={isSubmitting}
        className="gradient-brand min-h-[48px] w-full rounded-xl px-4 py-3 text-base font-semibold text-primary-foreground shadow-md transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.98] disabled:transform-none disabled:opacity-60">
        {isSubmitting ? "Updating password..." : "Update password"}
      </button>
    </form>
  );
}
