import type { Patient } from "@/lib/types"

export function ageFromDob(dob?: string): number | null {
  if (!dob) return null
  const b = new Date(dob + "T00:00:00")
  if (Number.isNaN(b.getTime())) return null
  const t = new Date()
  let a = t.getFullYear() - b.getFullYear()
  if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--
  return a >= 0 && a <= 130 ? a : null
}

export function ageOf(p: Pick<Patient, "dob" | "age">): number | null {
  if (p.dob) return ageFromDob(p.dob)
  return p.age ?? null
}

export function initialsFromName(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function formatDateLong(iso: string, locale: "fr" | "en") {
  try {
    return new Date(iso + "T00:00:00").toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  } catch {
    return iso
  }
}

export function formatDateShort(iso: string, locale: "fr" | "en") {
  try {
    return new Date(iso + "T00:00:00").toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  } catch {
    return iso
  }
}

export function formatWeekdayLong(iso: string, locale: "fr" | "en") {
  try {
    return new Date(iso + "T00:00:00").toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
  } catch {
    return iso
  }
}

export function todayIso() {
  const d = new Date()
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")
}
