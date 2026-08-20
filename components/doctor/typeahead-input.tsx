"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"

/**
 * Free-typing search field with a live-filtered dropdown, anchored to the input
 * itself (not a click-to-open trigger) — mirrors the prototype's diagnosis /
 * medication autocomplete: type, see matches, click one.
 */
export function TypeaheadInput<T>({
  value,
  onChange,
  onSelect,
  options,
  filter,
  getKey,
  renderItem,
  placeholder,
  emptyLabel,
  clearOnSelect = false,
  className,
  inputClassName,
  maxLength,
}: Readonly<{
  value: string
  onChange: (value: string) => void
  onSelect: (item: T) => void
  options: readonly T[]
  filter: (query: string, item: T) => boolean
  getKey: (item: T) => string
  renderItem: (item: T) => React.ReactNode
  placeholder?: string
  emptyLabel: string
  clearOnSelect?: boolean
  className?: string
  inputClassName?: string
  maxLength?: number
}>) {
  const [open, setOpen] = React.useState(false)
  const query = value.trim().toLowerCase()
  const results = React.useMemo(
    () => (query ? options.filter((o) => filter(query, o)) : options).slice(0, 8),
    [options, query, filter]
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <Input
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          className={cn(inputClassName)}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value)
            setOpen(true)
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false)
          }}
        />
      </PopoverAnchor>
      <PopoverContent
        align="start"
        className={cn("w-(--radix-popover-trigger-width) p-0", className)}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <Command shouldFilter={false}>
          <CommandList>
            <CommandEmpty className="py-3 text-xs text-muted-foreground">{emptyLabel}</CommandEmpty>
            <CommandGroup>
              {results.map((item) => (
                <CommandItem
                  key={getKey(item)}
                  value={getKey(item)}
                  onMouseDown={(e) => e.preventDefault()}
                  onSelect={() => {
                    onSelect(item)
                    if (clearOnSelect) onChange("")
                    setOpen(false)
                  }}
                >
                  {renderItem(item)}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
