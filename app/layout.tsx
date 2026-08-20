import { Geist_Mono, Inter, Source_Serif_4 } from "next/font/google"
import { NuqsAdapter } from "nuqs/adapters/next/app"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { LocaleProvider } from "@/lib/i18n/provider"
import { cn } from "@/lib/utils";

const inter = Inter({subsets:['latin'],variable:'--font-sans'})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-serif",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", inter.variable, sourceSerif.variable)}
    >
      <body>
        <NuqsAdapter>
          <ThemeProvider>
            <LocaleProvider>
              <TooltipProvider>{children}</TooltipProvider>
            </LocaleProvider>
          </ThemeProvider>
        </NuqsAdapter>
      </body>
    </html>
  )
}
