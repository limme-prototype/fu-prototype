"use client"

import { Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { useLocale } from "@/lib/i18n/provider"
import type { Patient } from "@/lib/types"
import { ageOf } from "@/lib/patient-utils"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"

export function PatientList({
  patients,
  selectedId,
  onSelect,
  search,
  onSearchChange,
}: Readonly<{
  patients: Patient[]
  selectedId: string | null
  onSelect: (id: string) => void
  search: string
  onSearchChange: (value: string) => void
}>) {
  const { t } = useLocale()

  const filtered = patients.filter((p) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (p.name + " " + (p.email ?? "")).toLowerCase().includes(q)
  })

  return (
    <div className="flex max-h-[65svh] min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs lg:h-full lg:max-h-none">
      <div className="border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t("patients.searchPh")}
            aria-label={t("patients.searchPh")}
            className="pl-8"
          />
        </div>
      </div>
      <div className="border-b border-border px-3.5 py-2 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">
        {filtered.length} {t("patients.countSuffix")}
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-0.5 p-1.5">
          {filtered.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">{t("patients.empty")}</p>
          )}
          {filtered.map((p) => {
            const pending = p.docs.filter((d) => d.st === "pending").length
            const selected = p.id === selectedId
            const age = ageOf(p)
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelect(p.id)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted",
                  selected && "bg-secondary"
                )}
              >
                <Avatar className="size-9 shrink-0">
                  <AvatarFallback
                    className={cn(
                      "text-xs font-semibold",
                      selected ? "bg-primary text-primary-foreground" : "bg-secondary text-accent"
                    )}
                  >
                    {p.ini}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className={cn("truncate text-sm text-foreground", selected ? "font-semibold" : "font-medium")}>
                    {p.name}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {age !== null ? `${age} ${t("common.years")} · ` : ""}
                    {t(`patients.perso.sex${p.sex === "F" ? "Female" : "Male"}`)}
                  </div>
                </div>
                {pending > 0 && (
                  <Badge className="border-warning/30 bg-warning-bg text-warning" variant="outline">
                    {pending}
                  </Badge>
                )}
              </button>
            )
          })}
        </div>
      </ScrollArea>
    </div>
  )
}
