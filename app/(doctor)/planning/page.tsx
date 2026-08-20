"use client"

import * as React from "react"

import { useLocale } from "@/lib/i18n/provider"
import { usePatients } from "@/lib/data/patients"
import { useAppointments } from "@/lib/data/appointments"
import { Topbar } from "@/components/doctor/topbar"
import { AppointmentList } from "@/components/doctor/planning/appointment-list"
import { AppointmentDetailSheet } from "@/components/doctor/planning/appointment-detail-sheet"

export default function PlanningPage() {
  const { t } = useLocale()
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const patients = usePatients()
  const appointments = useAppointments()

  const selected = appointments.find((a) => a.id === selectedId) ?? null
  const selectedPatient = selected ? (patients.find((p) => p.id === selected.patientId) ?? null) : null

  return (
    <div className="flex min-h-svh flex-col">
      <Topbar title={t("planning.pageTitle")} />
      <div className="mx-auto w-full max-w-content flex-1 p-4 sm:p-6">
        <AppointmentList appointments={appointments} patients={patients} onSelect={setSelectedId} />
      </div>
      <AppointmentDetailSheet
        appointment={selected}
        patient={selectedPatient}
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null)
        }}
      />
    </div>
  )
}
