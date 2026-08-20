import { ALLERGENS, CONDITIONS, RELATIONS } from "@/lib/mock-data/patients"

/**
 * Data-access seam for coded referentials (allergens, conditions, family relations).
 * These are exactly the SNOMED CT / ICD-10-FR referentials flagged in
 * docs/doctor-business-flow.md §5 as needing real APIs later — same swap-later intent
 * as the other lib/data/ modules.
 */
export function useAllergenOptions(): readonly string[] {
  return ALLERGENS
}

export function useConditionOptions(): readonly string[] {
  return CONDITIONS
}

export function useRelationOptions(): readonly string[] {
  return RELATIONS
}
