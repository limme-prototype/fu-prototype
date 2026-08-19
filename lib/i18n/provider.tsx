"use client"

import * as React from "react"

import fr from "./dictionaries/fr"
import en from "./dictionaries/en"

export type Locale = "fr" | "en"

const DICTIONARIES = { fr, en } as const

const STORAGE_KEY = "fueni_locale"

type LocaleContextValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (path: string, vars?: Record<string, string>) => string
}

const LocaleContext = React.createContext<LocaleContextValue | null>(null)

function resolve(dict: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key]
    }
    return undefined
  }, dict)
}

function readStoredLocale(): Locale {
  if (typeof window === "undefined") return "fr"
  const stored = window.localStorage.getItem(STORAGE_KEY)
  return stored === "fr" || stored === "en" ? stored : "fr"
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = React.useState<Locale>(readStoredLocale)

  const setLocale = React.useCallback((next: Locale) => {
    setLocaleState(next)
    window.localStorage.setItem(STORAGE_KEY, next)
    document.documentElement.lang = next
  }, [])

  const t = React.useCallback(
    (path: string, vars?: Record<string, string>) => {
      const value = resolve(DICTIONARIES[locale], path)
      let str = typeof value === "string" ? value : path
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          str = str.replace(`{${k}}`, v)
        }
      }
      return str
    },
    [locale]
  )

  const value = React.useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t])

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const ctx = React.useContext(LocaleContext)
  if (!ctx) throw new Error("useLocale must be used within a LocaleProvider")
  return ctx
}
