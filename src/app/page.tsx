import { redirect } from "next/navigation";
import { PlannerApp } from "@/components/planner/PlannerApp";
import { createClient } from "@/lib/supabase/server";
import { Providers } from "./providers";

const MINUTE_MS = 60_000;

/** İstek anı; sunucu ile tarayıcı ilk çizimde aynı saati göstersin. */
async function requestStamp(): Promise<number> {
  return Math.floor(Date.now() / MINUTE_MS);
}

export default async function Page() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/giris");

  return (
    <Providers>
      <PlannerApp initialStamp={await requestStamp()} />
    </Providers>
  );
}
