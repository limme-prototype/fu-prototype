"use client"

import { useLocale } from "@/lib/i18n/provider"
import type { Patient } from "@/lib/types"
import { formatDateShort } from "@/lib/patient-utils"
import { Badge } from "@/components/ui/badge"

export function HistoryTab({ patient }: Readonly<{ patient: Patient }>) {
  const { t, locale } = useLocale()

  if (!patient.consults.length) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{t("patients.noConsults")}</p>
  }

  return (
    <div className="flex flex-col gap-3">
      {patient.consults.map((c, i) => (
        <div key={i} className="rounded-lg border border-border p-4">
          <div className="mb-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-mono text-xs font-semibold text-foreground">{formatDateShort(c.date, locale)}</span>
            <span className="text-sm font-medium text-accent">{c.motif}</span>
          </div>
          <div className="text-sm text-foreground">
            <span className="text-muted-foreground">{t("patients.diagLabel")} : </span>
            {c.diag}
          </div>
          {c.note && <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">{c.note}</p>}
          {c.rx && c.rx.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {c.rx.map((r) => (
                <Badge key={r} variant="outline" className="border-accent/30 bg-accent/10 text-accent">
                  {r}
                </Badge>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
