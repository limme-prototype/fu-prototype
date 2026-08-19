"use client"

import Link from "next/link"

import { useLocale } from "@/lib/i18n/provider"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function LoginPage() {
  const { t } = useLocale()

  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-6">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <span className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary font-serif text-lg font-semibold text-primary-foreground">
            F
          </span>
          <CardTitle>FUENI</CardTitle>
          <CardDescription>{t("placeholder.title")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 text-center">
          <p className="text-sm text-muted-foreground">{t("placeholder.body")}</p>
          <Button asChild>
            <Link href="/patients">{t("placeholder.back")}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
