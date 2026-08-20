"use client"

import * as React from "react"
import { X } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import type { DiagnosisRef } from "@/lib/types"
import { DIAGNOSES } from "@/lib/mock-data/diagnoses"
import { Badge } from "@/components/ui/badge"
import { TypeaheadInput } from "@/components/doctor/typeahead-input"

export function DiagnosisPicker({
  diags,
  onChange,
}: Readonly<{
  diags: DiagnosisRef[]
  onChange: (diags: DiagnosisRef[]) => void
}>) {
  const { t } = useLocale()
  const [query, setQuery] = React.useState("")
  const chosen = new Set(diags.map((d) => d.code))
  const available = DIAGNOSES.filter((d) => !chosen.has(d.code))

  return (
    <div>
      <TypeaheadInput
        value={query}
        onChange={setQuery}
        options={available}
        maxLength={200}
        clearOnSelect
        placeholder={t("consultation.diagSearchPh")}
        emptyLabel={t("consultation.diagNoMatch")}
        getKey={(d) => d.code}
        filter={(q, d) => (d.code + " " + d.label).toLowerCase().includes(q)}
        onSelect={(d) => onChange([...diags, d])}
        renderItem={(d) => (
          <>
            <span className="min-w-13 shrink-0 font-mono text-xs font-bold text-primary">{d.code}</span>
            <span className="text-foreground">{d.label}</span>
          </>
        )}
      />
      <p className="mt-1.5 text-xs text-muted-foreground">{t("consultation.diagRef")}</p>
      {diags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {diags.map((d) => (
            <Badge key={d.code} variant="outline" className="gap-1.5 border-accent/30 bg-accent/10 py-1 pr-1 pl-2 text-accent">
              <span className="rounded-sm bg-primary px-1.5 py-0.5 font-mono text-[0.68rem] font-bold text-primary-foreground">
                {d.code}
              </span>
              {d.label}
              <button
                type="button"
                onClick={() => onChange(diags.filter((x) => x.code !== d.code))}
                className="ml-0.5 rounded-full p-0.5 opacity-60 hover:opacity-100"
                aria-label={t("common.remove")}
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
