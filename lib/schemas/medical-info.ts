import { z } from "zod"

export const BLOOD_TYPES = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"] as const
const BLOOD_FIELD_VALUES = ["", ...BLOOD_TYPES] as const

// Real-world limits: an allergen/condition name this long is pasted content or a wrong
// field, not a clinical entry; a relation label ("Mère", "Grand-père"…) is always short.
const CONDITION_MAX = 120
const RELATION_MAX = 60
const EARLIEST_PLAUSIBLE_YEAR = 1900

const conditionYear = z
  .string()
  .trim()
  .optional()
  .refine(
    (v) => !v || (/^\d{4}$/.test(v) && Number(v) >= EARLIEST_PLAUSIBLE_YEAR && Number(v) <= new Date().getFullYear()),
    { message: "errYear" }
  )

export const medicalInfoSchema = z.object({
  blood: z.enum(BLOOD_FIELD_VALUES),
  allergies: z.array(
    z.object({
      name: z.string().trim().max(CONDITION_MAX, { message: "errTooLong" }),
      sev: z.enum(["high", "medium", "low"]),
    })
  ),
  ant: z.array(
    z.object({
      cond: z.string().trim().max(CONDITION_MAX, { message: "errTooLong" }),
      year: conditionYear,
    })
  ),
  family: z.array(
    z.object({
      rel: z.string().trim().max(RELATION_MAX, { message: "errTooLong" }),
      cond: z.string().trim().max(CONDITION_MAX, { message: "errTooLong" }),
    })
  ),
})

export type MedicalInfoFormValues = z.infer<typeof medicalInfoSchema>
