"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { ArrowLeft, FileText, Printer, Share2 } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import { PATIENTS } from "@/lib/mock-data/patients"
import type { ConsultationDraft } from "@/lib/types"
import { initialsFromName } from "@/lib/patient-utils"
import { Topbar } from "@/components/doctor/topbar"
import { AllergySafetyBanner } from "@/components/doctor/safety-banner"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { NoteEditor } from "@/components/doctor/consultation/note-editor"
import { PrescriptionEditor } from "@/components/doctor/consultation/prescription-editor"
import { DocumentPreview } from "@/components/doctor/consultation/document-preview"

function emptyDraft(motif: string): ConsultationDraft {
  return {
    note: { motif, exam: "", diags: [], cat: "" },
    vitals: { temp: "", ta: "", pouls: "", spo2: "", poids: "" },
    rx: [{ med: "", poso: "", duree: "" }],
    labo: [],
    img: [],
    ref: [],
  }
}

function ConsultationInner() {
  const { t } = useLocale()
  const searchParams = useSearchParams()

  const patientName = searchParams.get("patient") ?? "Mariam Diallo"
  const motif = searchParams.get("motif") ?? "Consultation générale"
  const fromRecords = searchParams.get("from") === "records"

  const patientRecord = PATIENTS.find((p) => p.name === patientName)

  const [tab, setTab] = React.useState<"note" | "presc">("note")
  const [draft, setDraft] = React.useState<ConsultationDraft>(() => emptyDraft(motif))
  const [previewOpen, setPreviewOpen] = React.useState(false)

  const backHref = fromRecords ? `/patients?patient=${encodeURIComponent(patientName)}` : "/planning"
  const backLabel = fromRecords ? t("consultation.backRecords") : t("consultation.back")

  const share = () => {
    toast.success(tab === "note" ? t("consultation.shareNoteToast") : t("consultation.sharePrescToast"))
  }

  return (
    <div className="flex min-h-svh flex-col">
      <Topbar
        title={t("consultation.pageTitle")}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={backHref} aria-label={backLabel}>
              <ArrowLeft /> <span className="hidden sm:inline">{backLabel}</span>
            </Link>
          </Button>
        }
      />
      <div className="mx-auto min-h-0 w-full max-w-content flex-1 p-4 pb-24 sm:p-6 lg:pb-6">
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-border bg-card p-3.5 shadow-xs">
          <Avatar className="size-11">
            <AvatarFallback className="bg-primary text-sm font-bold text-primary-foreground">
              {initialsFromName(patientName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold text-foreground">{patientName}</div>
            <div className="truncate text-sm text-muted-foreground">{motif}</div>
          </div>
        </div>

        {patientRecord && patientRecord.allergies.length > 0 && (
          <AllergySafetyBanner allergies={patientRecord.allergies} className="mb-4" />
        )}

        <Tabs value={tab} onValueChange={(v) => setTab(v as "note" | "presc")}>
          <TabsList className="mb-4">
            <TabsTrigger value="note">{t("consultation.tabNote")}</TabsTrigger>
            <TabsTrigger value="presc">{t("consultation.tabPresc")}</TabsTrigger>
          </TabsList>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-card shadow-xs">
              <ScrollArea className="max-h-[62svh] lg:max-h-none">
                <div className="p-5">
                  <TabsContent value="note" className="mt-0">
                    <NoteEditor draft={draft} onChange={setDraft} />
                  </TabsContent>
                  <TabsContent value="presc" className="mt-0">
                    <PrescriptionEditor draft={draft} onChange={setDraft} />
                  </TabsContent>
                </div>
              </ScrollArea>
            </div>

            <div className="hidden lg:sticky lg:top-14 lg:block">
              <DocumentPreview patientName={patientName} tab={tab} draft={draft} />
              <div className="mt-3 flex justify-end gap-2 print:hidden">
                <Button variant="outline" onClick={() => window.print()}>
                  <Printer /> {t("common.print")}
                </Button>
                <Button onClick={share}>
                  <Share2 /> {t("common.share")}
                </Button>
              </div>
            </div>
          </div>
        </Tabs>
      </div>

      {/* Below lg the preview lives behind a floating button so checking the live
          document never costs scrolling back past the whole form. */}
      <Button
        className="fixed right-5 bottom-5 z-30 shadow-lg lg:hidden"
        onClick={() => setPreviewOpen(true)}
      >
        <FileText /> {t("consultation.previewBtn")}
      </Button>
      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent side="bottom" className="h-[88svh] gap-0 p-0 lg:hidden">
          <SheetHeader className="border-b border-border pb-3">
            <SheetTitle>{t("consultation.previewSheetTitle")}</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <DocumentPreview patientName={patientName} tab={tab} draft={draft} />
          </div>
          <div className="flex justify-end gap-2 border-t border-border p-4 print:hidden">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer /> {t("common.print")}
            </Button>
            <Button onClick={share}>
              <Share2 /> {t("common.share")}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

export default function ConsultationPage() {
  return (
    <React.Suspense fallback={null}>
      <ConsultationInner />
    </React.Suspense>
  )
}
