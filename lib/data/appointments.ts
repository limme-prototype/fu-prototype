import { APPOINTMENTS, appointmentRef } from "@/lib/mock-data/appointments"
import type { Appointment } from "@/lib/types"

/**
 * Data-access seam for appointments — same swap-later intent as lib/data/patients.ts.
 */
export function useAppointments(): readonly Appointment[] {
  return APPOINTMENTS
}

export { appointmentRef }
