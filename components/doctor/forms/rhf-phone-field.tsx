"use client"

import type { Control, FieldValues, Path } from "react-hook-form"
import { Controller } from "react-hook-form"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PHONE_CODES } from "@/lib/mock-data/phone-codes"

/**
 * Country-dial-code `Select` + local-number `Input`, sharing one label and one error
 * line — this exact pair (`phoneCc` + `phoneLocal`) appears identically in the new-patient
 * dialog and the edit-personal-info form, so it's its own composable rather than being
 * forced into `RhfTextField`/`RhfSelectField` (neither fits a two-part control).
 */
export function RhfPhoneField<TFieldValues extends FieldValues>({
  control,
  ccName,
  localName,
  label,
  error,
  placeholder,
}: Readonly<{
  control: Control<TFieldValues>
  ccName: Path<TFieldValues>
  localName: Path<TFieldValues>
  label: string
  error?: string
  placeholder?: string
}>) {
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={localName}>{label}</FieldLabel>
      <div className="flex gap-2">
        <Controller
          control={control}
          name={ccName}
          render={({ field }) => (
            <Select value={field.value as string} onValueChange={field.onChange}>
              <SelectTrigger className="w-28 shrink-0" aria-label={label}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PHONE_CODES.map((c) => (
                  <SelectItem key={c.dial} value={c.dial}>
                    {c.flag} {c.dial}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <Controller
          control={control}
          name={localName}
          render={({ field }) => (
            <Input id={localName} type="tel" placeholder={placeholder} aria-invalid={!!error} {...field} />
          )}
        />
      </div>
      <FieldError>{error}</FieldError>
    </Field>
  )
}
