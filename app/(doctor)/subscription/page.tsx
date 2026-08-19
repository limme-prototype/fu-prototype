"use client"

import { useLocale } from "@/lib/i18n/provider"
import { PlaceholderPage } from "@/components/doctor/placeholder-page"

export default function SubscriptionPage() {
  const { t } = useLocale()
  return <PlaceholderPage title={t("nav.subscription")} />
}
