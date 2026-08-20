"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Pen, Lock, ShieldCheck, UserPen } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import type { Patient } from "@/lib/types"
import { ageOf, formatDateLong } from "@/lib/patient-utils"
import { splitPhone } from "@/lib/mock-data/phone-codes"
import { personalInfoSchema, PATIENT_EMAIL_MAX_LENGTH, type PersonalInfoFormValues } from "@/lib/schemas/patient-contact"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SelectItem } from "@/components/ui/select"
import { RhfTextField } from "@/components/doctor/forms/rhf-text-field"
import { RhfSelectField } from "@/components/doctor/forms/rhf-select-field"
import { RhfPhoneField } from "@/components/doctor/forms/rhf-phone-field"

export function PersonalInfoTab({
  patient,
  onSave,
}: Readonly<{
  patient: Patient
  onSave: (patch: Partial<Patient>) => void
}>) {
  const { t, locale } = useLocale()
  const [editing, setEditing] = React.useState(false)

  if (editing && patient.manual) {
    return <PersonalInfoEdit patient={patient} onCancel={() => setEditing(false)} onSave={(patch) => { onSave(patch); setEditing(false) }} />
  }

  const age = ageOf(patient)

  return (
    <div>
      <div className="mb-3 flex items-center justify-between border-b border-border pb-3">
        <h3 className="text-xs font-bold tracking-wide text-primary uppercase">{t("patients.perso.title")}</h3>
        {patient.manual ? (
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            <Pen /> {t("common.edit")}
          </Button>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3" /> {t("patients.perso.managedByPatient")}
          </span>
        )}
      </div>

      <h4 className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("patients.perso.contact")}</h4>
      <dl className="mb-4 flex flex-col text-sm">
        <Row label={t("patients.perso.phone")}>
          {patient.phone ? (
            <a className="font-medium text-accent hover:underline" href={`tel:${patient.phone.replace(/[^\d+]/g, "")}`}>
              {patient.phone}
            </a>
          ) : (
            <Muted>{t("common.empty")}</Muted>
          )}
        </Row>
        <Row label={t("patients.perso.email")}>
          {patient.email ? (
            <a className="font-medium text-accent hover:underline" href={`mailto:${patient.email}`}>
              {patient.email}
            </a>
          ) : (
            <Muted>{t("common.empty")}</Muted>
          )}
        </Row>
      </dl>

      <h4 className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("patients.perso.identity")}</h4>
      <dl className="flex flex-col text-sm">
        <Row label={t("patients.perso.dob")}>{patient.dob ? formatDateLong(patient.dob, locale) : <Muted>{t("common.empty")}</Muted>}</Row>
        <Row label={t("patients.perso.age")}>{age !== null ? `${age} ${t("common.years")}` : <Muted>{t("common.empty")}</Muted>}</Row>
        <Row label={t("patients.perso.sex")}>{t(`patients.perso.sex${patient.sex === "F" ? "Female" : "Male"}`)}</Row>
        <Row label={t("patients.perso.accountStatus")}>
          {patient.manual ? (
            <Badge variant="outline" className="gap-1.5">
              <UserPen className="size-3" /> {t("patients.perso.manualBadge")}
            </Badge>
          ) : (
            <Badge variant="outline" className="gap-1.5 border-accent/30 bg-accent/10 text-accent">
              <ShieldCheck className="size-3" /> {t("patients.perso.fueniAccount")}
            </Badge>
          )}
        </Row>
      </dl>
    </div>
  )
}

function PersonalInfoEdit({
  patient,
  onCancel,
  onSave,
}: Readonly<{
  patient: Patient
  onCancel: () => void
  onSave: (patch: Partial<Patient>) => void
}>) {
  const { t } = useLocale()
  const initialPhone = splitPhone(patient.phone ?? "")

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PersonalInfoFormValues>({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: {
      phoneCc: initialPhone.cc,
      phoneLocal: initialPhone.local,
      email: patient.email ?? "",
      dob: patient.dob ?? "",
      sex: patient.sex,
    },
  })

  const errorText = (key?: string, vars?: Record<string, string>) =>
    key ? t(`patients.newPatientDialog.${key}`, vars) : undefined

  const onSubmit = handleSubmit((values) => {
    onSave({
      phone: values.phoneLocal ? `${values.phoneCc} ${values.phoneLocal}` : undefined,
      email: values.email || undefined,
      dob: values.dob || undefined,
      sex: values.sex,
    })
  })

  return (
    <form onSubmit={onSubmit} className="flex max-w-md flex-col gap-4">
      <h3 className="border-b border-border pb-3 text-xs font-bold tracking-wide text-primary uppercase">
        {t("patients.perso.title")}
      </h3>

      <RhfPhoneField
        control={control}
        ccName="phoneCc"
        localName="phoneLocal"
        label={t("patients.perso.phone")}
        error={errorText(errors.phoneLocal?.message)}
      />

      <RhfTextField
        label={t("patients.perso.email")}
        registration={register("email")}
        error={errorText(errors.email?.message, { max: String(PATIENT_EMAIL_MAX_LENGTH) })}
        type="email"
        maxLength={PATIENT_EMAIL_MAX_LENGTH}
      />

      <RhfTextField
        className="max-w-56"
        label={t("patients.perso.dob")}
        registration={register("dob")}
        error={errorText(errors.dob?.message)}
        type="date"
      />

      <RhfSelectField
        control={control}
        name="sex"
        label={t("patients.perso.sex")}
        triggerClassName="max-w-56"
      >
        <SelectItem value="F">{t("patients.perso.sexFemale")}</SelectItem>
        <SelectItem value="M">{t("patients.perso.sexMale")}</SelectItem>
      </RhfSelectField>

      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
        <Button type="submit">{t("common.save")}</Button>
      </div>
    </form>
  )
}

function Row({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border/70 py-2 last:border-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium break-words text-foreground sm:text-right">{children}</dd>
    </div>
  )
}

function Muted({ children }: Readonly<{ children: React.ReactNode }>) {
  return <span className="text-muted-foreground">{children}</span>
}
