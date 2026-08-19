"use client"

import { useLocale } from "@/lib/i18n/provider"
import type { ConsultationDraft } from "@/lib/types"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Vitals = ConsultationDraft["vitals"]

export function VitalsGrid({ vitals, onChange }: { vitals: Vitals; onChange: (vitals: Vitals) => void }) {
  const { t } = useLocale()

  const field = (
    key: keyof Vitals,
    label: string,
    placeholder: string,
    props: React.ComponentProps<typeof Input> = {}
  ) => (
    <div key={key} className="flex flex-col gap-1">
      <Label htmlFor={`vital-${key}`} className="text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      <Input
        id={`vital-${key}`}
        value={vitals[key]}
        placeholder={placeholder}
        className="font-mono text-sm"
        onChange={(e) => onChange({ ...vitals, [key]: e.target.value })}
        {...props}
      />
    </div>
  )

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
      {field("temp", t("consultation.vTemp"), "37,0", { type: "number", step: "0.1", min: 30, max: 45, inputMode: "decimal" })}
      {field("ta", t("consultation.vTa"), "120/80", {
        maxLength: 7,
        inputMode: "numeric",
        onChange: (e) => onChange({ ...vitals, ta: e.target.value.replace(/[^0-9/]/g, "") }),
      })}
      {field("pouls", t("consultation.vPouls"), "72", { type: "number", min: 0, max: 300, inputMode: "numeric" })}
      {field("spo2", t("consultation.vSpo2"), "98", { type: "number", min: 0, max: 100, inputMode: "numeric" })}
      {field("poids", t("consultation.vPoids"), "70", { type: "number", step: "0.1", min: 0, max: 400, inputMode: "decimal" })}
    </div>
  )
}
