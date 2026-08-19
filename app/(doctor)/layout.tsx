import { DoctorSidebar } from "@/components/doctor/doctor-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"

export default function DoctorLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <DoctorSidebar />
      <SidebarInset>{children}</SidebarInset>
      <Toaster position="bottom-center" />
    </SidebarProvider>
  )
}
