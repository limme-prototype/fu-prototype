"use client"

import * as React from "react"
import { UserPlus } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import type { Patient, Sex } from "@/lib/types"
import { ageFromDob } from "@/lib/patient-utils"
import { PHONE_CODES } from "@/lib/mock-data/phone-codes"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type Errors = Partial<Record<"firstName" | "lastName" | "dob" | "email" | "phone", string>>

export function NewPatientDialog({ onCreate }: { onCreate: (patient: Patient) => void }) {
  const { t } = useLocale()
  const [open, setOpen] = React.useState(false)
  const [firstName, setFirstName] = React.useState("")
  const [lastName, setLastName] = React.useState("")
  const [sex, setSex] = React.useState<Sex>("F")
  const [dob, setDob] = React.useState("")
  const [cc, setCc] = React.useState("+221")
  const [phone, setPhone] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [errors, setErrors] = React.useState<Errors>({})

  const reset = () => {
    setFirstName("")
    setLastName("")
    setSex("F")
    setDob("")
    setCc("+221")
    setPhone("")
    setEmail("")
    setErrors({})
  }

  const submit = () => {
    const next: Errors = {}
    if (!firstName.trim()) next.firstName = t("patients.newPatientDialog.errRequired")
    if (!lastName.trim()) next.lastName = t("patients.newPatientDialog.errRequired")
    if (dob && (new Date(dob + "T00:00:00") > new Date() || ageFromDob(dob) === null)) next.dob = t("patients.newPatientDialog.errDob")
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t("patients.newPatientDialog.errEmail")
    if (phone) {
      const codeInfo = PHONE_CODES.find((c) => c.dial === cc)
      const digits = phone.replace(/\D/g, "")
      if (codeInfo ? digits.length !== codeInfo.len : digits.length < 6) next.phone = t("patients.newPatientDialog.errPhone")
    }
    setErrors(next)
    if (Object.keys(next).length) return

    const name = `${firstName.trim()} ${lastName.trim()}`.trim()
    const ini = ((firstName[0] ?? "") + (lastName[0] ?? "")).toUpperCase()
    const patient: Patient = {
      id: "p" + Date.now(),
      ini,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      name,
      email,
      sex,
      dob,
      manual: true,
      last: "",
      lastMotif: "",
      next: "",
      nextMotif: "",
      phone: phone ? `${cc} ${phone}` : "",
      blood: "",
      allergies: [],
      ant: [],
      family: [],
      consults: [],
      docs: [],
    }
    onCreate(patient)
    setOpen(false)
    reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) reset()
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
        <form
          className="grid grid-cols-2 gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="np-first">{t("patients.newPatientDialog.firstName")}</Label>
            <Input id="np-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} aria-invalid={!!errors.firstName} />
            {errors.firstName && <p className="text-xs text-destructive">{errors.firstName}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="np-last">{t("patients.newPatientDialog.lastName")}</Label>
            <Input id="np-last" value={lastName} onChange={(e) => setLastName(e.target.value)} aria-invalid={!!errors.lastName} />
            {errors.lastName && <p className="text-xs text-destructive">{errors.lastName}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{t("patients.newPatientDialog.sex")}</Label>
            <Select value={sex} onValueChange={(v: Sex) => setSex(v)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="F">{t("patients.perso.sexFemale")}</SelectItem>
                <SelectItem value="M">{t("patients.perso.sexMale")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="np-dob">{t("patients.newPatientDialog.dob")}</Label>
            <Input id="np-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} aria-invalid={!!errors.dob} />
            {errors.dob && <p className="text-xs text-destructive">{errors.dob}</p>}
          </div>
          <div className="col-span-2 flex flex-col gap-1.5">
            <Label htmlFor="np-phone">{t("patients.newPatientDialog.phone")}</Label>
            <div className="flex gap-2">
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
              <Input id="np-phone" type="tel" placeholder="77 123 45 67" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!errors.phone} />
            </div>
            {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
          </div>
          <div className="col-span-2 flex flex-col gap-1.5">
            <Label htmlFor="np-email">{t("patients.newPatientDialog.email")}</Label>
            <Input id="np-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} />
            {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
          </div>
          <p className="col-span-2 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
            {t("patients.newPatientDialog.manualNote")}
          </p>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button onClick={submit}>{t("patients.newPatientDialog.submit")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
