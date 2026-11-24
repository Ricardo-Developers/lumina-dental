import type { Metadata } from "next";
import Link from "next/link";
import { PenLine } from "lucide-react";
import { AssistantSettingsForm } from "@/components/panel/config-ui";
import { PanelHeader } from "@/components/panel/ui";
import { DEFAULT_AI_MODELS } from "@/config/ai-models";
import { hasAiKey } from "@/lib/assistant/settings";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { P } from "@/lib/panel/strings";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.assistant.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

/** Respuestas con IA usadas en las últimas 24 horas (contador compartido del límite diario). */
async function aiUsage(): Promise<number> {
  const { data } = await createAdminClient().from("rate_limits").select("hits, window_start").eq("key", "shared:assistant-ai-day").maybeSingle();
  if (!data) return 0;
  const fresh = Date.now() - new Date(data.window_start).getTime() < 86_400_000;
  return fresh ? data.hits : 0;
}

export default async function AssistantSettingsPage() {
  const staff = await requireStaff();
  if (!CAN.manageClinic(staff.role)) return <p>{P.common.forbidden}</p>;
  const db = await createSessionClient();
  const [{ data }, usage] = await Promise.all([db.from("assistant_settings").select("enabled, ai_enabled, models, daily_ai_limit").eq("id", 1).single(), aiUsage()]);
  if (!data) return <p>{P.common.error}</p>;
  const models = (data.models as string[]).length ? (data.models as string[]) : DEFAULT_AI_MODELS;
  return (
    <div className="space-y-6">
      <PanelHeader title={P.assistant.title} lead={P.assistant.lead} />
      <Link href="/panel/sitio/paginas/asistente" className="inline-flex min-h-11 items-center gap-2 font-medium underline decoration-ink-soft/50 underline-offset-4 hover:decoration-ink">
        <PenLine aria-hidden className="size-4" />
        {P.assistant.texts}
      </Link>
      <AssistantSettingsForm initial={{ enabled: data.enabled, aiEnabled: data.ai_enabled, models, dailyAiLimit: data.daily_ai_limit }} hasKey={hasAiKey()} usage={usage} />
    </div>
  );
}
