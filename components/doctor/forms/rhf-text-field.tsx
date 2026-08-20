"use client"

import type { UseFormRegisterReturn } from "react-hook-form"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type InputProps = Omit<React.ComponentProps<typeof Input>, "id" | "name" | "onChange" | "onBlur" | "ref">

/**
 * Label + input + error, wired to a react-hook-form `register()` return value — the
 * repeated block every text field in the patient forms used to hand-roll (see
 * docs/frontend-code-audit.md). Built on shadcn's own `Field`/`FieldLabel`/`FieldError`
 * primitives (`components/ui/field.tsx`), which were already scaffolded but unused.
 */
export function RhfTextField({
  label,
  registration,
  error,
  className,
  ...inputProps
}: Readonly<
  {
    label: string
    registration: UseFormRegisterReturn
    error?: string
    className?: string
  } & InputProps
>) {
  return (
    <Field data-invalid={!!error} className={className}>
      <FieldLabel htmlFor={registration.name}>{label}</FieldLabel>
      <Input id={registration.name} aria-invalid={!!error} {...registration} {...inputProps} />
      <FieldError>{error}</FieldError>
    </Field>
  )
}
