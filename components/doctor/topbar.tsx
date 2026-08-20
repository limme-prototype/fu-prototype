"use client"

import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { LocaleToggle } from "@/components/doctor/locale-toggle"

export function Topbar({
  title,
  action,
}: Readonly<{
  title: string
  action?: React.ReactNode
}>) {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card/95 px-4 backdrop-blur supports-backdrop-filter:bg-card/80 sm:px-6">
      <SidebarTrigger className="-ml-1.5" />
      <Separator orientation="vertical" className="mr-1 h-5" />
      <h1 className="min-w-0 flex-1 truncate text-base font-semibold text-foreground">{title}</h1>
      <div className="flex items-center gap-2">
        {action}
        <LocaleToggle />
      </div>
    </header>
  )
}
