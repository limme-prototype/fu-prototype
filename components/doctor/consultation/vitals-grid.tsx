"use client"

import { useLocale } from "@/lib/i18n/provider"
import type { ConsultationDraft } from "@/lib/types"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Vitals = ConsultationDraft["vitals"]

/**
 * These fields render live into a printed/shared clinical document (DocumentPreview) —
 * unlike a normal form, there's no submit step where out-of-range input gets caught.
 * `type="number"` was previously relied on for that, but the HTML spec explicitly says
 * `maxlength` doesn't apply to number inputs, and `min`/`max` only affect the `:invalid`
 * CSS state — neither stops a value like a 90-digit weight from being typed and rendered.
 *
 * First fix used a flat `maxLength` looser than the real max valid format (e.g. 5 chars
 * for a temperature whose longest valid form, "45.0", is 4) plus a blur-time range clamp.
 * That let a doctor type more digits than could ever be valid, which the blur clamp then
 * silently shortened — visually indistinguishable from losing what was just typed. Fixed
 * properly: the integer and decimal portions are capped to their real digit counts as you
 * type (`integerDigits`/`decimalDigits` below), so an out-of-length value is never
 * reachable to begin with. The blur clamp still exists, but now only ever *adjusts digits*
 * for an in-length-but-out-of-range value (e.g. "999" bpm → "300" bpm, same length) instead
 * of visibly shrinking the field.
 */
type NumericVitalConfig = {
  integerDigits: number
  decimalDigits: number
  min: number
  max: number
}

const NUMERIC_VITALS: Record<"temp" | "pouls" | "spo2" | "poids", NumericVitalConfig> = {
  temp: { integerDigits: 2, decimalDigits: 1, min: 30, max: 45 }, // °C — up to "45.0"
  pouls: { integerDigits: 3, decimalDigits: 0, min: 0, max: 300 }, // bpm — up to "300"
  spo2: { integerDigits: 3, decimalDigits: 0, min: 0, max: 100 }, // % — up to "100"
  poids: { integerDigits: 3, decimalDigits: 1, min: 0, max: 400 }, // kg — up to "400.0"
}

// Redundant HTML-attribute backstop matching each field's exact max valid length — the
// sanitizer above is what actually shapes input, this just covers the edge case of a
// paste event landing before onChange runs.
const NUMERIC_VITAL_MAX_LENGTH: Record<keyof typeof NUMERIC_VITALS, number> = {
  temp: 4, // "45.0"
  pouls: 3, // "300"
  spo2: 3, // "100"
  poids: 5, // "400.0"
}

const TA_DIGITS = 3 // systolic/diastolic — up to "300" / "200"
const TA_MAX_LENGTH = 7 // "300/200"
const TA_SYSTOLIC_RANGE = { min: 40, max: 300 }
const TA_DIASTOLIC_RANGE = { min: 20, max: 200 }

function sanitizeNumericInput(raw: string, integerDigits: number, decimalDigits: number): string {
  const cleaned = decimalDigits > 0 ? raw.replace(/[^\d.]/g, "") : raw.replace(/\D/g, "")
  if (decimalDigits === 0) return cleaned.slice(0, integerDigits)
  const dot = cleaned.indexOf(".")
  if (dot === -1) return cleaned.slice(0, integerDigits)
  const intPart = cleaned.slice(0, dot).slice(0, integerDigits)
  const fracPart = cleaned
    .slice(dot + 1)
    .replace(/\./g, "")
    .slice(0, decimalDigits)
  return `${intPart}.${fracPart}`
}

function sanitizeTa(raw: string): string {
  const cleaned = raw.replace(/[^0-9/]/g, "")
  const slashIndex = cleaned.indexOf("/")
  if (slashIndex === -1) return cleaned.slice(0, TA_DIGITS)
  const sys = cleaned.slice(0, slashIndex).slice(0, TA_DIGITS)
  const dia = cleaned.slice(slashIndex + 1).replace(/\//g, "").slice(0, TA_DIGITS)
  return `${sys}/${dia}`
}

function clampToRange(value: string, min: number, max: number): string {
  if (!value || value === ".") return ""
  const n = Number(value)
  if (Number.isNaN(n)) return value
  if (n < min) return String(min)
  if (n > max) return String(max)
  return value
}

function clampTa(value: string): string {
  const [sys, dia] = value.split("/")
  if (sys === undefined) return value
  const clampedSys = sys ? clampToRange(sys, TA_SYSTOLIC_RANGE.min, TA_SYSTOLIC_RANGE.max) : ""
  if (dia === undefined) return clampedSys
  const clampedDia = dia ? clampToRange(dia, TA_DIASTOLIC_RANGE.min, TA_DIASTOLIC_RANGE.max) : ""
  return `${clampedSys}/${clampedDia}`
}

export function VitalsGrid({ vitals, onChange }: Readonly<{ vitals: Vitals; onChange: (vitals: Vitals) => void }>) {
  const { t } = useLocale()

  const numericField = (key: keyof typeof NUMERIC_VITALS, label: string, placeholder: string) => {
    const config = NUMERIC_VITALS[key]
    return (
      <div key={key} className="flex flex-col gap-1">
        <Label htmlFor={`vital-${key}`} className="text-xs font-medium text-muted-foreground">
          {label}
        </Label>
        <Input
          id={`vital-${key}`}
          value={vitals[key]}
          placeholder={placeholder}
          className="font-mono text-sm"
          inputMode={config.decimalDigits > 0 ? "decimal" : "numeric"}
          maxLength={NUMERIC_VITAL_MAX_LENGTH[key]}
          onChange={(e) =>
            onChange({ ...vitals, [key]: sanitizeNumericInput(e.target.value, config.integerDigits, config.decimalDigits) })
          }
          onBlur={(e) => onChange({ ...vitals, [key]: clampToRange(e.target.value, config.min, config.max) })}
        />
      </div>
    )
  }

  const taField = (
    <div key="ta" className="flex flex-col gap-1">
      <Label htmlFor="vital-ta" className="text-xs font-medium text-muted-foreground">
        {t("consultation.vTa")}
      </Label>
      <Input
        id="vital-ta"
        value={vitals.ta}
        placeholder="120/80"
        className="font-mono text-sm"
        inputMode="numeric"
        maxLength={TA_MAX_LENGTH}
        onChange={(e) => onChange({ ...vitals, ta: sanitizeTa(e.target.value) })}
        onBlur={(e) => onChange({ ...vitals, ta: clampTa(e.target.value) })}
      />
    </div>
  )

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
      {numericField("temp", t("consultation.vTemp"), "37,0")}
      {taField}
      {numericField("pouls", t("consultation.vPouls"), "72")}
      {numericField("spo2", t("consultation.vSpo2"), "98")}
      {numericField("poids", t("consultation.vPoids"), "70")}
    </div>
  )
}
