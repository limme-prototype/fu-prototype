"use client"

import { useLocale } from "@/lib/i18n/provider"
import type { ConsultationDraft } from "@/lib/types"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { VitalsGrid } from "@/components/doctor/consultation/vitals-grid"
import { DiagnosisPicker } from "@/components/doctor/consultation/diagnosis-picker"

export function NoteEditor({
  draft,
  onChange,
}: Readonly<{
  draft: ConsultationDraft
  onChange: (draft: ConsultationDraft) => void
}>) {
  const { t } = useLocale()

  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-xs font-bold tracking-wide text-primary uppercase">{t("consultation.tabNote")}</h2>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="c-motif">{t("consultation.motif")}</Label>
        <Input
          id="c-motif"
          value={draft.note.motif}
          maxLength={200}
          onChange={(e) => onChange({ ...draft, note: { ...draft.note, motif: e.target.value } })}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="c-exam">{t("consultation.exam")}</Label>
        <Textarea
          id="c-exam"
          rows={4}
          value={draft.note.exam}
          maxLength={2000}
          onChange={(e) => onChange({ ...draft, note: { ...draft.note, exam: e.target.value } })}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>{t("consultation.vitals")}</Label>
        <VitalsGrid vitals={draft.vitals} onChange={(vitals) => onChange({ ...draft, vitals })} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>{t("consultation.diag")}</Label>
        <DiagnosisPicker diags={draft.note.diags} onChange={(diags) => onChange({ ...draft, note: { ...draft.note, diags } })} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="c-cat">{t("consultation.cat")}</Label>
        <Textarea
          id="c-cat"
          rows={3}
          value={draft.note.cat}
          maxLength={2000}
          onChange={(e) => onChange({ ...draft, note: { ...draft.note, cat: e.target.value } })}
        />
      </div>
    </div>
  )
}
