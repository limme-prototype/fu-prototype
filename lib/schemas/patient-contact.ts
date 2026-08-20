import { z } from "zod"

import { PHONE_CODES } from "@/lib/mock-data/phone-codes"

const phoneLenByCc = new Map(PHONE_CODES.map((c) => [c.dial, c.len]))

// Real-world limits, not arbitrary: a name field longer than this is almost certainly a
// data-entry mistake (pasted content, wrong field), matches the prototype's own
// `maxlength="80"` on these inputs. Email's 254 is the practical RFC 5321 ceiling.
const NAME_MAX = 80
const EMAIL_MAX = 254
// No one alive today was born more than ~130 years ago — same bound `ageFromDob()`
// already clamps to (lib/patient-utils.ts) — kept in sync deliberately, not duplicated
// by accident.
const MAX_AGE_YEARS = 130

/**
 * Shared contact-field rules (email format, phone length per dial code, DOB not in the
 * future or implausibly old) — single source of truth for both the "new patient" dialog
 * and the "edit personal info" form, which previously hand-rolled the same three checks
 * twice and had already started to drift (see docs/frontend-code-audit.md §1a).
 *
 * Validation messages are i18n *key suffixes* (e.g. "errRequired"), not display text —
 * each form resolves `patients.newPatientDialog.<key>` itself so the schema stays
 * locale-agnostic and reusable across forms with different i18n namespaces.
 */
const contactShape = {
  email: z
    .string()
    .trim()
    .max(EMAIL_MAX, { message: "errTooLong" })
    .optional()
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), { message: "errEmail" }),
  phoneCc: z.string(),
  phoneLocal: z.string().optional(),
  dob: z.string().optional(),
}

function refineContact(
  val: { dob?: string; phoneCc: string; phoneLocal?: string },
  ctx: z.RefinementCtx
) {
  if (val.dob) {
    const d = new Date(val.dob + "T00:00:00")
    const now = new Date()
    const earliestPlausible = new Date(now.getFullYear() - MAX_AGE_YEARS, now.getMonth(), now.getDate())
    if (Number.isNaN(d.getTime()) || d > now || d < earliestPlausible) {
      ctx.addIssue({ code: "custom", path: ["dob"], message: "errDob" })
    }
  }
  if (val.phoneLocal) {
    const len = phoneLenByCc.get(val.phoneCc)
    const digits = val.phoneLocal.replace(/\D/g, "")
    if (len ? digits.length !== len : digits.length < 6) {
      ctx.addIssue({ code: "custom", path: ["phoneLocal"], message: "errPhone" })
    }
  }
}

export const newPatientSchema = z
  .object({
    firstName: z.string().trim().min(1, { message: "errRequired" }).max(NAME_MAX, { message: "errTooLong" }),
    lastName: z.string().trim().min(1, { message: "errRequired" }).max(NAME_MAX, { message: "errTooLong" }),
    sex: z.enum(["F", "M"]),
    ...contactShape,
  })
  .superRefine(refineContact)

export type NewPatientFormValues = z.infer<typeof newPatientSchema>

export const personalInfoSchema = z
  .object({
    sex: z.enum(["F", "M"]),
    ...contactShape,
  })
  .superRefine(refineContact)

export type PersonalInfoFormValues = z.infer<typeof personalInfoSchema>

export const PATIENT_NAME_MAX_LENGTH = NAME_MAX
export const PATIENT_EMAIL_MAX_LENGTH = EMAIL_MAX
