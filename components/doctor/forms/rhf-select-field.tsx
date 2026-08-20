"use client"

import type { Control, FieldPath, FieldValues } from "react-hook-form"
import { Controller } from "react-hook-form"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectTrigger, SelectValue } from "@/components/ui/select"

/**
 * Label + Radix `Select` (via RHF `Controller`, since it isn't a native input `register()`
 * can bind to) + error — the second recurring block across the patient forms (sex,
 * country-dial-code, blood type). Pass `<SelectItem>`s as children, same as using
 * `SelectContent` directly.
 */
export function RhfSelectField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  error,
  triggerClassName,
  children,
}: Readonly<{
  control: Control<TFieldValues>
  name: FieldPath<TFieldValues>
  label?: string
  placeholder?: string
  error?: string
  triggerClassName?: string
  children: React.ReactNode
}>) {
  return (
    <Field data-invalid={!!error}>
      {label && <FieldLabel>{label}</FieldLabel>}
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Select value={field.value as string} onValueChange={field.onChange}>
            <SelectTrigger className={triggerClassName ?? "w-full"} aria-invalid={!!error}>
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>{children}</SelectContent>
          </Select>
        )}
      />
      <FieldError>{error}</FieldError>
    </Field>
  )
}
