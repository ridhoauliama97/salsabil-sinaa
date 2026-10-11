import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, LogIn } from "lucide-react";
import { z } from "zod";

import { FormField } from "@/components/shared/form-field";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { fieldA11y } from "@/lib/form";

/**
 * Client-side shape only. Authentication itself is Step 3; this page exists in
 * Step 1 to prove the form stack (React Hook Form + Zod + shadcn Form) and the
 * inline-error pattern from SPEC §5.
 */
const loginSchema = z.object({
  email: z.email("Masukkan alamat email yang valid."),
  password: z.string().min(8, "Kata sandi minimal 8 karakter."),
  remember: z.boolean().optional(),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function Login() {
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, session, loading: authLoading } = useAuth();

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: true },
    mode: "onSubmit",
  });

  // Where to go after a successful sign-in: back to the guarded page that sent
  // the visitor here, otherwise the admin dashboard.
  const from = (location.state as { from?: string } | null)?.from ?? "/admin";

  // Already signed in (e.g. re-opening /login from a bookmark)? The login form
  // is meaningless then — continue to the dashboard instead. Waits for the
  // auth state to settle so a returning visitor never flashes the form.
  useEffect(() => {
    if (!authLoading && session) {
      navigate(from, { replace: true });
    }
  }, [authLoading, session, from, navigate]);

  const onSubmit = async (values: LoginValues) => {
    setSubmitting(true);
    setFormError(null);
    try {
      await signIn(values.email, values.password);
      navigate(from, { replace: true });
    } catch (error) {
      // Supabase deliberately gives a vague message; keep it plain Indonesian.
      setFormError(
        error instanceof Error && /invalid login/i.test(error.message)
          ? "Email atau kata sandi salah."
          : "Gagal masuk. Coba lagi.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const emailError = form.formState.errors.email?.message;
  const passwordError = form.formState.errors.password?.message;

  if (authLoading) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        Memuat sesi…
      </p>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Masuk ke Akun</CardTitle>
        <CardDescription>Gunakan email yang terdaftar di sekolah.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
          aria-busy={submitting}
        >
          {formError ? (
            <p
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
            >
              {formError}
            </p>
          ) : null}
          <FormField label="Email" htmlFor="email" error={emailError} required>
            <Input
              {...fieldA11y("email", undefined, emailError)}
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              disabled={submitting}
              {...form.register("email")}
            />
          </FormField>

          <FormField label="Kata Sandi" htmlFor="password" error={passwordError} required>
            <Input
              {...fieldA11y("password", undefined, passwordError)}
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              disabled={submitting}
              {...form.register("password")}
            />
          </FormField>

          <div className="flex items-center justify-between gap-4">
            <label htmlFor="remember" className="flex cursor-pointer items-center gap-2 text-sm">
              <Checkbox
                id="remember"
                checked={form.watch("remember")}
                onCheckedChange={(checked) =>
                  form.setValue("remember", checked === true, { shouldDirty: true })
                }
                disabled={submitting}
              />
              Ingat saya
            </label>
            <Link
              to="/lupa-sandi"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Lupa kata sandi?
            </Link>
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Memproses…
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                Masuk
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
