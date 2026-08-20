import { PATIENTS } from "@/lib/mock-data/patients"
import type { Patient } from "@/lib/types"

/**
 * Data-access seam for patients. Today this just returns the mock array; when a real
 * API exists, only this file's body changes (e.g. to an Orval-generated query hook) —
 * call sites stay the same.
 */
export function usePatients(): readonly Patient[] {
  return PATIENTS
}

export function getPatientByName(name: string): Patient | undefined {
  return PATIENTS.find((p) => p.name === name)
}
