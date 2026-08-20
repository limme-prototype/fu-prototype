"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft, NotebookPen } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import type { Patient, PatientDocument } from "@/lib/types"
import { ageOf } from "@/lib/patient-utils"
import { serializeConsultationParams } from "@/lib/params/consultation-params"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AllergySafetyBanner } from "@/components/doctor/safety-banner"
import { HistoryTab } from "@/components/doctor/patients/history-tab"
import { PersonalInfoTab } from "@/components/doctor/patients/personal-info-tab"
import { MedicalInfoTab } from "@/components/doctor/patients/medical-info-tab"
import { DocumentsTab } from "@/components/doctor/patients/documents-tab"

type RecordTab = "history" | "perso" | "med" | "docs"

export function PatientRecord({
  patient,
  onBack,
  onUpdate,
  onUpdateDoc,
}: Readonly<{
  patient: Patient
  onBack?: () => void
  onUpdate: (patch: Partial<Patient>) => void
  onUpdateDoc: (index: number, patch: Partial<PatientDocument>) => void
}>) {
  const { t } = useLocale()
  const age = ageOf(patient)
  const pending = patient.docs.filter((d) => d.st === "pending").length
  const [tab, setTab] = React.useState<RecordTab>("history")

  const tabOptions: { value: RecordTab; label: string; count: number | null }[] = [
    { value: "history", label: t("patients.tabHistory"), count: patient.consults.length || null },
    { value: "perso", label: t("patients.tabPersonal"), count: null },
    { value: "med", label: t("patients.tabMedical"), count: null },
    { value: "docs", label: t("patients.tabDocuments"), count: pending > 0 ? pending : patient.docs.length || null },
  ]

  return (
    <div className="flex min-h-0 flex-col rounded-xl border border-border bg-card shadow-xs lg:h-full lg:overflow-hidden">
      <div className="flex flex-wrap items-center gap-4 border-b border-border p-5">
        {onBack && (
          <Button variant="ghost" size="icon-sm" className="-ml-1 shrink-0 lg:hidden" onClick={onBack} aria-label={t("patients.backToList")}>
            <ArrowLeft />
          </Button>
        )}
        <Avatar className="size-13">
          <AvatarFallback className="bg-primary text-lg font-bold text-primary-foreground">{patient.ini}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="truncate text-lg font-bold text-foreground">{patient.name}</div>
          <div className="text-sm break-words text-muted-foreground">
            {age !== null ? `${age} ${t("common.years")} · ` : ""}
            {t(`patients.perso.sex${patient.sex === "F" ? "Female" : "Male"}`)}
            {patient.phone ? ` · ${patient.phone}` : ""}
          </div>
        </div>
        <Button asChild>
          <Link
            href={serializeConsultationParams("/patients/consultation", { patient: patient.name, from: "records" })}
            aria-label={t("patients.documentConsult")}
          >
            <NotebookPen /> <span className="hidden sm:inline">{t("patients.documentConsult")}</span>
          </Link>
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <AllergySafetyBanner allergies={patient.allergies} className="mb-4 lg:sticky lg:top-0 lg:z-10" />

        <Tabs value={tab} onValueChange={(v) => setTab(v as RecordTab)}>
          <div className="sm:hidden">
            <Select value={tab} onValueChange={(v) => setTab(v as RecordTab)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {tabOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                    {opt.count != null ? ` (${opt.count})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <TabsList className="hidden sm:inline-flex">
            <TabsTrigger value="history">
              {t("patients.tabHistory")}
              {patient.consults.length > 0 && <CountBadge n={patient.consults.length} />}
            </TabsTrigger>
            <TabsTrigger value="perso">{t("patients.tabPersonal")}</TabsTrigger>
            <TabsTrigger value="med">{t("patients.tabMedical")}</TabsTrigger>
            <TabsTrigger value="docs">
              {t("patients.tabDocuments")}
              {pending > 0 ? (
                <Badge className="ml-1 border-warning/30 bg-warning-bg text-warning" variant="outline">
                  {pending}
                </Badge>
              ) : (
                patient.docs.length > 0 && <CountBadge n={patient.docs.length} />
              )}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="history" className="pt-4">
            <HistoryTab patient={patient} />
          </TabsContent>
          <TabsContent value="perso" className="pt-4">
            <PersonalInfoTab patient={patient} onSave={onUpdate} />
          </TabsContent>
          <TabsContent value="med" className="pt-4">
            <MedicalInfoTab patient={patient} onSave={onUpdate} />
          </TabsContent>
          <TabsContent value="docs" className="pt-4">
            <DocumentsTab patient={patient} onUpdateDoc={onUpdateDoc} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function CountBadge({ n }: Readonly<{ n: number }>) {
  return (
    <Badge variant="outline" className="ml-1 bg-muted text-muted-foreground">
      {n}
    </Badge>
  )
}
