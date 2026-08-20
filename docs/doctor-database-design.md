# FUENI Doctor Domain — Database Design (PostgreSQL)

Companion to [`doctor-business-flow.md`](./doctor-business-flow.md). That doc mapped the three
prototypes' *behavior*; this one turns that behavior into a schema — normalized where correctness
and update-safety matter, selectively denormalized where a doctor's dashboard needs to stay fast
under years of clinical history. Target engine: PostgreSQL (matches the `postgres-pro` skill and
is the natural fit for a Spring Boot / JPA `api/` per `CLAUDE.md`).

---

## 1. Design principles (stated up front, referenced throughout)

1. **OLTP core in 3NF.** Patients, appointments, consultations, prescription lines, documents —
   the data the doctor actively writes — is normalized. No repeating groups, no derived columns
   that can drift from source of truth.
2. **Master data (ICD-10-FR, BDPM, LOINC, RPPS…) is versioned, not mutated in place.** These
   referentials are refreshed from external feeds on a schedule (daily/monthly) independent of
   the app's release cycle. A code's *label* can legally change over time (ANSM updates a drug
   label; ATIH revises an ICD-10-FR wording) — the schema must never let that retroactively alter
   what a signed prescription from 2024 says today.
3. **Clinical documents are append-only.** A consultation note or prescription, once shared with
   a patient, is a legal artifact. The fix is deliberate denormalization: **snapshot** the
   code+label text into the consultation/prescription row at creation time, in addition to
   keeping the normalized FK to the master-data table for search/reporting. This is the single
   most important normalization *exception* in this schema — call it out explicitly in code
   review, don't "clean it up" later.
4. **Dashboard/list reads stay fast via materialized views and targeted indexes, not by
   denormalizing the core tables.** The temptation with a doctor's "today's appointments" /
   "patients with pending documents" widgets is to add summary columns onto `patient` or
   `doctor_account`. Don't — those counts go stale immediately under concurrent writes. Use a
   partial index or a materialized view refreshed on a short interval instead (§5).
5. **Enforce the business rules the prototype only checked in JavaScript, in the database too.**
   `slotConflict()` (24-doctor-rendezvous.html) is a client-side-only overlap check today — trivial
   to defeat with two concurrent tab submissions. PostgreSQL's `EXCLUDE` constraint with
   `btree_gist` makes double-booking *structurally impossible*, not just discouraged (§4.2).

---

## 2. Entity-relationship overview

```mermaid
erDiagram
    DOCTOR_ACCOUNT ||--o{ APPOINTMENT : holds
    DOCTOR_ACCOUNT ||--o{ PRACTICE_LOCATION : registers
    DOCTOR_ACCOUNT ||--o{ APPOINTMENT_LABEL : defines
    DOCTOR_ACCOUNT }o--|| SPECIALTY_REF : "has specialty"

    PATIENT ||--o{ APPOINTMENT : books
    PATIENT ||--o{ CONSULTATION : "seen in"
    PATIENT ||--o{ PATIENT_ALLERGY : has
    PATIENT ||--o{ PATIENT_ANTECEDENT : has
    PATIENT ||--o{ PATIENT_FAMILY_HISTORY : has
    PATIENT ||--o{ SHARED_DOCUMENT : uploads
    PATIENT }o--o| USER_ACCOUNT : "optionally linked to (0..1 per practitioner)"
    USER_ACCOUNT ||--o{ PATIENT : "same login, one dossier per practice"
    PATIENT ||--o| PATIENT_ACCOUNT_LINK_EVENT : "linking audited by"

    APPOINTMENT ||--o| CONSULTATION : documented_by
    APPOINTMENT }o--|| PRACTICE_LOCATION : "held at"
    APPOINTMENT }o--|| APPOINTMENT_LABEL : tagged

    CONSULTATION ||--o{ CONSULTATION_DIAGNOSIS : records
    CONSULTATION ||--o| PRESCRIPTION_MEDICATION : may_generate
    CONSULTATION ||--o| PRESCRIPTION_LAB : may_generate
    CONSULTATION ||--o| PRESCRIPTION_IMAGING : may_generate
    CONSULTATION ||--o| PRESCRIPTION_REFERRAL : may_generate

    PRESCRIPTION_MEDICATION ||--o{ PRESCRIPTION_MEDICATION_LINE : contains
    PRESCRIPTION_LAB ||--o{ PRESCRIPTION_LAB_LINE : contains
    PRESCRIPTION_IMAGING ||--o{ PRESCRIPTION_IMAGING_LINE : contains
    PRESCRIPTION_REFERRAL ||--o{ PRESCRIPTION_REFERRAL_LINE : contains

    CONSULTATION_DIAGNOSIS }o--|| ICD10_CODE : "codes to (snapshot)"
    PRESCRIPTION_MEDICATION_LINE }o--o| BDPM_MEDICATION : "codes to (snapshot)"
    PRESCRIPTION_LAB_LINE }o--o| LOINC_TEST : "codes to (snapshot)"
    PRESCRIPTION_REFERRAL_LINE }o--|| SPECIALTY_REF : targets

    PATIENT_ALLERGY }o--o| SNOMED_ALLERGEN : "codes to (snapshot)"
    PATIENT_ANTECEDENT }o--o| ICD10_CODE : "codes to (snapshot)"
```

Legend: `}o--o|` = optional many-to-one (nullable FK — free-text fallback still allowed, mirroring
the prototype's "creatable combobox" pattern where a value not yet in the referential can be typed
and stored as text pending future codification).

---

## 3. Core OLTP tables (3NF)

### 3.1 Identity & doctor accounts

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS btree_gist; -- EXCLUDE constraints on scalar + range
CREATE EXTENSION IF NOT EXISTS pg_trgm;    -- fuzzy name search

CREATE TABLE user_account (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email           citext UNIQUE NOT NULL,
    phone_e164      text,
    role            text NOT NULL CHECK (role IN ('doctor','patient','admin')),
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE doctor_account (
    id              uuid PRIMARY KEY REFERENCES user_account(id),
    rpps_number     char(11) UNIQUE,          -- French RPPS — 11 digits, verified via ANS
    title           text NOT NULL DEFAULT 'Dr',
    full_name       text NOT NULL,
    specialty_id    uuid NOT NULL REFERENCES specialty_ref(id),
    ordre_body      text,                      -- "Conseil de l'Ordre..." display string
    city            text,
    verified_at     timestamptz,               -- KYC/RPPS verification timestamp; NULL = unverified
    CONSTRAINT rpps_format CHECK (rpps_number ~ '^\d{11}$')
);

CREATE TABLE practice_location (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_account_id uuid NOT NULL REFERENCES doctor_account(id) ON DELETE CASCADE,
    label           text,
    location_type   text NOT NULL CHECK (location_type IN ('cabinet','clinic','home_visit')),
    finess_number   char(9),                   -- only when location_type requires it
    bookable        boolean NOT NULL DEFAULT true,
    address_line    text,
    postal_code     text,
    city            text
);

CREATE TABLE practice_hours (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id     uuid NOT NULL REFERENCES practice_location(id) ON DELETE CASCADE,
    weekday         smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6), -- 0=Mon per prototype's DAY_KEYS
    starts_at       time NOT NULL,
    ends_at         time NOT NULL,
    CONSTRAINT hours_order CHECK (ends_at > starts_at)
);
```

Why `practice_hours` is its own table instead of a JSONB blob (the prototype's
`fueni_pubprofile_v2.locations[].hours` shape): it's queried directly to compute bookable slots
every time the week grid renders. A normalized row-per-range lets Postgres index and range-query
it; a JSONB blob would force the app to deserialize and scan on every render. JSONB is the right
call for genuinely unstructured data (see §3.5 for where it *is* used here) — not for a fixed,
queried, small-cardinality structure like weekly hours.

### 3.2 Patients — two types today, one linkable identity model for tomorrow

The prototype's own copy (`26-doctor-records.html` line 225) names the two patient types
explicitly, and this schema keeps that distinction as the load-bearing concept rather than
flattening it into a generic boolean:

| Type | Prototype term | How created | Can log in? | Personal info editable by doctor? |
|---|---|---|---|---|
| **System patient** | (implicit — `p.manual` absent/false) | Patient self-registers on the FUENI patient app | Yes | No — "patient-managed", read-only (lock icon in the record) |
| **Manual patient** | `manual: true`, badge *"Fiche créée par le praticien"* | Doctor adds via "+ Nouveau patient" in the records screen | No — no account exists yet | Yes — doctor owns the only copy of this data |

The prototype's own note on the "Nouveau patient" form is the exact spec for the MVP→post-MVP
evolution this schema is designed around: *"Fiche créée par le praticien — non rattachée à un
compte FUENI (rattachement possible si le patient s'inscrit)"* — not rattached to an account
**yet**, linkable later if the patient registers. That "later" is the part worth designing for
now, even though nothing calls it in the MVP.

```sql
CREATE TABLE patient (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_account_id uuid REFERENCES user_account(id),           -- NULL = manual patient, unlinked
    doctor_account_id uuid NOT NULL REFERENCES doctor_account(id),  -- owning practice/dossier (see §6 multi-tenant note)
    first_name      text NOT NULL,
    last_name       text NOT NULL,
    dob             date,
    sex             char(1) CHECK (sex IN ('M','F')),
    phone_e164      text,
    email           citext,
    blood_type      text CHECK (blood_type IN ('O+','O-','A+','A-','B+','B-','AB+','AB-')),
    profession_pcs_code text REFERENCES pcs_profession_ref(code),
    profession_free_text text,   -- creatable-combobox fallback before PCS codification
    created_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT dob_not_future CHECK (dob IS NULL OR dob <= CURRENT_DATE)
);

-- One linked dossier per (account, practice) — NOT a global unique on user_account_id.
-- A self-registered patient can be seen by several doctors; each keeps their own dossier
-- (their own allergy notes, their own dossier number), same login across all of them.
CREATE UNIQUE INDEX uq_patient_account_per_practice
    ON patient (user_account_id, doctor_account_id) WHERE user_account_id IS NOT NULL;

-- Fuzzy name search backing the "Rechercher un patient…" combobox (24, 26)
CREATE INDEX idx_patient_name_trgm ON patient USING gin ((first_name || ' ' || last_name) gin_trgm_ops);
CREATE INDEX idx_patient_doctor_account ON patient (doctor_account_id);
```

**Why one `patient` table instead of `patient_system` / `patient_manual` as separate tables:**
every other table in this schema (`appointment`, `consultation`, `patient_allergy`,
`shared_document`, …) needs to reference "the patient" without caring which type it is — a
consultation is booked against a dossier, full stop. Two tables would force either a polymorphic
FK (an anti-pattern: no referential-integrity guarantee at the DB level) or duplicating every
child table twice. A single table with a nullable `user_account_id` gives both types the exact
same shape, and — critically for the "easy to link later" goal — **turns account-linking into a
single `UPDATE patient SET user_account_id = :id WHERE id = :dossier_id`, with zero schema
migration and zero data movement**: every `appointment`, `consultation`, `patient_allergy` row
already points at `patient.id`, which never changes. This is the concrete payoff of designing the
identity model now even though MVP doesn't call the linking flow yet.

`user_account_id IS NULL` is exactly the prototype's `patient.manual === true` flag. Editability
rules from the business-flow doc (personal info editable only when `manual`) become: **editable
iff `user_account_id IS NULL`** — enforced at the application layer (an authorization rule, not a
data-integrity one), and it flips automatically the moment a link is set — no separate "lock this
record" step needed.

#### Post-MVP: the linking event itself, audited

Don't design the linking flow's business logic now (out of scope for MVP), but do reserve the one
table it will need — cheap to add up front, expensive to retrofit once manual patients exist in
production with no trace of how they came to be linked:

```sql
CREATE TABLE patient_account_link_event (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id      uuid NOT NULL REFERENCES patient(id),
    user_account_id uuid NOT NULL REFERENCES user_account(id),
    matched_by      text NOT NULL CHECK (matched_by IN ('phone','email','dob_name','manual_review')),
    confirmed_by    text NOT NULL CHECK (confirmed_by IN ('patient','doctor','admin')),
    linked_at       timestamptz NOT NULL DEFAULT now()
);
```

This is the audit trail a merge of "doctor's private notes" into "patient's own visible record"
needs to be defensible later (who confirmed the match, and how) — matching-algorithm design
(phone/email/DOB heuristics, confirmation UX) is a post-MVP product decision, but the table it
writes to shouldn't be a rushed add-on once the feature is scoped.

Medical sub-entities are proper child tables (not JSON arrays on `patient`) because each row has
its own lifecycle (added/removed independently, has its own FK to a codified referential):

```sql
CREATE TABLE patient_allergy (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id      uuid NOT NULL REFERENCES patient(id) ON DELETE CASCADE,
    allergen_snomed_id uuid REFERENCES snomed_allergen(id),  -- nullable: free-text fallback
    allergen_label  text NOT NULL,                            -- always populated (coded label or free text)
    severity        text NOT NULL CHECK (severity IN ('high','medium','low')),
    recorded_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_allergy_patient ON patient_allergy (patient_id);
-- Powers the safety-banner query: "any high-severity allergy for this patient?" — partial index, tiny & hot.
CREATE INDEX idx_allergy_severe ON patient_allergy (patient_id) WHERE severity = 'high';

CREATE TABLE patient_antecedent (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id      uuid NOT NULL REFERENCES patient(id) ON DELETE CASCADE,
    icd10_code_id   uuid REFERENCES icd10_code(id),
    condition_label text NOT NULL,
    diagnosed_year  smallint
);

CREATE TABLE patient_family_history (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id      uuid NOT NULL REFERENCES patient(id) ON DELETE CASCADE,
    relation        text NOT NULL,   -- small closed enum, no FK needed (see business-flow doc §5 row 9)
    icd10_code_id   uuid REFERENCES icd10_code(id),
    condition_label text NOT NULL
);
```

### 3.3 Appointments — the double-booking guarantee

```sql
CREATE TABLE appointment_label (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_account_id uuid REFERENCES doctor_account(id), -- NULL = system label (Consultation, Indisponible)
    name            text NOT NULL,
    color_hex       char(7) NOT NULL,
    is_system       boolean NOT NULL DEFAULT false,
    is_block        boolean NOT NULL DEFAULT false,   -- 'Indisponible' semantics
    UNIQUE (doctor_account_id, lower(name))
);

CREATE TABLE appointment (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_account_id uuid NOT NULL REFERENCES doctor_account(id),
    location_id     uuid REFERENCES practice_location(id),
    patient_id      uuid REFERENCES patient(id),        -- NULL for internal events/blocks
    label_id        uuid NOT NULL REFERENCES appointment_label(id),
    title            text,                                -- event title / block reason ("motif" facultatif)
    reason           text,                                -- patient RDV "motif"
    period           tstzrange NOT NULL,                  -- replaces separate starts_at/ends_at
    status           text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled')),
    booked_online    boolean NOT NULL DEFAULT false,
    external_booking_ref text,                            -- online booking's apptId, for idempotent ingestion
    is_home_visit    boolean NOT NULL DEFAULT false,
    created_at       timestamptz NOT NULL DEFAULT now(),

    -- Single-timeline rule from slotConflict(): a practitioner cannot hold two overlapping
    -- CONFIRMED appointments, enforced by Postgres, not just client JS.
    EXCLUDE USING gist (
        doctor_account_id WITH =,
        period WITH &&
    ) WHERE (status = 'confirmed')
);

CREATE INDEX idx_appt_patient ON appointment (patient_id);
CREATE INDEX idx_appt_doctor_account_period ON appointment USING gist (doctor_account_id, period);
-- Idempotent re-ingestion of online bookings (ingestBookings()'s dedup check, done in SQL not app loop)
CREATE UNIQUE INDEX uq_appt_external_ref ON appointment (external_booking_ref) WHERE external_booking_ref IS NOT NULL;
```

Two deliberate departures from a naive 1:1 port of the prototype's `RDV` array:
- `period tstzrange` instead of separate `date/start/end` text columns — lets the `EXCLUDE`
  constraint and range indexes do the overlap math Postgres already optimizes for, instead of
  `slotConflict()`'s O(n) JS loop over every appointment that day.
- Blocks (`nature: 'bloque'`) are **not** exempted from being `appointment` rows — they're
  `appointment` rows with `patient_id IS NULL` and `label.is_block = true`, same as the prototype
  keeps them in the same `RDV` array. The multi-day block group (`bgroup` in the prototype) becomes
  a nullable `block_group_id uuid` column (omitted above for brevity) so "Débloquer" can delete the
  whole range in one statement.

### 3.4 Consultations & prescriptions — normalized structure, snapshotted content

```sql
CREATE TABLE consultation (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id      uuid REFERENCES appointment(id),   -- nullable: note opened outside a booked RDV
    patient_id          uuid NOT NULL REFERENCES patient(id),
    doctor_account_id     uuid NOT NULL REFERENCES doctor_account(id),
    document_ref        text NOT NULL UNIQUE,               -- CONS-YYYYMMDD-HHMM, prototype's CONS_REF
    reason              text,                                -- "motif"
    exam_notes          text,
    plan_notes          text,                                -- "conduite à tenir"
    vitals              jsonb,                               -- {temp, ta, pouls, spo2, poids} — see §3.5
    status              text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','signed')),
    signed_at           timestamptz,                          -- set once; triggers immutability (§4.1)
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_consultation_patient ON consultation (patient_id, created_at DESC);

CREATE TABLE consultation_diagnosis (
    consultation_id     uuid NOT NULL REFERENCES consultation(id) ON DELETE CASCADE,
    icd10_code_id       uuid REFERENCES icd10_code(id),       -- nullable: pre-codification fallback
    code_snapshot        text NOT NULL,                        -- e.g. "J00" — frozen at write time
    label_snapshot        text NOT NULL,                        -- frozen label text, legal record
    PRIMARY KEY (consultation_id, code_snapshot)
);
```

Each of the four prescription types gets its own header + line tables — mirroring the prototype's
explicit design ("chaque type de prescription génère un document distinct"). Medication shown in
full; labo/imaging/referral follow the same shape (line table with a nullable master-data FK plus
a mandatory snapshot column) and are abbreviated:

```sql
CREATE TABLE prescription_medication (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    consultation_id     uuid NOT NULL REFERENCES consultation(id) ON DELETE CASCADE,
    document_ref        text NOT NULL UNIQUE,
    created_at          timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE prescription_medication_line (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    prescription_id     uuid NOT NULL REFERENCES prescription_medication(id) ON DELETE CASCADE,
    bdpm_cis_code       text REFERENCES bdpm_medication(cis_code), -- nullable
    label_snapshot        text NOT NULL,   -- "Amoxicilline 500 mg — gélule"
    posology             text,
    duration              text,
    line_order            smallint NOT NULL
);

CREATE TABLE prescription_lab       (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), consultation_id uuid NOT NULL REFERENCES consultation(id) ON DELETE CASCADE, document_ref text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE prescription_lab_line  (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), prescription_id uuid NOT NULL REFERENCES prescription_lab(id) ON DELETE CASCADE, loinc_code text REFERENCES loinc_test(loinc_num), label_snapshot text NOT NULL, line_order smallint NOT NULL);

CREATE TABLE prescription_imaging       (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), consultation_id uuid NOT NULL REFERENCES consultation(id) ON DELETE CASCADE, document_ref text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE prescription_imaging_line  (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), prescription_id uuid NOT NULL REFERENCES prescription_imaging(id) ON DELETE CASCADE, label_snapshot text NOT NULL, region text, line_order smallint NOT NULL);

CREATE TABLE prescription_referral      (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), consultation_id uuid NOT NULL REFERENCES consultation(id) ON DELETE CASCADE, document_ref text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE prescription_referral_line (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), prescription_id uuid NOT NULL REFERENCES prescription_referral(id) ON DELETE CASCADE, specialty_id uuid NOT NULL REFERENCES specialty_ref(id), reason text, line_order smallint NOT NULL);
```

`document_ref` is `UNIQUE` on every prescription header for the same reason as `consultation`:
each is an independently numbered legal document, exactly matching the prototype's per-type
`buildDoc()` behavior.

### 3.5 Where JSONB is (and isn't) the right call

- `consultation.vitals jsonb` — **appropriate**: a small, per-consultation snapshot
  (`{temp, ta, pouls, spo2, poids}`), never queried by individual field in the app's current scope,
  never joined against. Forcing 5 nullable columns buys nothing; JSONB keeps the row shape flexible
  if a vitals field is added later without a migration.
- `practice_hours` — **not** JSONB (§3.1) — it's queried, ranged, and small-cardinality.
- Shared documents' actual file bytes — **never** in the database (see §6, object storage).

---

## 4. Immutability & the append-only rule

### 4.1 Enforcing "signed = frozen" in Postgres

```sql
CREATE OR REPLACE FUNCTION forbid_edit_after_sign() RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'signed' THEN
    RAISE EXCEPTION 'consultation % is signed and immutable', OLD.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_consultation_immutable
  BEFORE UPDATE ON consultation
  FOR EACH ROW EXECUTE FUNCTION forbid_edit_after_sign();
```

Once `share()` (the prototype's "Partager au patient" action) fires in the real app, the backend
sets `status = 'signed'`. From that point the trigger blocks any further `UPDATE` — a "reopen to
correct a typo" flow must be an explicit **addendum/correction record**, not a mutation, which is
both a defensibility requirement (matches how paper prescriptions work) and a nice side effect for
audit logging (§6).

### 4.2 Why snapshot columns don't violate normalization intent

A purist 3NF read would say `code_snapshot`/`label_snapshot` are redundant with
`icd10_code.code`/`icd10_code.label`. They're not — normalization eliminates redundancy for data
that must stay *consistent*; here the two copies are deliberately allowed to *diverge* over time
(master data gets relabeled; the signed document must not). This is the standard "bitemporal /
audit snapshot" pattern, not a normalization mistake — document it in the schema comments so a
future contributor doesn't "fix" it by dropping the snapshot columns.

---

## 5. Master-data referentials — versioned, not mutated

Every referential from the business-flow doc's §5 table gets the same shape: an immutable-per-
version row, a `valid_from`/`valid_to` effective-dating window, and an ETL `source_version` tag so
a nightly BDPM/ICD-10-FR refresh is traceable.

```sql
CREATE TABLE icd10_code (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code            text NOT NULL,             -- "J00"
    label_fr        text NOT NULL,
    label_en        text,
    valid_from      date NOT NULL,
    valid_to        date,                       -- NULL = currently active
    source_version  text NOT NULL,              -- e.g. ATIH release tag
    UNIQUE (code, valid_from)
);
CREATE INDEX idx_icd10_active ON icd10_code (code) WHERE valid_to IS NULL;
CREATE INDEX idx_icd10_label_trgm ON icd10_code USING gin (label_fr gin_trgm_ops);

CREATE TABLE bdpm_medication (
    cis_code        text PRIMARY KEY,           -- ANSM BDPM "Code CIS"
    dci             text NOT NULL,
    dose            text,
    form            text,
    amm_status      text,
    valid_from      date NOT NULL,
    valid_to        date,
    source_version  text NOT NULL
);
CREATE INDEX idx_bdpm_dci_trgm ON bdpm_medication USING gin (dci gin_trgm_ops);

CREATE TABLE loinc_test (
    loinc_num       text PRIMARY KEY,
    long_common_name text NOT NULL,
    source_version  text NOT NULL
);

CREATE TABLE snomed_allergen (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    snomed_concept_id text NOT NULL,
    label_fr        text NOT NULL,
    source_version  text NOT NULL
);

CREATE TABLE specialty_ref (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    rpps_specialty_code text UNIQUE,             -- Annuaire Santé code where applicable
    label_fr        text NOT NULL,
    label_en        text,
    is_mvp          boolean NOT NULL DEFAULT true -- mirrors prototype's `s.mvp` launch-scoping flag
);

CREATE TABLE pcs_profession_ref (
    code            text PRIMARY KEY,             -- INSEE PCS-ESE code
    label_fr        text NOT NULL,
    source_version  text NOT NULL
);
```

Refresh pattern (all referentials): load the new feed into a staging table, `INSERT` genuinely new
codes, and for a code whose label changed, **close the old row** (`valid_to = today`) and
**insert a new row** rather than `UPDATE`ing the label in place — that's what makes
`consultation_diagnosis.icd10_code_id` a safe *reference* pointer even though the referential
evolves (a query filtering `WHERE valid_to IS NULL` gets "current"; historical joins still resolve
to the version that was active when the consultation was signed, if you additionally store
`icd10_code_id` as the specific version row rather than a "current code" concept — recommended for
full auditability, at the cost of one extra join to get the "latest label" for a re-print).

---

## 6. Scaling & performance

### 6.1 Partitioning consultation/document history

A single practitioner might accumulate tens of thousands of consultations over a career; across
many practitioners this table is the one guaranteed to be the largest and fastest-growing. Range-
partition by `created_at`, yearly:

```sql
CREATE TABLE consultation (
    -- ...same columns as §3.4...
) PARTITION BY RANGE (created_at);

CREATE TABLE consultation_2025 PARTITION OF consultation
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE consultation_2026 PARTITION OF consultation
    FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
-- new partitions created by a scheduled job ahead of each year boundary
```

Why this matters in practice: `idx_consultation_patient` and any date-bounded dashboard query
("consultations this month") only ever touches 1–2 partitions instead of scanning the whole
table's history; old-year partitions can be moved to cheaper storage or detached for archival
without a `DELETE` sweep. Apply the same pattern to `appointment` (partition by the lower bound of
`period`) and to `shared_document` once upload volume grows — **don't** partition `patient` or
`doctor_account` (small, not time-series, partitioning only adds overhead there).

### 6.2 Indexing strategy summary

| Access pattern (from the prototype's actual UI) | Index |
|---|---|
| "Rechercher un patient…" combobox (24, 26) | `GIN gin_trgm_ops` on patient full name |
| Week/month calendar render for a practitioner | `GIST (doctor_account_id, period)` on `appointment` |
| Safety banner: "does this patient have a severe allergy?" | Partial `btree` on `patient_allergy(patient_id) WHERE severity='high'` |
| "Documents pending validation" badge count per patient | Partial `btree` on `shared_document(patient_id) WHERE status='pending'` |
| Diagnosis/medication typeahead | `GIN gin_trgm_ops` on `icd10_code.label_fr` / `bdpm_medication.dci` |
| Consultation history for a patient, newest first | `btree (patient_id, created_at DESC)` |

Every index above is justified by a concrete UI query already present in the prototype — resist
adding speculative indexes; each one costs write throughput and disk, and `EXPLAIN (ANALYZE,
BUFFERS)` should confirm the planner actually picks it up before it ships (per the postgres-pro
skill's core workflow).

### 6.3 Read-heavy dashboard: materialized view, not denormalized columns

```sql
CREATE MATERIALIZED VIEW doctor_account_dashboard_stats AS
SELECT
    doctor_account_id,
    count(*) FILTER (WHERE period && tstzrange(now()::date, (now()::date + 1))) AS appts_today,
    count(*) FILTER (WHERE lower(period) BETWEEN now() AND now() + interval '7 days') AS appts_next_7d,
    min(lower(period)) FILTER (WHERE lower(period) > now()) AS next_appt_at
FROM appointment
WHERE status = 'confirmed'
GROUP BY doctor_account_id;

CREATE UNIQUE INDEX ON doctor_account_dashboard_stats (doctor_account_id);
-- Refreshed every 1-5 min by a scheduled job; CONCURRENTLY avoids blocking reads during refresh.
REFRESH MATERIALIZED VIEW CONCURRENTLY doctor_account_dashboard_stats;
```

This replaces the prototype's `stats()` function (which recomputes `stToday`/`stWeek`/`stNext` by
scanning the entire in-memory `RDV` array on every render) with a query that's O(1) against a
precomputed row, at the cost of eventual consistency measured in minutes — acceptable for a stat
tile, not acceptable for the appointment-conflict check (§3.3), which is why that one is a live
constraint instead.

### 6.4 Multi-tenancy & connection scaling

`patient.doctor_account_id` (and equivalently `appointment`/`consultation` reachable via FKs) scopes
every row to an owning practice — required so one practitioner's patient search/RLS never leaks
another's data as the platform onboards more doctors. Recommended: Postgres **Row-Level Security**
policies keyed on `doctor_account_id` matching the authenticated session, as the enforcement
backstop beneath the application-layer `WHERE doctor_account_id = :current` the API will already add.
Pair with **pgBouncer** in transaction-pooling mode once concurrent doctor sessions exceed a few
hundred — Spring Boot's HikariCP pool should stay modest (10–20 per instance) and let pgBouncer
absorb the fan-out.

### 6.5 File storage

Shared documents (`shared_document` — patient-uploaded proof, prescriptions rendered to PDF) store
**metadata only** in Postgres; bytes live in object storage (S3-compatible):

```sql
CREATE TABLE shared_document (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id      uuid NOT NULL REFERENCES patient(id) ON DELETE CASCADE,
    uploaded_by_doctor_account_id uuid REFERENCES doctor_account(id), -- NULL = uploaded by patient
    doc_type        text NOT NULL CHECK (doc_type IN ('rx','lab','img','doc')),
    file_name       text NOT NULL,
    storage_key     text NOT NULL,             -- S3 object key, not the bytes
    sha256_hash     text NOT NULL,             -- integrity check, tamper-evidence
    status          text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','validated','refused')),
    refusal_reason  text,
    created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_doc_patient_status ON shared_document (patient_id) WHERE status = 'pending';
```

---

## 7. Normalization / denormalization decision summary

| Data | Decision | Rationale |
|---|---|---|
| Patient demographics, appointments, prescription lines | 3NF, fully normalized | Actively edited; must stay consistent; no legal-freeze requirement |
| Consultation/prescription diagnosis & medication text | Denormalized snapshot **alongside** normalized FK | Legal immutability (§4.2) — the one intentional exception |
| Master data (ICD-10-FR, BDPM, LOINC, RPPS specialties) | Normalized, versioned via effective-dating rows, never `UPDATE`d in place | External feeds change on their own schedule; must preserve history |
| Practice weekly hours | Normalized (row-per-range) | Actively queried/ranged, small cardinality — JSONB would only add parse overhead |
| Vitals per consultation | Denormalized into JSONB | Small, unqueried-by-field, schema-flexible; not worth 5 nullable columns |
| Dashboard stat tiles (today/week/next) | Denormalized via materialized view, refreshed periodically | Read-heavy, tolerant of a few minutes' staleness — recompute cost avoided without corrupting the OLTP core |
| File bytes | Not in Postgres at all | Object storage; DB holds pointer + hash only (`postgres-pro` skill: never store large BLOBs) |

---

## 8. Direct fixes to prototype-only logic this schema makes structural

1. **Double-booking** — was a JS `slotConflict()` scan; now a Postgres `EXCLUDE` constraint (§3.3).
   Concurrent submissions from two tabs can no longer both succeed.
2. **Two disconnected patient lists** (`PATIENT_LIST` in 24 vs. `window.NazPatients` in 25/26,
   flagged in the business-flow doc §6) — collapses to one `patient` table; both screens query the
   same source.
3. **Homonym collision** (`patDossier` derived from a name match when no explicit ID is passed) —
   every reference is now a `uuid` FK; name matching is no longer load-bearing anywhere.
4. **Online-booking re-ingestion idempotency** (`ingestBookings()`'s manual `RDV.some(...)` dedup
   loop) — replaced by `uq_appt_external_ref`, a single unique index.
5. **"Un-editable after share()"** — was implicit (the UI just stopped offering edit controls);
   now enforced at the data layer via the immutability trigger (§4.1), so a bug in a future UI
   can't accidentally mutate a signed document.
6. **Manual-vs-system patient identity** — the prototype's `manual: true` flag models one dossier
   in isolation; this schema generalizes it to `patient.user_account_id` so the exact same column
   both distinguishes the two types *today* and becomes the account-link pointer *post-MVP*,
   without a migration (§3.2). The scoping index is `(user_account_id, doctor_account_id)`, not a
   bare `UNIQUE(user_account_id)` — a global unique would have silently forbidden a real-world
   case the prototype itself doesn't rule out: one patient, several doctors, one login.
