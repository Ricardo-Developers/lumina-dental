"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { SaveBar, TextArea, TextInput } from "@/components/panel/forms";
import { P } from "@/lib/panel/strings";
import { savePatient } from "@/app/(panel)/panel/(app)/pacientes/actions";

type Patient = { id: string; full_name: string; phone: string; email: string; birth_date: string; notes: string };

export function PatientEditor({ patient }: { patient: Patient }) {
  const router = useRouter();
  const [v, setV] = useState(patient);
  const [saved, setSaved] = useState(patient);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const set = (patch: Partial<Patient>) => {
    setMsg(null);
    setV((x) => ({ ...x, ...patch }));
  };
  return (
    <div className="space-y-4 rounded-[1.25rem] bg-paper-2 p-5">
      <TextInput label={P.patients.name} value={v.full_name} onChange={(full_name) => set({ full_name })} autoComplete="off" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label={P.patients.phone} type="tel" value={v.phone} onChange={(phone) => set({ phone })} autoComplete="off" />
        <TextInput label={P.patients.email} type="email" optional value={v.email} onChange={(email) => set({ email })} autoComplete="off" />
      </div>
      <TextInput label={P.patients.birth} type="date" optional value={v.birth_date} onChange={(birth_date) => set({ birth_date })} className="sm:max-w-xs" />
      <TextArea label={P.patients.notes} optional value={v.notes} onChange={(notes) => set({ notes })} rows={4} maxLength={4000} />
      <SaveBar
        dirty={dirty}
        pending={pending}
        message={msg}
        onSave={() =>
          start(async () => {
            const r = await savePatient(v);
            if (r.ok) {
              setSaved(v);
              setMsg({ tone: "ok", text: P.common.savedPrivate });
              router.refresh();
            } else setMsg({ tone: "error", text: r.error === "phone_taken" ? P.patients.phoneTaken : r.error === "forbidden" ? P.common.forbidden : P.common.error });
          })
        }
      />
    </div>
  );
}
