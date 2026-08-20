"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { UserPlus } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import type { Patient } from "@/lib/types"
import {
  newPatientSchema,
  PATIENT_EMAIL_MAX_LENGTH,
  PATIENT_NAME_MAX_LENGTH,
  type NewPatientFormValues,
} from "@/lib/schemas/patient-contact"
import { Button } from "@/components/ui/button"
import { SelectItem } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { RhfTextField } from "@/components/doctor/forms/rhf-text-field"
import { RhfSelectField } from "@/components/doctor/forms/rhf-select-field"
import { RhfPhoneField } from "@/components/doctor/forms/rhf-phone-field"

const DEFAULT_VALUES: NewPatientFormValues = {
  firstName: "",
  lastName: "",
  sex: "F",
  dob: "",
  phoneCc: "+221",
  phoneLocal: "",
  email: "",
}

export function NewPatientDialog({ onCreate }: Readonly<{ onCreate: (patient: Patient) => void }>) {
  const { t } = useLocale()
  const [open, setOpen] = React.useState(false)

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewPatientFormValues>({
    resolver: zodResolver(newPatientSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const errorText = (key?: string, vars?: Record<string, string>) =>
    key ? t(`patients.newPatientDialog.${key}`, vars) : undefined

  const onSubmit = handleSubmit((values) => {
    const firstName = values.firstName.trim()
    const lastName = values.lastName.trim()
    const name = `${firstName} ${lastName}`.trim()
    const ini = ((firstName[0] ?? "") + (lastName[0] ?? "")).toUpperCase()
    const patient: Patient = {
      id: "p-" + crypto.randomUUID(),
      ini,
      firstName,
      lastName,
      name,
      email: values.email || undefined,
      sex: values.sex,
      dob: values.dob || undefined,
      manual: true,
      last: "",
      lastMotif: "",
      phone: values.phoneLocal ? `${values.phoneCc} ${values.phoneLocal}` : undefined,
      allergies: [],
      ant: [],
      family: [],
      consults: [],
      docs: [],
    }
    onCreate(patient)
    setOpen(false)
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) reset(DEFAULT_VALUES)
      }}
    >
      <DialogTrigger asChild>
        <Button aria-label={t("patients.newPatient")}>
          <UserPlus /> <span className="hidden sm:inline">{t("patients.newPatient")}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("patients.newPatientDialog.title")}</DialogTitle>
          <DialogDescription className="sr-only">{t("patients.newPatientDialog.title")}</DialogDescription>
        </DialogHeader>
        <form className="grid grid-cols-2 gap-3" onSubmit={onSubmit}>
          <RhfTextField
            label={t("patients.newPatientDialog.firstName")}
            registration={register("firstName")}
            error={errorText(errors.firstName?.message, { max: String(PATIENT_NAME_MAX_LENGTH) })}
            maxLength={PATIENT_NAME_MAX_LENGTH}
          />
          <RhfTextField
            label={t("patients.newPatientDialog.lastName")}
            registration={register("lastName")}
            error={errorText(errors.lastName?.message, { max: String(PATIENT_NAME_MAX_LENGTH) })}
            maxLength={PATIENT_NAME_MAX_LENGTH}
          />
          <RhfSelectField control={control} name="sex" label={t("patients.newPatientDialog.sex")}>
            <SelectItem value="F">{t("patients.perso.sexFemale")}</SelectItem>
            <SelectItem value="M">{t("patients.perso.sexMale")}</SelectItem>
          </RhfSelectField>
          <RhfTextField
            label={t("patients.newPatientDialog.dob")}
            registration={register("dob")}
            error={errorText(errors.dob?.message)}
            type="date"
          />
          <div className="col-span-2">
            <RhfPhoneField
              control={control}
              ccName="phoneCc"
              localName="phoneLocal"
              label={t("patients.newPatientDialog.phone")}
              placeholder="77 123 45 67"
              error={errorText(errors.phoneLocal?.message)}
            />
          </div>
          <RhfTextField
            className="col-span-2"
            label={t("patients.newPatientDialog.email")}
            registration={register("email")}
            error={errorText(errors.email?.message, { max: String(PATIENT_EMAIL_MAX_LENGTH) })}
            type="email"
            maxLength={PATIENT_EMAIL_MAX_LENGTH}
          />
          <p className="col-span-2 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
            {t("patients.newPatientDialog.manualNote")}
          </p>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button onClick={onSubmit}>{t("patients.newPatientDialog.submit")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
