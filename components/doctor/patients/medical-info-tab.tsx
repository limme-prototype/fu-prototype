"use client"

import * as React from "react"
import { Controller, useFieldArray, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Pen, Plus, Trash2 } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import type { Patient, Severity } from "@/lib/types"
import { useAllergenOptions, useConditionOptions, useRelationOptions } from "@/lib/data/referentials"
import { BLOOD_TYPES, medicalInfoSchema, type MedicalInfoFormValues } from "@/lib/schemas/medical-info"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { SelectItem } from "@/components/ui/select"
import { CreatableCombobox } from "@/components/doctor/creatable-combobox"
import { RhfSelectField } from "@/components/doctor/forms/rhf-select-field"

const CONDITION_MAX_LENGTH = 120

// `Patient.blood` is a free-form string at the domain-type level (matches how it's
// stored/ported from the prototype); the form narrows it to the known enum, falling back
// to "unknown" for any legacy/unexpected value rather than crashing the form.
function toBloodFieldValue(blood: string | undefined): MedicalInfoFormValues["blood"] {
  if (blood && (BLOOD_TYPES as readonly string[]).includes(blood)) {
    return blood as (typeof BLOOD_TYPES)[number]
  }
  return ""
}

function toFormValues(patient: Patient): MedicalInfoFormValues {
  return {
    blood: toBloodFieldValue(patient.blood),
    allergies: patient.allergies.map((a) => ({ ...a })),
    ant: patient.ant.map((a) => ({ cond: a.cond, year: a.year ?? "" })),
    family: patient.family.map((f) => ({ ...f })),
  }
}

function severityClasses(sev: Severity) {
  if (sev === "high") return "border-critical/30 bg-critical-bg text-critical"
  if (sev === "medium") return "border-warning/30 bg-warning-bg text-warning"
  return "border-border bg-secondary text-secondary-foreground"
}

export function MedicalInfoTab({
  patient,
  onSave,
}: Readonly<{
  patient: Patient
  onSave: (patch: Partial<Patient>) => void
}>) {
  const { t } = useLocale()
  const allergenOptions = useAllergenOptions()
  const conditionOptions = useConditionOptions()
  const relationOptions = useRelationOptions()
  const [editing, setEditing] = React.useState(false)

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MedicalInfoFormValues>({
    resolver: zodResolver(medicalInfoSchema),
    defaultValues: toFormValues(patient),
  })
  // useFieldArray gives each row a stable `field.id` for free — replaces the manual
  // crypto.randomUUID() key workaround the pre-RHF version of this file needed to avoid
  // React misattributing identity on delete (see docs/frontend-code-audit.md §1b).
  const allergyArray = useFieldArray({ control, name: "allergies" })
  const antArray = useFieldArray({ control, name: "ant" })
  const familyArray = useFieldArray({ control, name: "family" })

  const errorText = (key?: string, vars?: Record<string, string>) =>
    key ? t(`patients.newPatientDialog.${key}`, vars) : undefined

  const startEdit = () => {
    reset(toFormValues(patient))
    setEditing(true)
  }
  const cancel = () => setEditing(false)
  const onSubmit = handleSubmit((values) => {
    // A row left blank while editing (added, then abandoned) must not become a saved
    // record — an allergy badge with a severity but no name, or an antecedent with no
    // condition, is meaningless and would corrupt the safety-banner check that reads
    // `allergies.some(a => a.sev === 'high')` without a name to show alongside it.
    onSave({
      blood: values.blood,
      allergies: values.allergies.filter((a) => a.name.trim()).map((a) => ({ ...a, name: a.name.trim() })),
      ant: values.ant.filter((a) => a.cond.trim()).map((a) => ({ ...a, cond: a.cond.trim() })),
      family: values.family
        .filter((f) => f.rel.trim() && f.cond.trim())
        .map((f) => ({ rel: f.rel.trim(), cond: f.cond.trim() })),
    })
    setEditing(false)
  })

  if (!editing) {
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
                  <Badge key={a.cond + i} variant="outline">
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
                  <Badge key={f.rel + f.cond + i} variant="outline">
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
    <form onSubmit={onSubmit}>
      <h3 className="mb-4 border-b border-border pb-3 text-xs font-bold tracking-wide text-primary uppercase">
        {t("patients.medInfo.title")}
      </h3>

      <Field label={t("patients.medInfo.blood")}>
        <RhfSelectField control={control} name="blood" triggerClassName="w-40">
          <SelectItem value="">{t("patients.medInfo.bloodUnknown")}</SelectItem>
          {BLOOD_TYPES.map((b) => (
            <SelectItem key={b} value={b}>
              {b}
            </SelectItem>
          ))}
        </RhfSelectField>
      </Field>

      <Field label={t("patients.medInfo.allergies")}>
        <div className="flex flex-col gap-2">
          {allergyArray.fields.map((row, i) => (
            <div key={row.id} className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Controller
                  control={control}
                  name={`allergies.${i}.name`}
                  render={({ field }) => (
                    <CreatableCombobox
                      className="flex-1"
                      value={field.value}
                      onChange={field.onChange}
                      options={allergenOptions}
                      placeholder={t("patients.medInfo.allergyNamePh")}
                    />
                  )}
                />
                <RhfSelectField control={control} name={`allergies.${i}.sev`} triggerClassName="w-32 shrink-0">
                  <SelectItem value="high">{t("patients.severity.high")}</SelectItem>
                  <SelectItem value="medium">{t("patients.severity.medium")}</SelectItem>
                  <SelectItem value="low">{t("patients.severity.low")}</SelectItem>
                </RhfSelectField>
                <RemoveButton onClick={() => allergyArray.remove(i)} />
              </div>
              {errors.allergies?.[i]?.name && (
                <p className="text-xs text-destructive">
                  {errorText(errors.allergies[i]?.name?.message, { max: String(CONDITION_MAX_LENGTH) })}
                </p>
              )}
            </div>
          ))}
          <AddButton label={t("common.add")} onClick={() => allergyArray.append({ name: "", sev: "medium" })} />
        </div>
      </Field>

      <Field label={t("patients.medInfo.antPerso")}>
        <div className="flex flex-col gap-2">
          {antArray.fields.map((row, i) => (
            <div key={row.id} className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Controller
                  control={control}
                  name={`ant.${i}.cond`}
                  render={({ field }) => (
                    <CreatableCombobox
                      className="flex-1"
                      value={field.value}
                      onChange={field.onChange}
                      options={conditionOptions}
                      placeholder={t("patients.medInfo.antPh")}
                    />
                  )}
                />
                <Input
                  className="w-24 shrink-0"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder={t("patients.medInfo.yearPh")}
                  aria-invalid={!!errors.ant?.[i]?.year}
                  {...register(`ant.${i}.year`)}
                />
                <RemoveButton onClick={() => antArray.remove(i)} />
              </div>
              {(errors.ant?.[i]?.cond || errors.ant?.[i]?.year) && (
                <p className="text-xs text-destructive">
                  {errorText(errors.ant[i]?.cond?.message, { max: String(CONDITION_MAX_LENGTH) }) ??
                    errorText(errors.ant[i]?.year?.message)}
                </p>
              )}
            </div>
          ))}
          <AddButton label={t("common.add")} onClick={() => antArray.append({ cond: "", year: "" })} />
        </div>
      </Field>

      <Field label={t("patients.medInfo.antFamily")}>
        <div className="flex flex-col gap-2">
          {familyArray.fields.map((row, i) => (
            <div key={row.id} className="flex flex-col gap-1">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Controller
                  control={control}
                  name={`family.${i}.rel`}
                  render={({ field }) => (
                    <CreatableCombobox
                      className="sm:w-40 sm:shrink-0"
                      value={field.value}
                      onChange={field.onChange}
                      options={relationOptions}
                      placeholder={t("patients.medInfo.relPh")}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name={`family.${i}.cond`}
                  render={({ field }) => (
                    <CreatableCombobox
                      className="flex-1"
                      value={field.value}
                      onChange={field.onChange}
                      options={conditionOptions}
                      placeholder={t("patients.medInfo.condPh")}
                    />
                  )}
                />
                <RemoveButton onClick={() => familyArray.remove(i)} />
              </div>
              {(errors.family?.[i]?.rel || errors.family?.[i]?.cond) && (
                <p className="text-xs text-destructive">
                  {errorText(errors.family[i]?.rel?.message, { max: "60" }) ??
                    errorText(errors.family[i]?.cond?.message, { max: String(CONDITION_MAX_LENGTH) })}
                </p>
              )}
            </div>
          ))}
          <AddButton label={t("common.add")} onClick={() => familyArray.append({ rel: "", cond: "" })} />
        </div>
      </Field>

      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={cancel}>
          {t("common.cancel")}
        </Button>
        <Button type="submit">{t("common.save")}</Button>
      </div>
    </form>
  )
}

function Row({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="flex flex-col gap-1 border-b border-border/70 py-2.5 last:border-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium text-foreground sm:text-right">{children}</dd>
    </div>
  )
}

function Field({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="mb-4 last:mb-0">
      <div className="mb-1.5 text-xs font-semibold tracking-wide text-primary uppercase">{label}</div>
      {children}
    </div>
  )
}

function Muted({ children }: Readonly<{ children: React.ReactNode }>) {
  return <span className="text-muted-foreground">{children}</span>
}

function RemoveButton({ onClick }: Readonly<{ onClick: () => void }>) {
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

function AddButton({ label, onClick }: Readonly<{ label: string; onClick: () => void }>) {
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
