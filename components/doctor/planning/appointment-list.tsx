"use client"

import { Home, TriangleAlert } from "lucide-react"

import { cn } from "@/lib/utils"
import { useLocale } from "@/lib/i18n/provider"
import type { Appointment, Patient } from "@/lib/types"
import { formatWeekdayLong, todayIso } from "@/lib/patient-utils"

export function AppointmentList({
  appointments,
  patients,
  onSelect,
}: Readonly<{
  appointments: readonly Appointment[]
  patients: readonly Patient[]
  onSelect: (id: string) => void
}>) {
  const { t, locale } = useLocale()
  const today = todayIso()

  const patientById = new Map(patients.map((p) => [p.id, p]))
  const sorted = [...appointments]
    .filter((a) => a.status !== "cancelled")
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))

  if (sorted.length === 0) {
    return (
      <div className="flex min-h-[40svh] items-center justify-center rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        {t("planning.empty")}
      </div>
    )
  }

  const groups: { date: string; items: Appointment[] }[] = []
  for (const a of sorted) {
    const group = groups.at(-1)
    if (group && group.date === a.date) group.items.push(a)
    else groups.push({ date: a.date, items: [a] })
  }

  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) => (
        <div key={group.date} className="rounded-xl border border-border bg-card shadow-xs">
          <div className="border-b border-border px-4 py-2.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {formatWeekdayLong(group.date, locale)}
            {group.date === today ? t("planning.todaySuffix") : ""}
          </div>
          <div className="flex flex-col divide-y divide-border">
            {group.items.map((a) => {
              const patient = patientById.get(a.patientId)
              const severe = patient?.allergies.some((al) => al.sev === "high")
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onSelect(a.id)}
                  className="flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted"
                >
                  <div className="w-16 shrink-0 text-sm font-semibold text-foreground tabular-nums">{a.start}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-medium text-foreground">{patient?.name ?? a.patientId}</span>
                      {severe && <TriangleAlert className="size-3.5 shrink-0 text-critical" aria-hidden />}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">{a.motif}</div>
                  </div>
                  {a.nature === "domicile" && (
                    <span
                      className={cn(
                        "flex shrink-0 items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[0.68rem] font-medium text-accent"
                      )}
                    >
                      <Home className="size-3" aria-hidden />
                      {t("planning.homeVisit")}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
