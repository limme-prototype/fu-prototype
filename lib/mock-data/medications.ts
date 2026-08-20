import type { MedicationRef } from "@/lib/types"

// Référentiel de médicaments (sous-ensemble de démo, DCI + dosage + forme).
// V2 : API officielle — OMS (liste des médicaments essentiels / DCI-ATC) ou SNOMED CT.
export const MEDICATIONS: readonly MedicationRef[] = [
  { dci: "Paracétamol", dose: "500 mg", form: "comprimé" },
  { dci: "Paracétamol", dose: "1 g", form: "comprimé" },
  { dci: "Paracétamol", dose: "125 mg", form: "suppositoire" },
  { dci: "Ibuprofène", dose: "400 mg", form: "comprimé" },
  { dci: "Amoxicilline", dose: "500 mg", form: "gélule" },
  { dci: "Amoxicilline", dose: "1 g", form: "comprimé" },
  { dci: "Amoxicilline / Acide clavulanique", dose: "1 g", form: "comprimé" },
  { dci: "Azithromycine", dose: "250 mg", form: "comprimé" },
  { dci: "Ciprofloxacine", dose: "500 mg", form: "comprimé" },
  { dci: "Métronidazole", dose: "500 mg", form: "comprimé" },
  { dci: "Ceftriaxone", dose: "1 g", form: "injectable" },
  { dci: "Amlodipine", dose: "5 mg", form: "comprimé" },
  { dci: "Amlodipine", dose: "10 mg", form: "comprimé" },
  { dci: "Metformine", dose: "500 mg", form: "comprimé" },
  { dci: "Metformine", dose: "1000 mg", form: "comprimé" },
  { dci: "Oméprazole", dose: "20 mg", form: "gélule" },
  { dci: "Salbutamol", dose: "100 µg/dose", form: "inhalateur" },
  { dci: "Artéméther / Luméfantrine", dose: "20/120 mg", form: "comprimé" },
  { dci: "Prednisolone", dose: "20 mg", form: "comprimé" },
  { dci: "Loratadine", dose: "10 mg", form: "comprimé" },
  { dci: "Fer + acide folique", dose: "", form: "comprimé" },
  { dci: "Sérum physiologique", dose: "0,9 %", form: "solution nasale" },
]

export function medicationLabel(m: MedicationRef) {
  return (m.dci + (m.dose ? " " + m.dose : "")).trim()
}
