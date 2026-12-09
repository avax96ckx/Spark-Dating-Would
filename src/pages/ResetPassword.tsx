import { Link, useLocation, useSearchParams } from "react-router-dom";
import { AlertCircle, Flame, ShieldCheck } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import PasswordResetForm from "@/components/forms/PasswordResetForm";

export default function ResetPassword() {
  const { user, loading } = useAuth();
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const hashParams = new URLSearchParams(hash.replace(/^#/, ""));
  const linkError = [params, hashParams].some((values) => values.has("error") || values.has("error_code"));
  const canReset = !linkError && Boolean(user);

  return (
    <main className="flex min-h-[100dvh] items-center bg-background px-4 py-8 sm:px-8">
      <div className="mx-auto grid w-full max-w-4xl overflow-hidden rounded-3xl bg-card shadow-xl lg:grid-cols-2">
        <header className="gradient-brand flex flex-col justify-center gap-4 p-8 text-primary-foreground lg:p-12">
          <Flame size={40} aria-hidden="true" />
          <p className="text-lg font-semibold">Spark Dating</p>
          <h1 className="text-3xl font-bold">Recover your account</h1>
          <p className="text-base leading-relaxed">Choose a new password to return to your connections securely.</p>
          <p className="flex items-center gap-2 text-base"><ShieldCheck size={20} aria-hidden="true" />Keep your password private.</p>
        </header>
        <section className="space-y-6 p-6 sm:p-8 lg:p-12" aria-labelledby="reset-heading">
          <h2 id="reset-heading" className="text-2xl font-semibold text-card-foreground">Set a new password</h2>
          {loading ? (
            <p role="status" className="text-base text-foreground/75">Checking your reset link...</p>
          ) : canReset ? (
            <PasswordResetForm />
          ) : (
            <div className="space-y-4">
              <p role="alert" className="flex items-start gap-2 text-base leading-relaxed text-card-foreground">
                <AlertCircle size={20} className="mt-1 shrink-0 text-destructive" />
                This reset link is invalid or has expired. Go to sign in, enter your email and select Forgot password to request a new link.
              </p>
              <Link to="/login" className="gradient-brand inline-flex min-h-[48px] w-full items-center justify-center rounded-xl px-4 py-3 text-base font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Go to sign in</Link>
            </div>
          )}
          {canReset && !loading && <Link to="/login" className="inline-flex min-h-[44px] items-center text-base font-medium text-foreground/75 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Back to sign in</Link>}
        </section>
      </div>
    </main>
  );
}
