"use client"

import * as React from "react"
import { Pen, Plus, Trash2 } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import type { Allergy, Antecedent, FamilyHistory, Patient, Severity } from "@/lib/types"
import { ALLERGENS, CONDITIONS, RELATIONS } from "@/lib/mock-data/patients"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CreatableCombobox } from "@/components/doctor/creatable-combobox"

const BLOODS = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"]

type Draft = {
  blood: string
  allergies: Allergy[]
  ant: Antecedent[]
  family: FamilyHistory[]
}

function severityClasses(sev: Severity) {
  if (sev === "high") return "border-critical/30 bg-critical-bg text-critical"
  if (sev === "medium") return "border-warning/30 bg-warning-bg text-warning"
  return "border-border bg-secondary text-secondary-foreground"
}

export function MedicalInfoTab({
  patient,
  onSave,
}: {
  patient: Patient
  onSave: (patch: Partial<Patient>) => void
}) {
  const { t } = useLocale()
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState<Draft | null>(null)

  const startEdit = () => {
    setDraft({
      blood: patient.blood,
      allergies: patient.allergies.map((a) => ({ ...a })),
      ant: patient.ant.map((a) => ({ ...a })),
      family: patient.family.map((f) => ({ ...f })),
    })
    setEditing(true)
  }
  const cancel = () => {
    setDraft(null)
    setEditing(false)
  }
  const save = () => {
    if (draft) onSave(draft)
    setDraft(null)
    setEditing(false)
  }

  if (!editing || !draft) {
    return (
      <div>
        <div className="mb-3 flex items-center justify-between border-b border-border pb-3">
          <h3 className="text-xs font-bold tracking-wide text-primary uppercase">{t("patients.medInfo.title")}</h3>
          <Button variant="ghost" size="sm" onClick={startEdit}>
            <Pen /> {t("common.edit")}
          </Button>
        </div>
        <dl className="flex flex-col text-sm">
          <Row label={t("patients.medInfo.blood")}>
            {patient.blood || <Muted>{t("patients.medInfo.bloodUnknown")}</Muted>}
          </Row>
          <Row label={t("patients.medInfo.allergies")}>
            {patient.allergies.length ? (
              <div className="flex flex-wrap gap-1.5 sm:justify-end">
                {patient.allergies.map((a) => (
                  <Badge key={a.name} variant="outline" className={severityClasses(a.sev)}>
                    {a.name} · {t(`patients.severity.${a.sev}`)}
                  </Badge>
                ))}
              </div>
            ) : (
              <Muted>{t("common.none")}</Muted>
            )}
          </Row>
          <Row label={t("patients.medInfo.antPerso")}>
            {patient.ant.length ? (
              <div className="flex flex-wrap gap-1.5 sm:justify-end">
                {patient.ant.map((a, i) => (
                  <Badge key={i} variant="outline">
                    {a.cond}
                    {a.year ? ` (${a.year})` : ""}
                  </Badge>
                ))}
              </div>
            ) : (
              <Muted>{t("common.none")}</Muted>
            )}
          </Row>
          <Row label={t("patients.medInfo.antFamily")}>
            {patient.family.length ? (
              <div className="flex flex-wrap gap-1.5 sm:justify-end">
                {patient.family.map((f, i) => (
                  <Badge key={i} variant="outline">
                    {f.rel} · {f.cond}
                  </Badge>
                ))}
              </div>
            ) : (
              <Muted>{t("common.none")}</Muted>
            )}
          </Row>
        </dl>
      </div>
    )
  }

  return (
    <div>
      <h3 className="mb-4 border-b border-border pb-3 text-xs font-bold tracking-wide text-primary uppercase">
        {t("patients.medInfo.title")}
      </h3>

      <Field label={t("patients.medInfo.blood")}>
        <Select value={draft.blood || "unknown"} onValueChange={(v) => setDraft({ ...draft, blood: v === "unknown" ? "" : v })}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="unknown">{t("patients.medInfo.bloodUnknown")}</SelectItem>
            {BLOODS.map((b) => (
              <SelectItem key={b} value={b}>
                {b}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label={t("patients.medInfo.allergies")}>
        <div className="flex flex-col gap-2">
          {draft.allergies.map((a, i) => (
            <div key={i} className="flex items-center gap-2">
              <CreatableCombobox
                className="flex-1"
                value={a.name}
                onChange={(v) => {
                  const next = [...draft.allergies]
                  next[i] = { ...next[i], name: v }
                  setDraft({ ...draft, allergies: next })
                }}
                options={ALLERGENS}
                placeholder={t("patients.medInfo.allergyNamePh")}
              />
              <Select
                value={a.sev}
                onValueChange={(v: Severity) => {
                  const next = [...draft.allergies]
                  next[i] = { ...next[i], sev: v }
                  setDraft({ ...draft, allergies: next })
                }}
              >
                <SelectTrigger className="w-32 shrink-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">{t("patients.severity.high")}</SelectItem>
                  <SelectItem value="medium">{t("patients.severity.medium")}</SelectItem>
                  <SelectItem value="low">{t("patients.severity.low")}</SelectItem>
                </SelectContent>
              </Select>
              <RemoveButton onClick={() => setDraft({ ...draft, allergies: draft.allergies.filter((_, j) => j !== i) })} />
            </div>
          ))}
          <AddButton
            label={t("common.add")}
            onClick={() => setDraft({ ...draft, allergies: [...draft.allergies, { name: "", sev: "medium" }] })}
          />
        </div>
      </Field>

      <Field label={t("patients.medInfo.antPerso")}>
        <div className="flex flex-col gap-2">
          {draft.ant.map((a, i) => (
            <div key={i} className="flex items-center gap-2">
              <CreatableCombobox
                className="flex-1"
                value={a.cond}
                onChange={(v) => {
                  const next = [...draft.ant]
                  next[i] = { ...next[i], cond: v }
                  setDraft({ ...draft, ant: next })
                }}
                options={CONDITIONS}
                placeholder={t("patients.medInfo.antPh")}
              />
              <Input
                className="w-24 shrink-0"
                inputMode="numeric"
                maxLength={4}
                placeholder={t("patients.medInfo.yearPh")}
                value={a.year ?? ""}
                onChange={(e) => {
                  const next = [...draft.ant]
                  next[i] = { ...next[i], year: e.target.value }
                  setDraft({ ...draft, ant: next })
                }}
              />
              <RemoveButton onClick={() => setDraft({ ...draft, ant: draft.ant.filter((_, j) => j !== i) })} />
            </div>
          ))}
          <AddButton label={t("common.add")} onClick={() => setDraft({ ...draft, ant: [...draft.ant, { cond: "", year: "" }] })} />
        </div>
      </Field>

      <Field label={t("patients.medInfo.antFamily")}>
        <div className="flex flex-col gap-2">
          {draft.family.map((f, i) => (
            <div key={i} className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <CreatableCombobox
                className="sm:w-40 sm:shrink-0"
                value={f.rel}
                onChange={(v) => {
                  const next = [...draft.family]
                  next[i] = { ...next[i], rel: v }
                  setDraft({ ...draft, family: next })
                }}
                options={RELATIONS}
                placeholder={t("patients.medInfo.relPh")}
              />
              <CreatableCombobox
                className="flex-1"
                value={f.cond}
                onChange={(v) => {
                  const next = [...draft.family]
                  next[i] = { ...next[i], cond: v }
                  setDraft({ ...draft, family: next })
                }}
                options={CONDITIONS}
                placeholder={t("patients.medInfo.condPh")}
              />
              <RemoveButton onClick={() => setDraft({ ...draft, family: draft.family.filter((_, j) => j !== i) })} />
            </div>
          ))}
          <AddButton label={t("common.add")} onClick={() => setDraft({ ...draft, family: [...draft.family, { rel: "", cond: "" }] })} />
        </div>
      </Field>

      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={cancel}>
          {t("common.cancel")}
        </Button>
        <Button onClick={save}>{t("common.save")}</Button>
      </div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-border/70 py-2.5 last:border-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium text-foreground sm:text-right">{children}</dd>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4 last:mb-0">
      <div className="mb-1.5 text-xs font-semibold tracking-wide text-primary uppercase">{label}</div>
      {children}
    </div>
  )
}

function Muted({ children }: { children: React.ReactNode }) {
  return <span className="text-muted-foreground">{children}</span>
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  const { t } = useLocale()
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="shrink-0 self-end text-muted-foreground hover:text-destructive sm:self-center"
      onClick={onClick}
      aria-label={t("common.remove")}
    >
      <Trash2 />
    </Button>
  )
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-fit items-center gap-1.5 text-sm font-medium text-primary hover:underline"
    >
      <Plus className="size-3.5" /> {label}
    </button>
  )
}
