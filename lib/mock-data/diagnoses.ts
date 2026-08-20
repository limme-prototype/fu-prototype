import type { DiagnosisRef } from "@/lib/types"

// Référentiel de diagnostics codifiés (sous-ensemble de démo).
// V2 : appel à une API officielle — WHO ICD (CIM-10/11) ou SNOMED CT.
export const DIAGNOSES: readonly DiagnosisRef[] = [
  { code: "J00", label: "Rhinopharyngite aiguë (rhume banal)" },
  { code: "J02.9", label: "Pharyngite aiguë, sans précision" },
  { code: "J03.9", label: "Amygdalite aiguë, sans précision" },
  { code: "J06.9", label: "Infection aiguë des voies respiratoires supérieures" },
  { code: "J20", label: "Bronchite aiguë" },
  { code: "J45", label: "Asthme" },
  { code: "I10", label: "Hypertension essentielle (primitive)" },
  { code: "E78.5", label: "Hyperlipidémie, sans précision" },
  { code: "E11", label: "Diabète sucré de type 2" },
  { code: "E10", label: "Diabète sucré de type 1" },
  { code: "G43", label: "Migraine" },
  { code: "R51", label: "Céphalée" },
  { code: "M54.5", label: "Lombalgie basse" },
  { code: "M54", label: "Dorsalgie" },
  { code: "A09", label: "Diarrhée et gastro-entérite présumées infectieuses" },
  { code: "K29", label: "Gastrite et duodénite" },
  { code: "N39.0", label: "Infection des voies urinaires, siège non précisé" },
  { code: "B54", label: "Paludisme, sans précision" },
  { code: "H66", label: "Otite moyenne suppurée et sans précision" },
  { code: "L23", label: "Dermatite allergique de contact" },
  { code: "Z34", label: "Surveillance d'une grossesse normale" },
  { code: "D50", label: "Anémie par carence en fer" },
  { code: "F41", label: "Autres troubles anxieux" },
  { code: "F32", label: "Épisode dépressif" },
]
