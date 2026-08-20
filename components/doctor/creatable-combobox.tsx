"use client"

import * as React from "react"
import { ChevronDown, Plus } from "lucide-react"

import { cn } from "@/lib/utils"
import { useLocale } from "@/lib/i18n/provider"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

/** Directory-style "creatable" combobox — click to open, search, pick, or add free text. */
export function CreatableCombobox({
  value,
  onChange,
  options,
  placeholder,
  className,
}: Readonly<{
  value: string
  onChange: (value: string) => void
  options: readonly string[]
  placeholder?: string
  className?: string
}>) {
  const { t } = useLocale()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")

  const filtered = options.filter((o) => o.toLowerCase().includes(query.trim().toLowerCase()))
  const exact = options.some((o) => o.toLowerCase() === query.trim().toLowerCase())

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setQuery("")
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full min-w-0 justify-between font-normal", !value && "text-muted-foreground", className)}
        >
          <span className="truncate">{value || placeholder || "—"}</span>
          <ChevronDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={t("patients.searchInList")}
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty className="py-3 text-xs text-muted-foreground">{t("patients.noResult")}</CommandEmpty>
            <CommandGroup>
              {filtered.map((option) => (
                <CommandItem
                  key={option}
                  value={option}
                  onSelect={() => {
                    onChange(option)
                    setOpen(false)
                  }}
                  data-checked={option === value}
                >
                  {option}
                </CommandItem>
              ))}
              {query.trim() && !exact && (
                <CommandItem
                  value={`__create__${query}`}
                  onSelect={() => {
                    onChange(query.trim())
                    setOpen(false)
                  }}
                  className="text-primary"
                >
                  <Plus />
                  {t("patients.addValue", { v: query.trim() })}
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
