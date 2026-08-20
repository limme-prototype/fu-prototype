"use client"

import { TriangleAlert } from "lucide-react"

import { cn } from "@/lib/utils"
import { useLocale } from "@/lib/i18n/provider"
import type { Allergy } from "@/lib/types"

export function AllergySafetyBanner({ allergies, className }: Readonly<{ allergies: Allergy[]; className?: string }>) {
  const { t } = useLocale()
  if (!allergies.length) return null

  const severe = allergies.filter((a) => a.sev === "high")
  const isCritical = severe.length > 0

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm",
        isCritical
          ? "border-critical/30 bg-critical-bg text-critical"
          : "border-warning/30 bg-warning-bg text-warning",
        className
      )}
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      {isCritical ? (
        <p>
          <strong className="font-semibold">{t("patients.allergySevere")} : </strong>
          {severe.map((a) => a.name).join(", ")}
        </p>
      ) : (
        <p>{t("patients.allergyWarn")}</p>
      )}
    </div>
  )
} 
