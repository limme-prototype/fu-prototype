"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  IdCard,
  Users,
  CalendarCheck,
  Star,
  Settings,
  LogOut,
  BadgeCheck,
} from "lucide-react"

import { DOCTOR } from "@/lib/mock-data/doctor"
import { useLocale } from "@/lib/i18n/provider"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

export function DoctorSidebar() {
  const pathname = usePathname()
  const { t } = useLocale()

  const mainLinks = [
    { href: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard },
    { href: "/profile", label: t("nav.publicProfile"), icon: IdCard },
    { href: "/patients", label: t("nav.patients"), icon: Users },
    { href: "/planning", label: t("nav.planning"), icon: CalendarCheck },
  ]
  const accountLinks = [
    { href: "/subscription", label: t("nav.subscription"), icon: Star },
    { href: "/settings", label: t("nav.settings"), icon: Settings },
  ]

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/")

  return (
    <Sidebar collapsible="icon" className="border-sidebar-border">
      <SidebarHeader className="gap-3 px-3 pt-3">
        <Link href="/patients" className="flex items-center gap-2 px-1.5 py-1" aria-label={DOCTOR.name}>
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-sidebar-primary font-serif text-sm font-semibold text-sidebar-primary-foreground">
            F
          </span>
          <span className="text-sm font-semibold tracking-wide text-sidebar-foreground group-data-[collapsible=icon]:hidden">
            FUENI
          </span>
        </Link>
        <div className="flex items-center gap-2.5 rounded-lg border border-sidebar-border/70 bg-sidebar-accent/40 px-2.5 py-2 group-data-[collapsible=icon]:hidden">
          <Avatar className="size-9">
            <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground text-xs font-semibold">
              {DOCTOR.initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-sidebar-foreground">
              {DOCTOR.title} {DOCTOR.name}
            </div>
            <div className="flex items-center gap-1 text-xs text-sidebar-foreground/60">
              <BadgeCheck className="size-3.5 text-sidebar-primary" />
              {t("nav.validated")}
            </div>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t("nav.sectionMain")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainLinks.map((link) => (
                <SidebarMenuItem key={link.href}>
                  <SidebarMenuButton asChild isActive={isActive(link.href)} tooltip={link.label}>
                    <Link href={link.href}>
                      <link.icon />
                      <span>{link.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>{t("nav.sectionAccount")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {accountLinks.map((link) => (
                <SidebarMenuItem key={link.href}>
                  <SidebarMenuButton asChild isActive={isActive(link.href)} tooltip={link.label}>
                    <Link href={link.href}>
                      <link.icon />
                      <span>{link.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip={t("nav.logout")}>
              <Link href="/login">
                <LogOut />
                <span>{t("nav.logout")}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
