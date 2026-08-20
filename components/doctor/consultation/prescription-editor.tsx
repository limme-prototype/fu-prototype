"use client"

import * as React from "react"
import { Plus, Trash2, Pill, FlaskConical, ScanLine, UserRoundSearch, TriangleAlert } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import type { ConsultationDraft, ImgLine, LaboLine, RefLine, RxLine } from "@/lib/types"
import { MEDICATIONS, medicationLabel } from "@/lib/mock-data/medications"
import { LAB_REF, IMG_REF } from "@/lib/mock-data/labs-imaging"
import { SPECIALITIES } from "@/lib/mock-data/specialities"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { TypeaheadInput } from "@/components/doctor/typeahead-input"

export function PrescriptionEditor({
  draft,
  onChange,
}: Readonly<{
  draft: ConsultationDraft
  onChange: (draft: ConsultationDraft) => void
}>) {
  const { t } = useLocale()

  const rxCount = draft.rx.filter((r) => r.med.trim()).length
  const laboCount = draft.labo.filter((r) => r.name.trim()).length
  const imgCount = draft.img.filter((r) => r.name.trim()).length
  const refCount = draft.ref.filter((r) => r.spec).length

  const setRx = (rx: RxLine[]) => onChange({ ...draft, rx })
  const setLabo = (labo: LaboLine[]) => onChange({ ...draft, labo })
  const setImg = (img: ImgLine[]) => onChange({ ...draft, img })
  const setRef = (ref: RefLine[]) => onChange({ ...draft, ref })

  return (
    <div className="flex flex-col gap-5">
      <p className="text-xs text-muted-foreground">{t("consultation.prescIntro")}</p>

      <Accordion type="multiple" defaultValue={["meds"]} className="flex flex-col gap-3">
        <AccordionItem value="meds" className="rounded-lg border border-border">
          <SectionTrigger icon={Pill} label={t("consultation.psMeds")} count={rxCount} />
          <AccordionContent className="px-4 pb-4">
            <p className="mb-3 text-xs text-muted-foreground">{t("consultation.rxRef")}</p>
            <div className="flex flex-col gap-2">
              {draft.rx.map((r, i) => (
                <div key={i} className="flex flex-col gap-1">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                  <TypeaheadInput
                    className="sm:flex-1"
                    inputClassName="w-full"
                    maxLength={200}
                    value={r.med}
                    onChange={(v) => {
                      const next = [...draft.rx]
                      next[i] = { ...next[i], med: v }
                      setRx(next)
                    }}
                    options={MEDICATIONS}
                    placeholder={t("consultation.rxMed")}
                    emptyLabel={t("consultation.diagNoMatch")}
                    getKey={(m) => medicationLabel(m) + m.form}
                    filter={(q, m) => (m.dci + " " + m.dose + " " + m.form).toLowerCase().includes(q)}
                    onSelect={(m) => {
                      const next = [...draft.rx]
                      next[i] = { ...next[i], med: medicationLabel(m) + (m.form ? " — " + m.form : "") }
                      setRx(next)
                    }}
                    renderItem={(m) => (
                      <>
                        <span className="text-foreground">{medicationLabel(m)}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{m.form}</span>
                      </>
                    )}
                  />
                  <Input
                    className="sm:w-40"
                    placeholder={t("consultation.rxPoso")}
                    maxLength={100}
                    value={r.poso}
                    onChange={(e) => {
                      const next = [...draft.rx]
                      next[i] = { ...next[i], poso: e.target.value }
                      setRx(next)
                    }}
                  />
                  <Input
                    className="sm:w-32"
                    placeholder={t("consultation.rxDuree")}
                    maxLength={50}
                    value={r.duree}
                    onChange={(e) => {
                      const next = [...draft.rx]
                      next[i] = { ...next[i], duree: e.target.value }
                      setRx(next)
                    }}
                  />
                  <RemoveRow onClick={() => setRx(draft.rx.length > 1 ? draft.rx.filter((_, j) => j !== i) : [{ med: "", poso: "", duree: "" }])} />
                </div>
                {r.med.trim() && (!r.poso.trim() || !r.duree.trim()) && (
                  <p className="flex items-center gap-1.5 text-xs text-warning">
                    <TriangleAlert className="size-3.5 shrink-0" /> {t("consultation.rxIncompleteWarning")}
                  </p>
                )}
                </div>
              ))}
              <AddRow label={t("consultation.rxAdd")} onClick={() => setRx([...draft.rx, { med: "", poso: "", duree: "" }])} />
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="labo" className="rounded-lg border border-border">
          <SectionTrigger icon={FlaskConical} label={t("consultation.psLabo")} count={laboCount} />
          <AccordionContent className="px-4 pb-4">
            <p className="mb-3 text-xs text-muted-foreground">{t("consultation.laboRef")}</p>
            <div className="flex flex-col gap-2">
              {draft.labo.map((r, i) => (
                <div key={i} className="flex items-center gap-2">
                  <TypeaheadInput
                    className="flex-1"
                    inputClassName="w-full"
                    maxLength={200}
                    value={r.name}
                    onChange={(v) => {
                      const next = [...draft.labo]
                      next[i] = { name: v }
                      setLabo(next)
                    }}
                    options={LAB_REF}
                    placeholder={t("consultation.laboPh")}
                    emptyLabel={t("consultation.diagNoMatch")}
                    getKey={(x) => x}
                    filter={(q, x) => x.toLowerCase().includes(q)}
                    onSelect={(x) => {
                      const next = [...draft.labo]
                      next[i] = { name: x }
                      setLabo(next)
                    }}
                    renderItem={(x) => <span className="text-foreground">{x}</span>}
                  />
                  <RemoveRow onClick={() => setLabo(draft.labo.filter((_, j) => j !== i))} />
                </div>
              ))}
              <AddRow label={t("consultation.laboAdd")} onClick={() => setLabo([...draft.labo, { name: "" }])} />
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="img" className="rounded-lg border border-border">
          <SectionTrigger icon={ScanLine} label={t("consultation.psImg")} count={imgCount} />
          <AccordionContent className="px-4 pb-4">
            <p className="mb-3 text-xs text-muted-foreground">{t("consultation.imgRef")}</p>
            <div className="flex flex-col gap-2">
              {draft.img.map((r, i) => (
                <div key={i} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <TypeaheadInput
                    className="sm:flex-1"
                    inputClassName="w-full"
                    maxLength={200}
                    value={r.name}
                    onChange={(v) => {
                      const next = [...draft.img]
                      next[i] = { ...next[i], name: v }
                      setImg(next)
                    }}
                    options={IMG_REF}
                    placeholder={t("consultation.imgPh")}
                    emptyLabel={t("consultation.diagNoMatch")}
                    getKey={(x) => x}
                    filter={(q, x) => x.toLowerCase().includes(q)}
                    onSelect={(x) => {
                      const next = [...draft.img]
                      next[i] = { ...next[i], name: x }
                      setImg(next)
                    }}
                    renderItem={(x) => <span className="text-foreground">{x}</span>}
                  />
                  <Input
                    className="sm:w-48"
                    placeholder={t("consultation.imgRegionPh")}
                    maxLength={100}
                    value={r.region ?? ""}
                    onChange={(e) => {
                      const next = [...draft.img]
                      next[i] = { ...next[i], region: e.target.value }
                      setImg(next)
                    }}
                  />
                  <RemoveRow onClick={() => setImg(draft.img.filter((_, j) => j !== i))} />
                </div>
              ))}
              <AddRow label={t("consultation.imgAdd")} onClick={() => setImg([...draft.img, { name: "", region: "" }])} />
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="ref" className="rounded-lg border border-border">
          <SectionTrigger icon={UserRoundSearch} label={t("consultation.psRef")} count={refCount} />
          <AccordionContent className="px-4 pb-4">
            <p className="mb-3 text-xs text-muted-foreground">{t("consultation.refRef")}</p>
            <div className="flex flex-col gap-2">
              {draft.ref.map((r, i) => (
                <div key={i} className="flex flex-col gap-1">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Select
                    value={r.spec || undefined}
                    onValueChange={(v) => {
                      const next = [...draft.ref]
                      next[i] = { ...next[i], spec: v }
                      setRef(next)
                    }}
                  >
                    <SelectTrigger className="sm:w-56">
                      <SelectValue placeholder={t("consultation.refSpecPh")} />
                    </SelectTrigger>
                    <SelectContent>
                      {SPECIALITIES.map((s) => (
                        <SelectItem key={s.fr} value={s.fr}>
                          {s.fr}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    className="sm:flex-1"
                    placeholder={t("consultation.refReasonPh")}
                    maxLength={300}
                    value={r.reason ?? ""}
                    onChange={(e) => {
                      const next = [...draft.ref]
                      next[i] = { ...next[i], reason: e.target.value }
                      setRef(next)
                    }}
                  />
                  <RemoveRow onClick={() => setRef(draft.ref.filter((_, j) => j !== i))} />
                </div>
                {r.spec && !(r.reason ?? "").trim() && (
                  <p className="flex items-center gap-1.5 text-xs text-warning">
                    <TriangleAlert className="size-3.5 shrink-0" /> {t("consultation.refIncompleteWarning")}
                  </p>
                )}
                </div>
              ))}
              <AddRow label={t("consultation.refAdd")} onClick={() => setRef([...draft.ref, { spec: "", reason: "" }])} />
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  )
}

function SectionTrigger({
  icon: Icon,
  label,
  count,
}: Readonly<{
  icon: React.ComponentType<{ className?: string }>
  label: string
  count: number
}>) {
  return (
    <AccordionTrigger className="items-center px-4 py-3 hover:no-underline">
      <span className="flex items-center gap-2.5">
        <Icon className="size-4 text-primary" />
        <span className="font-semibold text-foreground">{label}</span>
        {count > 0 && (
          <Badge variant="outline" className="border-accent/30 bg-accent/10 text-accent">
            {count}
          </Badge>
        )}
      </span>
    </AccordionTrigger>
  )
}

function AddRow({ label, onClick }: Readonly<{ label: string; onClick: () => void }>) {
  return (
    <Button type="button" variant="ghost" size="sm" className="w-fit text-primary" onClick={onClick}>
      <Plus /> {label}
    </Button>
  )
}

function RemoveRow({ onClick }: Readonly<{ onClick: () => void }>) {
  const { t } = useLocale()
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="shrink-0 self-end text-muted-foreground hover:text-destructive sm:self-center"
      onClick={onClick}
      aria-label={t("common.remove")}
    >
      <Trash2 />
    </Button>
  )
}
