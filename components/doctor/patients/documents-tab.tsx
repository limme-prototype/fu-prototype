"use client"

import * as React from "react"
import { Check, Clock, Download, Eye, FileText, FlaskConical, Pill, ScanLine, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { useLocale } from "@/lib/i18n/provider"
import type { DocType, Patient, PatientDocument } from "@/lib/types"
import { formatDateShort } from "@/lib/patient-utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const DOC_ICON: Record<DocType, React.ComponentType<{ className?: string }>> = {
  rx: Pill,
  lab: FlaskConical,
  img: ScanLine,
  doc: FileText,
}

export function DocumentsTab({
  patient,
  onUpdateDoc,
}: Readonly<{
  patient: Patient
  onUpdateDoc: (index: number, patch: Partial<PatientDocument>) => void
}>) {
  const { t } = useLocale()
  const [refusingIndex, setRefusingIndex] = React.useState<number | null>(null)
  const [reason, setReason] = React.useState("")

  if (!patient.docs.length) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{t("patients.noDocs")}</p>
  }

  const groups: Record<"pending" | "validated" | "refused", { doc: PatientDocument; index: number }[]> = {
    pending: [],
    validated: [],
    refused: [],
  }
  patient.docs.forEach((doc, index) => {
    const key = doc.st === "pending" ? "pending" : doc.st === "refused" ? "refused" : "validated"
    groups[key].push({ doc, index })
  })

  const confirmRefuse = (index: number) => {
    onUpdateDoc(index, { st: "refused", motif: reason.trim() })
    setRefusingIndex(null)
    setReason("")
  }

  const renderDoc = (doc: PatientDocument, index: number, actionable: boolean) => {
    const Icon = DOC_ICON[doc.t]
    return (
      <div
        key={index}
        className={cn(
          "rounded-lg border p-3.5",
          doc.st === "pending" ? "border-warning/30 bg-warning-bg/40" : "border-border"
        )}
      >
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-background text-primary ring-1 ring-border">
            <Icon className="size-4" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="min-w-0 truncate text-sm font-medium text-foreground">{doc.n}</span>
              {doc.st === "validated" && (
                <Badge variant="outline" className="border-success/30 bg-success-bg text-success">
                  {t("patients.docStatus.validated")}
                </Badge>
              )}
              {doc.st === "refused" && (
                <Badge variant="outline" className="border-critical/30 bg-critical-bg text-critical">
                  {t("patients.docStatus.refused")}
                </Badge>
              )}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {doc.date ? formatDateShort(doc.date, "fr") + " · " : ""}
              {doc.by ? t("patients.docAuthor", { dr: doc.by }) + " · " + t("patients.docSharedByPatient") : t("patients.docFromPatient")}
              {doc.st === "refused" && doc.motif ? ` · ${t("patients.docMotif")} ${doc.motif}` : ""}
            </div>

            {actionable &&
              (refusingIndex === index ? (
                <div className="mt-3">
                  <Input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t("patients.docRefusePh")}
                    className="mb-2"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") confirmRefuse(index)
                    }}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" variant="destructive" onClick={() => confirmRefuse(index)}>
                      <X /> {t("patients.docRefuseConfirm")}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setRefusingIndex(null)}>
                      {t("patients.docRefuseCancel")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex gap-2">
                  <Button
                    size="sm"
                    className="bg-success text-white hover:bg-success/90"
                    onClick={() => onUpdateDoc(index, { st: "validated", motif: undefined })}
                  >
                    <Check /> {t("common.validate")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-critical/30 text-critical hover:bg-critical-bg"
                    onClick={() => {
                      setRefusingIndex(index)
                      setReason("")
                    }}
                  >
                    <X /> {t("common.refuse")}
                  </Button>
                </div>
              ))}
          </div>

          <div className="flex shrink-0 items-center gap-0.5 rounded-md border border-border/70 bg-background p-0.5">
            <Button variant="ghost" size="icon-sm" aria-label={t("common.view")}>
              <Eye />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={t("common.download")}>
              <Download />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {groups.pending.length > 0 && (
        <div>
          <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wide text-warning uppercase">
            <Clock className="size-3.5" /> {t("patients.docPending")} · {groups.pending.length}
          </h4>
          <div className="flex flex-col gap-2">{groups.pending.map((g) => renderDoc(g.doc, g.index, true))}</div>
        </div>
      )}
      {groups.validated.length > 0 && (
        <div>
          <h4 className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">{t("patients.docValidated")}</h4>
          <div className="flex flex-col gap-2">{groups.validated.map((g) => renderDoc(g.doc, g.index, false))}</div>
        </div>
      )}
      {groups.refused.length > 0 && (
        <div>
          <h4 className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">{t("patients.docRefused")}</h4>
          <div className="flex flex-col gap-2">{groups.refused.map((g) => renderDoc(g.doc, g.index, false))}</div>
        </div>
      )}
    </div>
  )
}
