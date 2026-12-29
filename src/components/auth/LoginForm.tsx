"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Field";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    setIsPending(true);

    const { error: authError } = await createClient().auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    if (authError) {
      setError(
        authError.code === "invalid_credentials"
          ? "E-posta veya şifre hatalı."
          : "Giriş yapılamadı. Tekrar dene.",
      );
      setIsPending(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <Field label="E-posta">
        <input className={inputClass} name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Şifre">
        <input className={inputClass} name="password" type="password" autoComplete="current-password" required />
      </Field>
      {error && <p role="alert" className="font-medium text-danger">{error}</p>}
      <Button type="submit" disabled={isPending}>{isPending ? "Giriş yapılıyor" : "Giriş yap"}</Button>
    </form>
  );
}
