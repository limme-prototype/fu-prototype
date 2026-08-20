import { createParser, createSerializer, parseAsString } from "nuqs"

function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const [, y, mo, d] = match
  const year = Number(y)
  const month = Number(mo)
  const day = Number(d)
  const date = new Date(year, month - 1, day)
  // Catches roll-over dates a naive regex misses (e.g. 2026-02-30 parsing as March 2nd).
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

/** `?date=` — parses to `null` (nuqs's "absent" value) on anything malformed, instead of
 *  passing a garbage string through for the page to re-validate itself. */
const isoDateParser = createParser({
  parse: (value) => (isValidIsoDate(value) ? value : null),
  serialize: (value) => value,
})

/** `?time=` — same "malformed → absent" contract as the date parser. */
const timeParser = createParser({
  parse: (value) => (isValidTime(value) ? value : null),
  serialize: (value) => value,
})

/**
 * The full set of query params the Consultation route (`/patients/consultation`)
 * accepts, all optional. Reading/writing these anywhere in the app should go through
 * this shared definition rather than raw `searchParams.get("...")` calls, so the
 * date/time format rules live in exactly one place — see docs/frontend-code-audit.md.
 */
export const consultationParamsParsers = {
  patient: parseAsString,
  motif: parseAsString,
  from: parseAsString,
  date: isoDateParser,
  time: timeParser,
  rdvId: parseAsString,
}

/** Builds a `/patients/consultation?...` URL from the same schema used to read it back
 *  — link-building sites (planning, patient records) should use this instead of
 *  hand-rolled `encodeURIComponent` + template-string concatenation. */
export const serializeConsultationParams = createSerializer(consultationParamsParsers)
