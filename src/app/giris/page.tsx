import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Giriş | Kero Takvim" };

export default async function LoginPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/");

  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <div className="w-full max-w-sm">
        <h1 className="mb-1 font-display text-3xl font-bold tracking-tight">Kero Takvim</h1>
        <p className="mb-7 text-muted">Görevlerini görmek için giriş yap.</p>
        <LoginForm />
      </div>
    </main>
  );
}
