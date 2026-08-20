"use client"

import Link from "next/link"
import { FileText, FolderOpen, Home } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import type { Appointment, Patient } from "@/lib/types"
import { appointmentRef } from "@/lib/data/appointments"
import { serializeConsultationParams } from "@/lib/params/consultation-params"
import { formatWeekdayLong, initialsFromName } from "@/lib/patient-utils"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { AllergySafetyBanner } from "@/components/doctor/safety-banner"

export function AppointmentDetailSheet({
  appointment,
  patient,
  open,
  onOpenChange,
}: Readonly<{
  appointment: Appointment | null
  patient: Patient | null
  open: boolean
  onOpenChange: (open: boolean) => void
}>) {
  const { t, locale } = useLocale()
  if (!appointment || !patient) return null

  const durationMin =
    (Number(appointment.end.slice(0, 2)) * 60 + Number(appointment.end.slice(3, 5))) -
    (Number(appointment.start.slice(0, 2)) * 60 + Number(appointment.start.slice(3, 5)))

  const documentHref = serializeConsultationParams("/patients/consultation", {
    patient: patient.name,
    motif: appointment.motif,
    date: appointment.date,
    time: appointment.start,
    rdvId: appointmentRef(appointment),
  })

  const recordHref = `/patients?patient=${encodeURIComponent(patient.name)}`

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader className="border-b border-border pb-3">
          <SheetTitle>{t("planning.detailTitle")}</SheetTitle>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
          <div className="flex items-center gap-3">
            <Avatar className="size-11">
              <AvatarFallback className="bg-primary text-sm font-bold text-primary-foreground">
                {initialsFromName(patient.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-foreground">{patient.name}</div>
              <div className="truncate text-sm text-muted-foreground">{appointment.motif}</div>
            </div>
            {appointment.nature === "domicile" && (
              <Badge variant="outline" className="shrink-0 gap-1 border-accent/30 bg-accent/10 text-accent">
                <Home className="size-3" aria-hidden />
                {t("planning.homeVisit")}
              </Badge>
            )}
          </div>

          {patient.allergies.length > 0 && <AllergySafetyBanner allergies={patient.allergies} />}

          <dl className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t("planning.when")}</dt>
              <dd className="text-right font-medium text-foreground">
                {formatWeekdayLong(appointment.date, locale)} · {appointment.start} → {appointment.end}{" "}
                <span className="text-muted-foreground">({durationMin} {t("planning.min")})</span>
              </dd>
            </div>
          </dl>

          {appointment.note && (
            <div>
              <div className="mb-1.5 text-xs font-semibold text-muted-foreground">{t("planning.note")}</div>
              <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm whitespace-pre-line text-foreground">
                {appointment.note}
              </p>
            </div>
          )}

          <div className="mt-auto flex flex-col gap-2 pt-2">
            <Button asChild>
              <Link href={documentHref}>
                <FileText /> {t("planning.documentBtn")}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={recordHref}>
                <FolderOpen /> {t("planning.viewRecordBtn")}
              </Link>
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
