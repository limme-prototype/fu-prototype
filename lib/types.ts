export type Severity = "high" | "medium" | "low"

export type Allergy = {
  name: string
  sev: Severity
}

export type Antecedent = {
  cond: string
  year?: string
}

export type FamilyHistory = {
  rel: string
  cond: string
}

export type Consultation = {
  date: string
  motif: string
  diag: string
  note: string
  rx?: string[]
}

export type DocStatus = "pending" | "validated" | "refused"
export type DocType = "rx" | "lab" | "img" | "doc"

export type PatientDocument = {
  t: DocType
  n: string
  date?: string
  by?: string
  st: DocStatus
  motif?: string
}

export type Sex = "F" | "M"

export type Patient = {
  id: string
  ini: string
  firstName?: string
  lastName?: string
  name: string
  email?: string
  sex: Sex
  dob?: string
  age?: number
  manual?: boolean
  last: string
  lastMotif: string
  next?: string
  nextMotif?: string
  phone?: string
  blood?: string
  allergies: Allergy[]
  ant: Antecedent[]
  family: FamilyHistory[]
  consults: Consultation[]
  docs: PatientDocument[]
}

export type DiagnosisRef = {
  code: string
  label: string
}

export type MedicationRef = {
  dci: string
  dose: string
  form: string
}

export type SpecialityRef = {
  fr: string
  en: string
  mvp?: boolean
}

export type RxLine = { med: string; poso: string; duree: string }
export type LaboLine = { name: string }
export type ImgLine = { name: string; region?: string }
export type RefLine = { spec: string; reason?: string }

export type AppointmentNature = "consultation" | "domicile"
export type AppointmentStatus = "confirmed" | "cancelled"

export type Appointment = {
  id: string
  patientId: string
  date: string
  start: string
  end: string
  motif: string
  nature: AppointmentNature
  status: AppointmentStatus
  note?: string
}

export type ConsultationDraft = {
  note: {
    motif: string
    exam: string
    diags: DiagnosisRef[]
    cat: string
  }
  vitals: {
    temp: string
    ta: string
    pouls: string
    spo2: string
    poids: string
  }
  rx: RxLine[]
  labo: LaboLine[]
  img: ImgLine[]
  ref: RefLine[]
}
