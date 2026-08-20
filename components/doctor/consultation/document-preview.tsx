"use client"

import * as React from "react"
import { ShieldCheck } from "lucide-react"

import { cn } from "@/lib/utils"
import { useLocale } from "@/lib/i18n/provider"
import type { ConsultationDraft } from "@/lib/types"
import { DOCTOR } from "@/lib/mock-data/doctor"
import { formatDateLong } from "@/lib/patient-utils"

const TODAY = "2026-07-10"

function Empty({ children }: Readonly<{ children: React.ReactNode }>) {
  return <span className="text-muted-foreground/60 italic">{children}</span>
}

function Letterhead() {
  const { t } = useLocale()
  return (
    <div className="flex items-start justify-between gap-4 border-b-2 border-primary pb-3.5">
      <div>
        <div className="font-serif text-lg font-semibold text-primary">
          {DOCTOR.title} {DOCTOR.name}
        </div>
        <div className="mt-0.5 text-xs text-muted-foreground">
          {DOCTOR.spec} · {t("consultation.ordreNo")} <span className="font-mono">{DOCTOR.ordre}</span>
        </div>
        <div className="text-xs text-muted-foreground">{DOCTOR.ordreBody}</div>
      </div>
      <div className="shrink-0 text-right text-xs text-muted-foreground">
        <div className="flex items-center justify-end gap-1 font-medium text-accent">
          <ShieldCheck className="size-3.5" /> {t("consultation.verified")}
        </div>
        <div className="mt-0.5">
          {DOCTOR.city} · {formatDateLong(TODAY, "fr")}
        </div>
      </div>
    </div>
  )
}

function DocMeta({ patient }: Readonly<{ patient: string }>) {
  const { t } = useLocale()
  return (
    <div className="mt-4 mb-5 flex items-baseline justify-between text-sm">
      <div>
        <strong className="font-semibold text-foreground">{t("consultation.patient")}</strong>{" "}
        <span className="text-foreground">{patient}</span>
      </div>
      <div className="text-muted-foreground">{formatDateLong(TODAY, "fr")}</div>
    </div>
  )
}

function DocSignature() {
  const { t } = useLocale()
  return (
    <div className="mt-8 text-right">
      <div className="font-serif font-semibold text-foreground">
        {DOCTOR.title} {DOCTOR.name}
      </div>
      <div className="mt-6 border-t border-border pt-1.5 text-[0.68rem] text-muted-foreground/70">
        {t("consultation.generated")}
      </div>
    </div>
  )
}

function DocTitle({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="text-center font-serif text-base font-semibold tracking-wide text-foreground uppercase">{children}</div>
  )
}

function DocSection({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="mb-3.5">
      <div className="text-xs font-semibold tracking-wide text-primary uppercase">{label}</div>
      <div className="mt-0.5 text-sm whitespace-pre-line text-foreground">{children}</div>
    </div>
  )
}

export function DocumentPreview({
  patientName,
  tab,
  draft,
  className,
}: Readonly<{
  patientName: string
  tab: "note" | "presc"
  draft: ConsultationDraft
  className?: string
}>) {
  const { t } = useLocale()

  if (tab === "note") {
    const v = draft.vitals
    const vitalsParts = [
      v.temp && `T° ${v.temp} °C`,
      v.ta && `TA ${v.ta}`,
      v.pouls && `Pouls ${v.pouls} bpm`,
      v.spo2 && `SpO₂ ${v.spo2} %`,
      v.poids && `Poids ${v.poids} kg`,
    ].filter(Boolean) as string[]

    return (
      <div id="doc-preview" className={cn("rounded-lg border border-border bg-card p-8 shadow-sm", className)}>
        <Letterhead />
        <DocTitle>{t("consultation.docNote")}</DocTitle>
        <DocMeta patient={patientName} />
        <DocSection label={t("consultation.motif")}>
          {draft.note.motif.trim() ? draft.note.motif : <Empty>{t("common.empty")}</Empty>}
        </DocSection>
        <DocSection label={t("consultation.exam")}>
          {draft.note.exam.trim() ? draft.note.exam : <Empty>{t("common.empty")}</Empty>}
        </DocSection>
        {vitalsParts.length > 0 && <DocSection label={t("consultation.vitals")}>{vitalsParts.join(" · ")}</DocSection>}
        <DocSection label={t("consultation.diag")}>
          {draft.note.diags.length ? (
            <div className="flex flex-col gap-1">
              {draft.note.diags.map((d) => (
                <div key={d.code}>
                  <span className="font-mono font-semibold text-primary">{d.code}</span> — {d.label}
                </div>
              ))}
            </div>
          ) : (
            <Empty>{t("common.empty")}</Empty>
          )}
        </DocSection>
        <DocSection label={t("consultation.cat")}>
          {draft.note.cat.trim() ? draft.note.cat : <Empty>{t("common.empty")}</Empty>}
        </DocSection>
        <DocSignature />
      </div>
    )
  }

  const meds = draft.rx.filter((r) => r.med.trim())
  const labo = draft.labo.filter((r) => r.name.trim())
  const img = draft.img.filter((r) => r.name.trim())
  const ref = draft.ref.filter((r) => r.spec)
  const docs: React.ReactNode[] = []

  if (meds.length)
    docs.push(
      <React.Fragment key="rx">
        <Letterhead />
        <DocTitle>{t("consultation.docRx")}</DocTitle>
        <DocMeta patient={patientName} />
        {meds.map((r, i) => (
          <div key={i} className="border-b border-dashed border-border py-2.5 last:border-0">
            <div className="font-semibold text-foreground">{r.med}</div>
            <div className="text-sm text-muted-foreground">{[r.poso, r.duree].filter(Boolean).join(" · ")}</div>
          </div>
        ))}
        <DocSignature />
      </React.Fragment>
    )
  if (labo.length)
    docs.push(
      <React.Fragment key="labo">
        <Letterhead />
        <DocTitle>{t("consultation.docLabo")}</DocTitle>
        <DocMeta patient={patientName} />
        <ul className="list-disc pl-5 text-sm text-foreground">
          {labo.map((r, i) => (
            <li key={i} className="py-0.5">
              {r.name}
            </li>
          ))}
        </ul>
        <DocSignature />
      </React.Fragment>
    )
  if (img.length)
    docs.push(
      <React.Fragment key="img">
        <Letterhead />
        <DocTitle>{t("consultation.docImg")}</DocTitle>
        <DocMeta patient={patientName} />
        <ul className="list-disc pl-5 text-sm text-foreground">
          {img.map((r, i) => (
            <li key={i} className="py-0.5">
              {r.name}
              {r.region ? ` — ${r.region}` : ""}
            </li>
          ))}
        </ul>
        <DocSignature />
      </React.Fragment>
    )
  if (ref.length)
    docs.push(
      <React.Fragment key="ref">
        <Letterhead />
        <DocTitle>{t("consultation.docRef")}</DocTitle>
        <DocMeta patient={patientName} />
        {ref.map((r, i) => (
          <DocSection key={i} label={r.spec}>
            {r.reason?.trim() ? r.reason : <Empty>{t("common.empty")}</Empty>}
          </DocSection>
        ))}
        <DocSignature />
      </React.Fragment>
    )

  if (!docs.length) {
    return (
      <div id="doc-preview" className={cn("rounded-lg border border-border bg-card p-8 shadow-sm", className)}>
        <p className="py-10 text-center text-sm text-muted-foreground/60 italic">{t("consultation.prescEmpty")}</p>
      </div>
    )
  }

  return (
    <div id="doc-preview" className={cn("flex flex-col gap-6", className)}>
      {docs.map((doc, i) => (
        <div key={i} className="rounded-lg border border-border bg-card p-8 shadow-sm print:break-before-page">
          {doc}
        </div>
      ))}
    </div>
  )
}
