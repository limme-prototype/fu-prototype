export type PhoneCode = { dial: string; flag: string; len: number }

export const PHONE_CODES: readonly PhoneCode[] = [
  { dial: "+221", flag: "🇸🇳", len: 9 },
  { dial: "+225", flag: "🇨🇮", len: 10 },
  { dial: "+223", flag: "🇲🇱", len: 8 },
  { dial: "+229", flag: "🇧🇯", len: 8 },
  { dial: "+228", flag: "🇹🇬", len: 8 },
  { dial: "+226", flag: "🇧🇫", len: 8 },
  { dial: "+227", flag: "🇳🇪", len: 8 },
  { dial: "+237", flag: "🇨🇲", len: 9 },
  { dial: "+243", flag: "🇨🇩", len: 9 },
]

export function splitPhone(phone: string): { cc: string; local: string } {
  const match = PHONE_CODES.find((c) => phone.startsWith(c.dial))
  if (match) return { cc: match.dial, local: phone.slice(match.dial.length).trim() }
  return { cc: "+221", local: phone.replace(/^\+\d+\s*/, "") }
}
