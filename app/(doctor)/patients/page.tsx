"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { useLocale } from "@/lib/i18n/provider"
import { usePatients } from "@/lib/data/patients"
import type { Patient, PatientDocument } from "@/lib/types"
import { Topbar } from "@/components/doctor/topbar"
import { PatientList } from "@/components/doctor/patients/patient-list"
import { PatientRecord } from "@/components/doctor/patients/patient-record"
import { NewPatientDialog } from "@/components/doctor/patients/new-patient-dialog"

function PatientsPageInner() {
  const { t } = useLocale()
  const searchParams = useSearchParams()
  const initialPatients = usePatients()
  const [patients, setPatients] = React.useState<Patient[]>(() => [...initialPatients])
  const [search, setSearch] = React.useState("")
  const deepLinked = searchParams.get("patient") !== null
  const [selectedId, setSelectedId] = React.useState<string | null>(() => {
    const name = searchParams.get("patient")
    const found = name ? initialPatients.find((p) => p.name === decodeURIComponent(name)) : undefined
    return (found ?? initialPatients[0])?.id ?? null
  })
  // On narrow viewports the list and record are two panes, not a stacked column —
  // this tracks which one is showing (both always render on lg+).
  const [mobilePane, setMobilePane] = React.useState<"list" | "record">(deepLinked ? "record" : "list")

  const selected = patients.find((p) => p.id === selectedId) ?? null

  const updatePatient = (id: string, patch: Partial<Patient>) => {
    setPatients((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))
    toast.success(t("patients.savedToast"))
  }

  const updateDoc = (id: string, index: number, patch: Partial<PatientDocument>) => {
    setPatients((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p
        const docs = p.docs.map((d, i) => (i === index ? { ...d, ...patch } : d))
        return { ...p, docs }
      })
    )
    toast.success(patch.st === "validated" ? t("patients.docValidateToast") : t("patients.docRefuseToast"))
  }

  const createPatient = (patient: Patient) => {
    setPatients((prev) => [patient, ...prev])
    setSelectedId(patient.id)
    toast.success(t("patients.newPatientDialog.toast"))
  }

  return (
    <div className="flex min-h-svh flex-col">
      <Topbar title={t("patients.pageTitle")} action={<NewPatientDialog onCreate={createPatient} />} />
      <div className="mx-auto min-h-0 w-full max-w-content flex-1 p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-4 lg:h-[calc(100svh-8rem)] lg:grid-cols-[320px_1fr] lg:items-start">
          <div className={cn("min-h-0", mobilePane === "record" && "hidden lg:block")}>
            <PatientList
              patients={patients}
              selectedId={selectedId}
              onSelect={(id) => {
                setSelectedId(id)
                setMobilePane("record")
              }}
              search={search}
              onSearchChange={setSearch}
            />
          </div>
          <div className={cn("min-h-0", mobilePane === "list" && "hidden lg:block")}>
            {selected ? (
              <PatientRecord
                patient={selected}
                onBack={() => setMobilePane("list")}
                onUpdate={(patch) => updatePatient(selected.id, patch)}
                onUpdateDoc={(index, patch) => updateDoc(selected.id, index, patch)}
              />
            ) : (
              <div className="flex min-h-[40svh] items-center justify-center rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground lg:h-full lg:min-h-0">
                {t("patients.emptySelection")}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function PatientsPage() {
  return (
    <React.Suspense fallback={null}>
      <PatientsPageInner />
    </React.Suspense>
  )
}
