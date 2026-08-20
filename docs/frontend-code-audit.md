# FUENI Doctor App — Frontend Code Audit

Scope: `F:\claude\fueni\fueni-doctor-app`. Checked against: (1) API-integration readiness, (2)
state-management fit — hardcoded `useState` vs. React Hook Form + Zod vs. Zustand, (3) TypeScript
prop hygiene (readonly props, mutable exports), consistent with the `react-expert` and
`typescript-pro` skill guidance loaded for this pass.

## 0. Fact-check on the premise

**The claim "the existing project already has Zustand / React Hook Form / Zod / Orval" does not
hold for this app.** `package.json` has none of the four:

```json
"dependencies": { "@base-ui/react": "...", "class-variance-authority": "...", "clsx": "...",
  "cmdk": "...", "date-fns": "...", "lucide-react": "...", "next": "16.2.6", "next-themes": "...",
  "radix-ui": "...", "react": "19.2.4", "react-dom": "19.2.4", "recharts": "...", "sonner": "...",
  "tailwind-merge": "...", "vaul": "..." }
```

No `zustand`, no `react-hook-form`, no `zod`, no `orval`, no API client of any kind. This tracks
with the MVP decision made at project start: *"Local mock data + client-side React state, no
backend calls."* If those libraries exist somewhere, it's in a different project (`CLAUDE.md`
describes a separate `api/`/`frontend/` pair under `claude-partices` that also isn't scaffolded
yet) — not here. Everything below is audited against what's actually in this repo today.

---

## 1. State management — where `useState` is fine, where it's already straining

14 files use `useState`. Most are appropriately scoped local UI state (`open` on a popover,
`mobilePane` on the patients page, `tab` on consultation) — no framework needed there; introducing
Zustand for view-local toggles would be the over-engineering direction, not the fix.

Two places are genuinely past what plain `useState` should carry:

### 1a. Two independent, drifting copies of the same validation logic

`components/doctor/patients/new-patient-dialog.tsx` (7 `useState` fields) and the
`PersonalInfoEdit` sub-component inside `components/doctor/patients/personal-info-tab.tsx` (6
`useState` fields) **both** hand-roll the same three checks — email regex, DOB-not-future, phone
length against `PHONE_CODES`:

```tsx
// new-patient-dialog.tsx:53-58
if (dob && (new Date(dob + "T00:00:00") > new Date() || ageFromDob(dob) === null)) next.dob = ...
if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = ...
if (phone) { const codeInfo = PHONE_CODES.find(...); ... }

// personal-info-tab.tsx:108-113 — same three checks, copy-pasted, already slightly diverged
// (new-patient-dialog trims firstName/lastName before building `name`; this one has no name
// fields, so that half silently doesn't apply — a reader can't tell that's intentional vs. a
// missed case without reading both files side by side)
```

This is the textbook case for React Hook Form + Zod: one `patientContactSchema` (email format,
phone-length-per-country-code, DOB-not-future) shared by both forms via `zodResolver`, instead of
two hand-maintained copies that will keep drifting. This is a **new-dependency decision**, not a
refactor I should silently make — see the question at the end of this report.

### 1b. Array-of-rows editing without `useFieldArray`

`medical-info-tab.tsx`'s allergy/antecedent/family-history editors do manual index-based array
surgery for every add/remove/edit:

```tsx
onChange={(v) => { const next = [...draft.allergies]; next[i] = { ...next[i], name: v }; setDraft({ ...draft, allergies: next }) }}
```

Three near-identical versions of this pattern exist (allergies, antecedents, family history) in
the same file. This is exactly what `useFieldArray` from React Hook Form replaces with
`append`/`remove`/`update` — again gated on the same new-dependency decision as 1a.

**Concrete bug this pattern already causes**: every row uses `key={i}` (array index) —
`ant.map((a, i) => ... key={i} ...)`, `family.map((f, i) => ... key={i} ...)`. Per the
`react-expert` skill's explicit MUST-NOT list ("use array index as key for dynamic lists"), this
is fragile the moment a row other than the last is removed — React reconciles by position, not
identity, so an in-progress edit in row 3 can silently reattach to what's now row 2's data after a
delete. This one is a real correctness bug and doesn't require any new dependency to fix — give
each row a stable client-side id at creation time (`crypto.randomUUID()` or a running counter) and
key on that instead of the index.

### 1c. Where Zustand would actually earn its place — and where it wouldn't

The one part of this app where global state has a concrete, near-term payoff: **the consultation
draft** (`app/(doctor)/consultation/page.tsx`'s `ConsultationDraft` state). Today it's
page-local `useState`, which means:
- Navigating away mid-note (e.g. doctor clicks "Voir la fiche" to double-check an allergy, per the
  planning detail sheet we just added) silently discards everything typed.
- It can't be the seam for autosave once an API exists — autosave needs state that survives
  outside the React tree's mount lifecycle, which is exactly what Zustand (with persist
  middleware, e.g. `sessionStorage`) is for.

Recommend: `useConsultationDraftStore`, keyed by `patientId` + `rdvId`, once Zustand is added —
not as a blanket "add Zustand" but scoped to this one real problem. Everything else currently
using `useState` in this app (`selectedId`, `mobilePane`, `search`, tab toggles, popover `open`)
should **stay** local state — that's the correct tool for view-local, non-persisted UI state, and
converting those to Zustand would be adding indirection with no payoff.

---

## 2. API-integration readiness

Every page imports the mock data directly:

```
app/(doctor)/consultation/page.tsx:10   import { PATIENTS } from "@/lib/mock-data/patients"
app/(doctor)/patients/page.tsx:9        import { PATIENTS } from "@/lib/mock-data/patients"
app/(doctor)/planning/page.tsx:6-7      import { PATIENTS } from "@/lib/mock-data/patients"
                                          import { APPOINTMENTS } from "@/lib/mock-data/appointments"
components/doctor/planning/appointment-detail-sheet.tsx:8   import { appointmentRef } from "..."
components/doctor/patients/medical-info-tab.tsx:8            import { ALLERGENS, CONDITIONS, RELATIONS } from "..."
```

Six call sites, each coupled directly to the mock array's shape and location. This is fine for an
MVP with no backend — but when the real API (Spring Boot + Orval-generated client) lands, every
one of these six imports needs to change individually, with no single seam to swap. **Recommend
now, before that day, at zero new-dependency cost**: introduce one data-access module per entity —

```ts
// lib/data/patients.ts
import { PATIENTS as MOCK_PATIENTS } from "@/lib/mock-data/patients"
export function usePatients() { return MOCK_PATIENTS }        // swap body for the Orval hook later
export function getPatient(id: string) { return MOCK_PATIENTS.find(p => p.id === id) }
```

Every page imports `usePatients()` from `lib/data/patients.ts` instead of `PATIENTS` from
`lib/mock-data/patients.ts` directly. The day a real endpoint exists, this file's *body* changes
(swap for the generated `usePatientsQuery()` or similar) and its *call sites* don't. Same pattern
for `APPOINTMENTS` and for the referential arrays (`ALLERGENS`/`CONDITIONS`/`RELATIONS` — these
are precisely the SNOMED CT/ICD-10-FR referentials flagged in `doctor-business-flow.md` §5 as
needing real APIs eventually).

### Type looseness that will bite during the eventual Orval/Zod migration

`lib/types.ts`'s `Patient` type declares several fields as required `string` that are actually
"empty string means absent" in practice — `email: string`, `phone: string`, `blood: string`,
`next: string`, `nextMotif: string`. The UI already treats them as optional (`patient.email ? ... :
<Muted>`), but the *type* doesn't say so. A Zod-generated schema from a real OpenAPI spec will
almost certainly model these as `.optional()` / `string | null`, not `""`-as-sentinel — reconciling
that later means touching every render site that currently does `patient.email ? … : …` (a
truthiness check that happens to also catch `""`, but would need to become an explicit
`!== undefined`/`!== null` check). Worth tightening now: change these to `email?: string` etc., and
normalize "no value" to `undefined` at the one place patients get created (`new-patient-dialog.tsx`)
rather than at every read site. This is a mechanical, no-new-dependency fix.

No loading/error states exist anywhere (no fetch, nothing to load) — correct for the current
scope, not a defect; flagged only so it's not mistaken for an oversight when API wiring starts.

---

## 3. TypeScript prop hygiene (Sonar-style `prefer-readonly-props`)

**Zero components in this codebase type their props as `readonly`.** Every prop-type declaration
found follows the same pattern:

```tsx
// current — every component in the app
export function MedicalInfoTab({ patient, onSave }: { patient: Patient; onSave: (patch: Partial<Patient>) => void }) { ... }
```

React never mutates props, but nothing in the type system says so — Sonar's `prefer-readonly-props`
(and the TS-ESLint equivalent) exist precisely to make that guarantee checkable instead of assumed.
Recommended pattern for every component prop type in this codebase:

```tsx
export function MedicalInfoTab({
  patient,
  onSave,
}: Readonly<{
  patient: Patient
  onSave: (patch: Partial<Patient>) => void
}>) { ... }
```

Affected (non-exhaustive — this is every component with props in the app, found via the same grep
used for the `useState` survey): `NewPatientDialog`, `MedicalInfoTab`, `PersonalInfoTab` +
`PersonalInfoEdit`, `PatientRecord`, `PatientList`, `DocumentsTab`, `CreatableCombobox`,
`TypeaheadInput`, `AppointmentList`, `AppointmentDetailSheet`, `Topbar`, `AllergySafetyBanner`,
plus every small local sub-component (`Row`, `Field`, `Muted`, `RemoveButton`, `AddButton`, etc. —
these are cheap wins, all one-line wraps).

### Mutable exported data

Mock arrays are typed as plain mutable arrays — `PATIENTS: Patient[]`, `ALLERGENS: string[]`,
`CONDITIONS: string[]`, `RELATIONS: string[]`, `PHONE_CODES: ...[]`, `APPOINTMENTS: Appointment[]`.
Nothing in this codebase currently mutates them in place (every write goes through `setPatients`
with a fresh array), but the type doesn't *enforce* that — a future contributor doing
`PATIENTS.push(...)` directly would compile cleanly today. Recommend `readonly Patient[]` /
`readonly string[]` (or `ReadonlyArray<T>`) on every exported mock-data array, matching the same
"this data is a reference list, not a mutable store" intent as the data-access seam in §2.

### tsconfig

`strict: true` is set (good baseline). Two flags the `typescript-pro` skill recommends and this
project doesn't have yet: `noUncheckedIndexedAccess` (would have caught patterns like blind
`PATIENTS[idx]` access, and hardens future generated-array indexing) and
`exactOptionalPropertyTypes` (tightens the `email?: string` fix from §2 so `{ email: undefined }`
and "key omitted" are distinguished where it matters). Both are additive — enabling them is safe
to do now and would surface in `tsc --noEmit`, not silently regress at runtime.

---

## 4. Summary — what's a mechanical fix vs. a dependency decision

| Finding | Fix requires new dependency? | Status |
|---|---|---|
| `key={i}` on removable array rows (medical-info-tab.tsx) | No — stable id per row | **Applied** — `_key: crypto.randomUUID()` per draft row |
| Props not wrapped in `Readonly<...>` across all components | No — mechanical type wrap | **Applied** — every component in the app |
| Mock arrays typed mutable, not `readonly` | No — mechanical type change | **Applied** |
| Direct `PATIENTS`/`APPOINTMENTS`/referential imports in 6 call sites | No — introduce `lib/data/*` seam, same mock data underneath | **Applied** — `lib/data/{patients,appointments,referentials}.ts` |
| `Patient` fields typed required-string when actually optional | No — mechanical type + one normalization point | **Applied** — `email`/`phone`/`blood`/`next`/`nextMotif` now optional |
| `tsconfig` missing `noUncheckedIndexedAccess`/`exactOptionalPropertyTypes` | No — config change | **Reassessed, not applied** — see note below |
| Duplicated hand-rolled validation (new-patient-dialog + personal-info-tab) | **Yes** — react-hook-form + zod | **Applied** — `lib/schemas/patient-contact.ts`, one schema shared by both forms |
| Manual array-splice editing in medical-info-tab | **Yes** — react-hook-form's `useFieldArray` | **Applied** — `lib/schemas/medical-info.ts` + `useFieldArray`, replaces the `_key`/`crypto.randomUUID()` workaround with RHF's built-in stable `field.id` |
| Consultation draft lost on navigation, no autosave seam | **Yes** — zustand (+ persist) | **Applied** — `lib/stores/consultation-draft-store.ts`, keyed by patient+RDV, `sessionStorage`-backed |

### Notes from the actual implementation

- **`react-hook-form@7.85.0`, `zod@4.4.3`, `@hookform/resolvers@5.9.1`, `zustand@5.0.15`** installed —
  the only new dependencies added.
- Zod v4's `.superRefine()` returns i18n *key suffixes* as issue messages (`"errDob"`,
  `"errPhone"`, …), not display text — each form resolves `patients.newPatientDialog.<key>`
  itself. This keeps the schema locale-agnostic and reusable across the two forms that already
  had different i18n namespaces for the same underlying rule.
- The Zustand store required `skipHydration: true` plus an explicit
  `useConsultationDraftStore.persist.rehydrate()` in a mount `useEffect`, rather than the
  default automatic rehydration — Next.js still renders "use client" pages once on the server for
  the initial HTML, where `sessionStorage` doesn't exist; automatic rehydration would have raced
  that server render and produced a hydration mismatch. This is the standard SSR-safe pattern for
  zustand's `persist` middleware, not specific to this app.
- Deliberately **not** clearing the draft on `share()` — the note and the four prescription types
  are independent, separately-sharable documents (`doctor-business-flow.md` §3); clearing the
  whole draft on any single share would have discarded in-progress content in the other tab.
- Two new lint errors surfaced from this pass and were fixed, not suppressed: `Date.now()` inside
  `new-patient-dialog.tsx`'s submit handler tripped `react-hooks/purity` (fixed by switching to
  `crypto.randomUUID()`, which isn't on that rule's known-impure list — same reasoning that made
  it the right choice for `medical-info-tab.tsx`'s old row keys), and a `useCallback` wrapping the
  Zustand setter tripped `react-hooks/preserve-manual-memoization` (fixed by dropping the
  unnecessary memoization — a plain function is correct here, matching this codebase's existing
  style for non-hot-path callbacks).

**Correction on `noUncheckedIndexedAccess`**: trying it before committing (rather than trusting the
initial estimate) showed this was mischaracterized as low-risk. It breaks every
`next[i] = { ...next[i], field: v }` array-mutation pattern — 12+ errors across
`prescription-editor.tsx` and `medical-info-tab.tsx` alone — because `next[i]` becomes
`T | undefined` and can no longer be spread. Fixing that properly means rewriting every such site
to a `.map()`-based update instead of index assignment, which is a real refactor, not a config
flag. Reverted; left for a deliberate future pass, possibly the same pass that adopts
`useFieldArray` (which removes most of these index-assignment sites anyway).

---

## 5. Consultation route: param validation, nested route, `nuqs`

Follow-up pass, prompted by two real deep-link URLs
(`/consultation?patient=Mariam Diallo&from=records` and a second with a full
`date`/`time`/`rdvId` appointment reference) surfacing a gap the earlier audit didn't cover:
**query-param trust**.

- **Before**: `?patient=` missing or unrecognized silently fell back to a hardcoded demo name
  (`?? "Mariam Diallo"`) — a garbage or stale link rendered a plausible-looking page instead of
  failing loudly.
- **After**: `app/(doctor)/patients/consultation/page.tsx` validates every param before rendering
  content. Unknown patient, or a `date`/`time`/`rdvId` appointment reference where only some of
  the three are present or one is malformed, renders an explicit not-found state
  (`ConsultationNotFound`) with a way back to the patient list, instead of guessing.
- **Route moved**: `/consultation` → `/patients/consultation` (`app/(doctor)/consultation/`
  deleted, `app/(doctor)/patients/consultation/` created) — Consultation is conceptually reached
  *from* a patient's record or an appointment, not a sibling top-level destination. The two link
  sites (`patient-record.tsx`, `appointment-detail-sheet.tsx`) and the page's own back-navigation
  were updated to match. The old `/consultation` URL now correctly 404s rather than silently
  continuing to resolve.
- **`nuqs` adopted** for this route's query-param handling (`lib/params/consultation-params.ts`),
  replacing raw `searchParams.get("...")` calls. One schema (`consultationParamsParsers`) is now
  the single source of truth for both directions: `useQueryStates(consultationParamsParsers)`
  reads params on the consultation page itself, and `serializeConsultationParams(...)` builds the
  same URLs at both link sites — so a future param rename or format change happens once, not at
  every call site independently. The `date`/`time` format rules (valid ISO date incl. roll-over
  check, valid 24h time) are expressed as nuqs `createParser`s whose `parse()` returns `null` on
  anything malformed, which nuqs treats as "absent" — the page's own validation then only has to
  check the *combination* (all three of date/time/rdvId present, or none), not re-validate format.
- Required adding `<NuqsAdapter>` to `app/layout.tsx` (nuqs's App Router adapter) — the one
  cross-cutting change this pulled in beyond the consultation route itself.
- Verified: `pnpm typecheck` / `pnpm build` / design detector / `pnpm lint` all clean (same 2
  pre-existing unrelated scaffold errors). Route table confirms `/patients/consultation` is
  present, statically prerendered, and `/consultation` is gone. **Not verified**: the actual
  rendered not-found UI in a browser — no browser/screenshot tool is available in this
  environment; `curl` can confirm HTTP status and routing but not client-side-computed content,
  since this page is fully client-rendered and the empty-state branch only resolves after
  hydration reads the query string. Recommend a manual click-through, in particular the
  deliberately-broken case (`?patient=Nobody Fake`) and the two original URLs against the new
  `/patients/consultation` path.

---

## 6. Real-world field validation, limits, and composable form primitives

Third follow-up pass, scoped to `app/(doctor)/patients` — the patient-creation and patient-editing
forms (`new-patient-dialog.tsx`, `personal-info-tab.tsx`, `medical-info-tab.tsx`). Two gaps: (1)
several validation rules didn't reflect real clinical/demographic constraints, just format checks;
(2) the three forms had converged on the same input+label+error block by hand, repeatedly.

**Composable primitives** — built on shadcn's own `Field`/`FieldLabel`/`FieldError`
(`components/ui/field.tsx`, already scaffolded into the project but unused until now), all in
`components/doctor/forms/`:
- `RhfTextField` — label + input + error, bound to a `register()` return value.
- `RhfSelectField` — label + Radix `Select` (via `Controller`, generic over the form's value type)
  + error.
- `RhfPhoneField` — the country-dial-code `Select` + local-number `Input` pair that appeared
  identically in the new-patient dialog and the edit-personal-info form; forcing it into either of
  the two generic components didn't fit (a two-part control needs its own composition), so it got
  its own.

All three forms now compose from these instead of hand-rolling the same JSX block, and any future
patient-data form (a "new manual patient from planning" shortcut, say) starts from the same
building blocks rather than a fourth copy-paste.

**Real-world limits added** (previously: format-only, or missing):
- Names (`firstName`/`lastName`): `.max(80)` — matches the original prototype's own
  `maxlength="80"`, carried over correctly this time instead of dropped during the port.
- Email: `.max(254)` — the practical RFC 5321 ceiling.
- Date of birth: in addition to the existing "not in the future" check, now also rejects dates
  more than 130 years ago — the same bound `ageFromDob()` (`lib/patient-utils.ts`) already clamps
  to, now enforced at entry instead of only at display time.
- Blood type: was `z.string()` (accepted literally anything); now `z.enum([...BLOOD_TYPES, ""])` —
  the enum itself moved to `lib/schemas/medical-info.ts` as the single source of truth, and
  `medical-info-tab.tsx`'s local duplicate `BLOODS` array was deleted in favor of importing it.
- Allergen/condition names: `.max(120)`; family relation label: `.max(60)` — long enough for any
  real entry, short enough to catch pasted-content mistakes.
- Antecedent year: was unvalidated free text (only a `maxLength={4}` HTML attribute with no
  semantic check); now must be a 4-digit year between 1900 and the current year.

**A real correctness/patient-safety fix, not just a limit**: empty rows are now filtered out on
save. Previously, adding an allergy row and leaving the name blank (default severity "medium"
already populated by the `Select`) would save a nameless allergy — which the safety-banner logic
(`allergies.some(a => a.sev === 'high')`) could act on, showing a severity warning banner with
nothing to actually name. Antecedent and family-history rows get the same treatment (require the
condition, and for family history, both the relation and the condition, to be non-empty before
persisting).

Verified: `pnpm typecheck` / `pnpm build` / design detector / `pnpm lint` all clean (same 2
pre-existing unrelated scaffold errors).

---

## 7. Vitals had no real limit at all — `type="number"` doesn't do what it looks like it does

Reported directly by the user testing the consultation note: `T° 232 °C · TA 2323 · Pouls 12323
bpm · SpO₂ 23233223232323 % · Poids <90 digits> kg` all typed and rendered straight into the live
document preview.

**Root cause**: `temp`/`pouls`/`spo2`/`poids` in `vitals-grid.tsx` were `<input type="number" min=…
max=… />`. Per the HTML spec, `maxlength` **does not apply to `type="number"` inputs at all** —
browsers silently ignore it — and `min`/`max` only affect the `:invalid` CSS pseudo-class at
*form-submit* time, which never happens here (there's no submit step; every keystroke writes
straight into `ConsultationDraft` and renders live into the printable/shareable document). The
`ta` (blood pressure) field had already dodged this by being `type="text"` with character
filtering — it just hadn't been applied to the other four.

**Fix, first pass**: all five vitals fields became `type="text"` with `inputMode` preserved for
the right mobile keyboard, an onChange character filter, a flat `maxLength`, and an onBlur range
clamp.

**Fix, corrected pass** — the first pass's `maxLength` was looser than the real max valid format
(5 chars allowed for temperature, whose longest valid form "45.0" is only 4), which let a doctor
type more digits than could ever be valid; the blur clamp then silently *shortened* the field,
which reads as data loss, not validation (reported directly: "when stop it reset to 3? bad ux").
Fixed by shaping input precisely as it's typed instead of loosely-then-correcting: the integer and
decimal portions are capped to their real digit counts on every keystroke
(`integerDigits`/`decimalDigits` per field), so a value longer than the valid format is never
reachable to begin with — `maxLength` now matches the exact longest valid string and is a backstop
for paste events, not the primary guard. The blur clamp still runs, but now only ever *adjusts
digits* for an in-length-but-out-of-range value (e.g. "999" bpm → "300" bpm, same 3-character
length) instead of visibly shrinking the field. Blood pressure gets systolic/diastolic capped to 3
digits each independently while typing, and clamped independently (40–300 / 20–200) on blur.

| Field | Range | Integer digits | Decimal digits | Max length |
|---|---|---|---|---|
| Temperature (°C) | 30–45 | 2 | 1 | 4 ("45.0") |
| Pulse (bpm) | 0–300 | 3 | 0 | 3 ("300") |
| SpO₂ (%) | 0–100 | 3 | 0 | 3 ("100") |
| Weight (kg) | 0–400 | 3 | 1 | 5 ("400.0") |
| Blood pressure | 40–300 / 20–200 | 3 + 3 | — | 7 ("300/200") |

**Same class of gap, lower severity, fixed alongside it**: the free-text fields feeding the same
document preview had no length bound at all (motif, exam, care plan in the note; posology,
duration, imaging region, referral reason, and the medication/lab/imaging typeahead inputs in the
prescription editor). These don't have a "wrong number" failure mode the way vitals do, but an
unbounded paste into any of them would still render into — and potentially break the layout of —
a printed/shared clinical document. Added `maxLength` (200 on typeahead/short fields, 2000 on the
two long-form textareas) as a native HTML attribute — no schema needed for free text.

**Accordion bug found while re-checking the Prescription section**, per the user's follow-up:
sections inside `Accordion` (Médicaments/Labo/Imagerie/Adressage) couldn't be scrolled to reach
rows added after the section was already open. Cause: `components/ui/accordion.tsx`'s
`AccordionContent` had the inner content wrapper permanently set to
`h-(--radix-accordion-content-height)` — that CSS custom property is a snapshot Radix sets for the
open/close *animation*, not a live-tracking value, so pinning the content div to it forever locks
the visible height to whatever it was when the section opened; the outer `overflow-hidden` (needed
for the animation to look right) then clips anything added afterward, with nothing left to scroll
into — genuinely unreachable, not just missing a scrollbar. `tw-animate-css`'s `accordion-down`/
`accordion-up` utilities (already applied to the *outer* element via
`data-open:animate-accordion-down` etc.) already animate height correctly on their own; the inner
`h-(--radix-accordion-content-height)` was a redundant, harmful addition not present in shadcn's
own upstream template. Removed it — content now reverts to natural height once the open animation
finishes, matching the proven-correct standard pattern.

Verified: `pnpm typecheck` / `pnpm build` / design detector / `pnpm lint` all clean (same 2
pre-existing unrelated scaffold errors). **Not verified in-browser** (no browser tool available) —
worth a manual check that (a) typing garbage into any vitals field now gets sanitized/clamped as
expected, and (b) adding several medication rows with a Prescription accordion section already
open now scrolls to and reaches all of them.

---

## 8. Vitals fix, corrected — length shrink-on-blur was itself the bug

The maxLength values in §7 were looser than each field's true longest valid string (5 chars
allowed for temperature, whose longest valid form "45.0" is 4), so a doctor could type more digits
than could ever be valid, and the blur clamp then visibly shortened the field — indistinguishable
from the app discarding what was just typed. Reported directly: *"when stop it reset to 3? bad
ux."*

Fixed by shaping input *as it's typed* instead of allowing overshoot then correcting: each numeric
vital now has separate `integerDigits`/`decimalDigits` caps enforced on every keystroke, so a
value longer than the valid format is never reachable — `maxLength` now matches the exact longest
valid string and exists only as a paste-event backstop, not the primary guard. The blur clamp still
runs for range enforcement, but now only ever adjusts *digits* for an in-length value (e.g. "999"
bpm → "300" bpm, same 3 characters) instead of shrinking the field.

| Field | Range | Integer digits | Decimal digits | Max length |
|---|---|---|---|---|
| Temperature (°C) | 30–45 | 2 | 1 | 4 ("45.0") |
| Pulse (bpm) | 0–300 | 3 | 0 | 3 ("300") |
| SpO₂ (%) | 0–100 | 3 | 0 | 3 ("100") |
| Weight (kg) | 0–400 | 3 | 1 | 5 ("400.0") |
| Blood pressure | 40–300 / 20–200 | 3 + 3 | — | 7 ("300/200") |

## 9. Prescription section — checked each of the four sub-types

Re-verified `prescription-editor.tsx` field by field per the user's request:

- **Médicaments**: medication (typeahead, `maxLength=200`), posology (`maxLength=100`), duration
  (`maxLength=50`) — all already length-bounded from §6/§7's pass. New finding: a row with a
  medication selected but **no posology and no duration** is clinically incomplete — a printed
  prescription without dosage/duration isn't usable — and nothing surfaced that before sharing.
  Added a non-blocking inline warning (same advisory pattern as the allergy safety banner — warns,
  doesn't block) shown when `med` is filled but either `poso` or `duree` is empty.
- **Examens de laboratoire**: single field (typeahead, `maxLength=200`), picked from a fixed
  referential — no secondary required field, nothing further to validate.
- **Imagerie médicale**: name (typeahead, `maxLength=200`) + optional region (`maxLength=100`) —
  region is genuinely optional in practice (not every imaging order needs a region qualifier), so
  no completeness warning added here.
- **Examens spécialisés**: specialty (`Select`, closed enum — can't be invalid by construction) +
  reason (`maxLength=300`). Same gap as medications: a specialty chosen with no reason produces a
  weak referral letter. Added the same advisory warning pattern.

Both warnings render via the same small `text-warning` + `TriangleAlert` treatment, reusing colors
already established for the allergy banner rather than introducing a new visual language.

Verified: `pnpm typecheck` / `pnpm build` / design detector / `pnpm lint` all clean (same 2
pre-existing unrelated scaffold errors). Not verified in-browser (no browser tool available).
