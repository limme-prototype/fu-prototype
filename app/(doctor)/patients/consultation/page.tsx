"use client"

import * as React from "react"
import Link from "next/link"
import { useQueryStates } from "nuqs"
import { toast } from "sonner"
import { ArrowLeft, FileText, Printer, Share2, UserRoundX } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import { getPatientByName } from "@/lib/data/patients"
import { consultationParamsParsers } from "@/lib/params/consultation-params"
import type { ConsultationDraft, Patient } from "@/lib/types"
import { formatDateLong, initialsFromName } from "@/lib/patient-utils"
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
import { consultationDraftKey, useConsultationDraftStore } from "@/lib/stores/consultation-draft-store"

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

type ConsultationParams = {
  patient: Patient
  motif: string
  fromRecords: boolean
  rdvDate: string | null
  rdvTime: string | null
  rdvId: string | null
  linkedRdv: boolean
}

/**
 * Every field here is untrusted input from a URL — this link can be typed by hand,
 * bookmarked stale, or shared. `?patient=` used to silently fall back to a hardcoded
 * demo name when missing or unrecognized, which produced a plausible-looking page for
 * garbage input instead of failing loudly. Now: unknown patient, or a partially/wrongly
 * formed appointment reference (date/time/rdvId), resolves to null and the page renders
 * an explicit not-found state instead of guessing.
 *
 * Date/time format validation itself lives in the nuqs parsers
 * (`lib/params/consultation-params.ts`) — a malformed `date`/`time` value has already
 * collapsed to `null` by the time it reaches here, so this function only has to check
 * the *combination* (an appointment reference needs all three of date/time/rdvId, not
 * just some of them).
 */
function resolveConsultationParams(raw: {
  patient: string | null
  motif: string | null
  from: string | null
  date: string | null
  time: string | null
  rdvId: string | null
}): ConsultationParams | null {
  const patientParam = raw.patient?.trim()
  if (!patientParam) return null
  const patient = getPatientByName(patientParam)
  if (!patient) return null

  const motif = raw.motif?.trim() || "Consultation générale"
  const fromRecords = raw.from === "records"
  const rdvId = raw.rdvId?.trim() || null

  // If the link claims to be tied to an appointment (any of date/time/rdvId present),
  // require all three — half-trusting a partial appointment reference is worse than
  // rejecting it outright.
  const claimsRdv = raw.date !== null || raw.time !== null || rdvId !== null
  if (claimsRdv && (!raw.date || !raw.time || !rdvId)) return null

  return {
    patient,
    motif,
    fromRecords,
    rdvDate: raw.date,
    rdvTime: raw.time,
    rdvId,
    linkedRdv: claimsRdv,
  }
}

function ConsultationNotFound() {
  const { t } = useLocale()
  return (
    <div className="flex min-h-svh flex-col">
      <Topbar title={t("consultation.pageTitle")} />
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <UserRoundX className="size-5" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">{t("consultation.notFoundTitle")}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{t("consultation.notFoundBody")}</p>
        <Button asChild variant="outline" className="mt-2">
          <Link href="/patients">{t("consultation.backToPatients")}</Link>
        </Button>
      </div>
    </div>
  )
}

function ConsultationContent({ params }: Readonly<{ params: ConsultationParams }>) {
  const { t, locale } = useLocale()
  const { patient, motif, fromRecords, rdvDate, rdvTime, rdvId, linkedRdv } = params

  const metaParts = [motif]
  if (linkedRdv && rdvDate) {
    metaParts.push(`${t("consultation.rdvOf")} ${formatDateLong(rdvDate, locale)}${rdvTime ? ` · ${rdvTime}` : ""}`)
  }
  if (rdvId) metaParts.push(`${t("consultation.rdvRef")} ${rdvId}`)
  const meta = metaParts.join(" · ")

  const [tab, setTab] = React.useState<"note" | "presc">("note")
  const [previewOpen, setPreviewOpen] = React.useState(false)

  const draftKey = consultationDraftKey(patient.name, rdvId)
  const storedDraft = useConsultationDraftStore((s) => s.drafts[draftKey])
  const setDraftInStore = useConsultationDraftStore((s) => s.setDraft)
  const draft = storedDraft ?? emptyDraft(motif)
  const setDraft = (next: ConsultationDraft) => setDraftInStore(draftKey, next)

  const backHref = fromRecords ? `/patients?patient=${encodeURIComponent(patient.name)}` : "/planning"
  const backLabel = fromRecords ? t("consultation.backRecords") : t("consultation.back")

  const share = () => {
    toast.success(tab === "note" ? t("consultation.shareNoteToast") : t("consultation.sharePrescToast"))
    // Deliberately NOT clearing the draft here: the note and the four prescription
    // types are independent documents sharable one at a time (see
    // docs/doctor-business-flow.md §3) — clearing on any single share would discard
    // in-progress content in the other tab.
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
              {initialsFromName(patient.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold text-foreground">{patient.name}</div>
            <div className="text-sm break-words text-muted-foreground">{meta}</div>
          </div>
        </div>

        {patient.allergies.length > 0 && <AllergySafetyBanner allergies={patient.allergies} className="mb-4" />}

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
              <DocumentPreview patientName={patient.name} tab={tab} draft={draft} />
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
            <DocumentPreview patientName={patient.name} tab={tab} draft={draft} />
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

function ConsultationInner() {
  const [rawParams] = useQueryStates(consultationParamsParsers)
  const params = resolveConsultationParams(rawParams)

  // Rehydrate the persisted draft store once, after mount, regardless of whether the
  // params turn out valid (see the store's `skipHydration` note — avoids an SSR/client
  // hydration mismatch). Always called so hook order never depends on validity.
  React.useEffect(() => {
    useConsultationDraftStore.persist.rehydrate()
  }, [])

  if (!params) return <ConsultationNotFound />
  return <ConsultationContent params={params} />
}

export default function ConsultationPage() {
  return (
    <React.Suspense fallback={null}>
      <ConsultationInner />
    </React.Suspense>
  )
}
