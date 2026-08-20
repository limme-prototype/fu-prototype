import type { Appointment } from "@/lib/types"

function isoDaysFromNow(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")
}

// Demo schedule anchored to "today" at load time (not a fixed historical date) so the
// Today / Upcoming grouping in the planning list always demonstrates correctly.
export const APPOINTMENTS: readonly Appointment[] = [
  {
    id: "apt1",
    patientId: "p1",
    date: isoDaysFromNow(0),
    start: "09:00",
    end: "09:30",
    motif: "Consultation générale",
    nature: "consultation",
    status: "confirmed",
    note: "Fatiguée depuis une dizaine de jours, maux de tête fréquents le matin.",
  },
  {
    id: "apt2",
    patientId: "p2",
    date: isoDaysFromNow(0),
    start: "11:00",
    end: "11:30",
    motif: "Suivi tension artérielle",
    nature: "consultation",
    status: "confirmed",
  },
  {
    id: "apt3",
    patientId: "p3",
    date: isoDaysFromNow(1),
    start: "14:00",
    end: "14:45",
    motif: "Pansement post-opératoire",
    nature: "domicile",
    status: "confirmed",
  },
  {
    id: "apt4",
    patientId: "p2",
    date: isoDaysFromNow(3),
    start: "10:00",
    end: "10:30",
    motif: "Contrôle bilan lipidique",
    nature: "consultation",
    status: "confirmed",
  },
  {
    id: "apt5",
    patientId: "p1",
    date: isoDaysFromNow(7),
    start: "09:30",
    end: "10:00",
    motif: "Renouvellement ordonnance",
    nature: "consultation",
    status: "confirmed",
  },
  {
    id: "apt6",
    patientId: "p1",
    date: isoDaysFromNow(2),
    start: "16:00",
    end: "16:30",
    motif: "Consultation générale",
    nature: "consultation",
    status: "cancelled",
  },
]

// Same fallback derivation as the prototype's rdvRef (24-doctor-rendezvous.html openDetail()):
// a stable reference built from the slot itself when there's no online-booking id to reuse.
export function appointmentRef(a: Appointment): string {
  return "RDV-" + a.date.replace(/-/g, "") + "-" + a.start.replace(":", "")
}
