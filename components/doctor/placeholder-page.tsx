"use client"

import Link from "next/link"
import { Construction } from "lucide-react"

import { useLocale } from "@/lib/i18n/provider"
import { Topbar } from "@/components/doctor/topbar"
import { Button } from "@/components/ui/button"

export function PlaceholderPage({ title }: Readonly<{ title: string }>) {
  const { t } = useLocale()

  return (
    <div className="flex min-h-svh flex-col">
      <Topbar title={title} />
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <Construction className="size-5" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">{t("placeholder.title")}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{t("placeholder.body")}</p>
        <Button asChild variant="outline" className="mt-2">
          <Link href="/patients">{t("placeholder.back")}</Link>
        </Button>
      </div>
    </div>
  )
}
