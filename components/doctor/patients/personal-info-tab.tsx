"use client"

import * as React from "react"
import { Pen, Lock, ShieldCheck, UserPen } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import type { Patient, Sex } from "@/lib/types"
import { ageOf, formatDateLong } from "@/lib/patient-utils"
import { PHONE_CODES, splitPhone } from "@/lib/mock-data/phone-codes"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function PersonalInfoTab({
  patient,
  onSave,
}: {
  patient: Patient
  onSave: (patch: Partial<Patient>) => void
}) {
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
}: {
  patient: Patient
  onCancel: () => void
  onSave: (patch: Partial<Patient>) => void
}) {
  const { t } = useLocale()
  const initial = splitPhone(patient.phone)
  const [cc, setCc] = React.useState(initial.cc)
  const [local, setLocal] = React.useState(initial.local)
  const [email, setEmail] = React.useState(patient.email)
  const [dob, setDob] = React.useState(patient.dob ?? "")
  const [sex, setSex] = React.useState<Sex>(patient.sex)
  const [error, setError] = React.useState("")

  const save = () => {
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError(t("patients.newPatientDialog.errEmail"))
    if (dob && new Date(dob + "T00:00:00") > new Date()) return setError(t("patients.newPatientDialog.errDob"))
    if (local) {
      const codeInfo = PHONE_CODES.find((c) => c.dial === cc)
      const digits = local.replace(/\D/g, "")
      if (codeInfo ? digits.length !== codeInfo.len : digits.length < 6) return setError(t("patients.newPatientDialog.errPhone"))
    }
    onSave({ phone: local ? `${cc} ${local}` : "", email, dob, sex })
  }

  return (
    <div>
      <h3 className="mb-4 border-b border-border pb-3 text-xs font-bold tracking-wide text-primary uppercase">
        {t("patients.perso.title")}
      </h3>

      <FieldLabel>{t("patients.perso.phone")}</FieldLabel>
      <div className="mb-4 flex max-w-md gap-2">
        <Select value={cc} onValueChange={setCc}>
          <SelectTrigger className="w-28 shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PHONE_CODES.map((c) => (
              <SelectItem key={c.dial} value={c.dial}>
                {c.flag} {c.dial}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input value={local} onChange={(e) => setLocal(e.target.value)} type="tel" />
      </div>

      <FieldLabel>{t("patients.perso.email")}</FieldLabel>
      <Input className="mb-4 max-w-md" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />

      <FieldLabel>{t("patients.perso.dob")}</FieldLabel>
      <Input className="mb-4 max-w-56" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />

      <FieldLabel>{t("patients.perso.sex")}</FieldLabel>
      <Select value={sex} onValueChange={(v: Sex) => setSex(v)}>
        <SelectTrigger className="mb-2 max-w-56">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="F">{t("patients.perso.sexFemale")}</SelectItem>
          <SelectItem value="M">{t("patients.perso.sexMale")}</SelectItem>
        </SelectContent>
      </Select>

      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
        <Button onClick={save}>{t("common.save")}</Button>
      </div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border/70 py-2 last:border-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium break-words text-foreground sm:text-right">{children}</dd>
    </div>
  )
}

function Muted({ children }: { children: React.ReactNode }) {
  return <span className="text-muted-foreground">{children}</span>
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <div className="mb-1.5 text-xs font-semibold tracking-wide text-primary uppercase">{children}</div>
}
