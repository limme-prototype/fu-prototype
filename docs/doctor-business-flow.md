# FUENI — Doctor Business Flow (Planning → Consultation → Dossier patient)

Source prototypes analyzed:
- `24-doctor-rendezvous.html` — planning / appointments (RDV)
- `25-doctor-consultation.html` — consultation note + prescription editor + live document preview
- `26-doctor-records.html` — patient list + medical record (Dossiers médicaux)

These three screens are one connected workflow, not three independent pages. They pass state to
each other exclusively through **URL query parameters** (no shared backend/store in the
prototype — everything lives in in-memory JS arrays, reset on reload, plus a couple of
`localStorage` keys). `naz-patients.js` and `naz-specialities.js` are `<script src>`-included by
25 and 26 but **do not exist in the `prototypes/` folder** — the patient list / specialities
referential is an undeclared external dependency in the current prototype set (see Gaps, §5).

---

## 1. Cross-page navigation flow

```mermaid
flowchart LR
    subgraph RDV["24 — Rendez-vous (Planning)"]
        R1["Week / Month / List view"]
        R2["Create RDV modal\n(Patient / Événement / Indisponible)"]
        R3["Detail drawer"]
    end

    subgraph CONS["25 — Consultation"]
        C1["Note de consultation"]
        C2["Prescription (4 sous-types)"]
        C3["Live document preview"]
    end

    subgraph REC["26 — Dossiers médicaux (Records)"]
        D1["Liste patients"]
        D2["Historique consultations"]
        D3["Infos personnelles"]
        D4["Infos médicales"]
        D5["Documents partagés (validation)"]
    end

    R1 -->|"clic créneau vide"| R2
    R2 -->|"submitCreate()"| R1
    R1 -->|"clic RDV"| R3
    R3 -->|"'Documenter'\n?patient&motif&date&time&rdvId"| C1
    R3 -->|"'Voir fiche'\n?patient="| D1
    C1 -->|"back (from=planning)"| R1
    C1 -->|"back (from=records)\n?patient="| D1
    D2 -->|"'Documenter une consultation'\n?patient&dossier&from=records"| C1
    C2 -->|"Partager au patient (toast)"| C2
    D5 -->|"Valider / Refuser"| D5
```

**Key coupling rule:** the *only* thing that ties a consultation note back to a calendar slot is
the query string built in `openDetail()` (24, line ~845):
`25-doctor-consultation.html?patient=…&motif=…&date=…&time=…&rdvId=…`. There is no `consultationId`
persisted anywhere — refreshing the consultation page loses all typed content (`C` is a fresh
in-memory object each load). This is the single biggest structural gap versus a real EHR: **the
consultation draft is not saved as an entity**, only rendered into a print/share preview.

---

## 2. RDV (appointment) lifecycle — 24-doctor-rendezvous.html

```mermaid
stateDiagram-v2
    [*] --> Confirmed: submitCreate() (patient / event / block)
    Confirmed --> Confirmed: Reschedule (doReschedule)\n[date/time changed, slotConflict()==false]
    Confirmed --> Cancelled: askCancel() → setStatus('cancelled')
    Cancelled --> [*]: no longer rendered (pass() filters it out)
    Confirmed --> Deleted: askDelete() [event/block only, not patient RDV]
    Deleted --> [*]

    note right of Confirmed
      Online booking ingestion (ingestBookings()):
      reads localStorage 'fueni_appointments',
      merges rows where doctor == DOCTOR_NAME
      and apptId not already present.
      status CANCELLED (online) → mapped to 'cancelled'
    end note
```

Business rules enforced client-side (would need to be enforced server-side in production):
- **Single-timeline constraint**: `slotConflict()` rejects any RDV/block whose `[start,end)`
  overlaps another non-cancelled entry the same day (a doctor can't be double-booked). Blocks are
  exempt from this check against patient RDVs (a block *can* overlap — it's a soft warning via
  `overlappedPatients()`, not a hard rule).
- **No past-dated RDV**: `date < TODAY` is rejected.
- **Patient-linked notification rule**: `updateNotif()` — an email confirmation is only promised
  if the typed name matches an existing FUENI account in `PATIENT_LIST`; a brand-new name gets a
  different ("this person isn't a FUENI patient") message. This distinction is currently based on
  a **hardcoded array of 10 names** (`PATIENT_LIST`, line 1144) — not the real patient/account
  referential.
- **Patient-facing modify cutoff**: `MODIFY_CUTOFF_H = 2` — only documented as a UI string; the
  doctor is explicitly *not* subject to this cutoff ("le médecin, lui, agit à tout moment").
- **Location-aware slots**: bookable hours come from `fueni_pubprofile_v2.locations[].hours`
  (localStorage) with a hardcoded `DEFAULT_HOURS` fallback — this is the doctor's public-profile
  availability, mirrored here as the source of the week-grid's "réservable" shading.

---

## 3. Consultation → document generation — 25-doctor-consultation.html

```mermaid
flowchart TD
    A["Open with query params\n?patient&motif&date&time&rdvId&from"] --> B["Load DR = doctor identity\n(localStorage fueni_pubprofile)"]
    B --> C["Load patient allergies\n(window.NazPatients lookup)"]
    C --> D{"Severe allergy (sev='high')?"}
    D -->|yes| E["Red safety banner\n(blocks nothing — advisory only)"]
    D -->|no, has allergies| F["Amber safety banner"]
    D -->|none| G["No banner"]
    E --> H["Tabs: Note de consultation / Prescription"]
    F --> H
    G --> H

    H --> N["Note tab: motif, exam, vitals,\ndiagnostic (CIM-10 picker), conduite à tenir"]
    H --> P["Prescription tab: 4 independent accordions"]
    P --> P1["Médicaments (DCI + posologie + durée)"]
    P --> P2["Examens de laboratoire"]
    P --> P3["Imagerie médicale"]
    P --> P4["Examens spécialisés (adressage)"]

    N --> RP["renderPreview(): builds ONE document\n(note) — letterhead + sections"]
    P1 --> RP2["renderPreview(): builds ONE document\nPER non-empty prescription type\n(meds / labo / img / ref),\njoined with page-break separators"]
    P2 --> RP2
    P3 --> RP2
    P4 --> RP2

    RP --> PR["#docPreview live pane"]
    RP2 --> PR
    PR --> PRINT["window.print() → @media print isolates #docPreview"]
    PR --> SHARE["share() → toast only\n(no real transmission implemented)"]
```

Notable design decision confirmed in the prototype comments: **"Chaque type de prescription
génère un document distinct, partagé au patient"** — a single consultation can emit up to 5
separate documents (1 note + up to 4 prescription types), each carrying its own letterhead,
doctor identity, and `CONS_REF` document number. This maps directly to how French ordonnances
work in practice (a lab prescription and a drug prescription are legally distinct documents), so
it should be preserved as a first-class modeling decision, not flattened into a single
"consultation document" in the rebuild.

---

## 4. Patient record management — 26-doctor-records.html

```mermaid
flowchart TD
    L["Patient list (search over name+email)"] --> S["select(id)"]
    S --> TABS{"Record tabs"}
    TABS --> H["Historique\n(read-only past consultations,\nrx pills, diag, note)"]
    TABS --> PI["Informations personnelles\n(editable ONLY if patient.manual===true)"]
    TABS --> MI["Informations médicales\n(blood type, profession, allergies,\nantécédents perso, antécédents familiaux)"]
    TABS --> DOC["Documents partagés"]

    DOC --> PEND["Pending (uploaded by patient)"]
    DOC --> VAL["Validated"]
    DOC --> REF["Refused (+ motif)"]
    PEND -->|"validateDoc(i)"| VAL
    PEND -->|"askRefuse → confirmRefuse(i)"| REF

    NEW["+ Nouveau patient modal"] -->|"submitNewPatient()"| L
    NEW -.->|"manual:true flag set"| MI
```

Two governance rules baked into this screen that a rebuild must preserve exactly:

1. **Editability is gated by patient source.** `p.manual === true` (created by the doctor,
   no FUENI account) → personal info is editable inline. A verified FUENI-account patient's
   personal info is **read-only** in this screen ("patient-managed" lock icon) — the doctor can
   only edit **medical** info (allergies, antecedents, blood type, profession) regardless of
   account type, because that's clinical data the doctor owns.
2. **Document validation is one-way and irreversible in the UI** — no "un-validate" action exists;
   once a shared document is validated or refused, only its status badge shows, no undo.

---

## 5. Master data / combobox inventory & French-compliance API mapping

Every combobox/typeahead in the three prototypes is currently backed by a **hardcoded JS array**
inline in the page (clearly marked in the prototype's own comments as "MVP" / "référentiel de
démonstration" / "à confirmer" — the prototype authors already flagged these as placeholders).
None of them call an API today. This table is the concrete "what has to become a real lookup
service" checklist for the France rollout.

| # | Field / combobox | Prototype source (current placeholder) | Real-world referential needed | Suggested API / standard |
|---|---|---|---|---|
| 1 | **Diagnostic** (consultation note) | `DIAG_REF` — 24 hardcoded CIM-10 codes, `25-doctor-consultation.html` line 284 | ICD-10-FR (CIM-10 version française, ATIH) — full ~14,000-code set, searchable by code or label | ATIH CIM-10 FR reference files, or WHO ICD-10/11 API (`icd.who.int/icdapi`) mapped to the French translation table. In France, CIM-10 is the codification mandated for medical coding (PMSI); a private API layer should wrap a locally-cached copy for offline/latency reasons rather than calling WHO live per keystroke. |
| 2 | **Médicament** (prescription, DCI + dose + forme) | `MED_REF` — 21 hardcoded rows, line 506 | Base de données publique des médicaments (BDPM, ANSM) — CIS/CIP codes, DCI, forme, dosage, AMM status, interactions | **ANSM BDPM** open data (flat files, updated daily) or **Base Claude Bernard** / **Vidal** (commercial, includes interaction-checking — often the actual integration choice for French prescribing software). CNAM's **e-CPS / DMP** ecosystem expects DCI-first prescribing per French regulation (favoriser la DCI). |
| 3 | **Examens de laboratoire** | `LAB_REF` — 15 hardcoded labels, line 280 | LOINC-coded lab test catalog | LOINC (loinc.org) — France increasingly requires LOINC codification for lab interoperability (SI-DEP era, DMP, INS). A local LOINC-FR subset table with search-by-label is the pragmatic implementation; full LOINC has 100k+ codes so scope to the practice's actual ordering set. |
| 4 | **Imagerie médicale** | `IMG_REF` — 11 hardcoded labels, line 281 | No single canonical French code list confirmed in the prototype itself ("référentiel officiel — à confirmer") | Candidate: **CCAM** (Classification Commune des Actes Médicaux) technical acts subset, or a RSNA **RadLex** playbook mapped to CCAM billing codes for French reimbursement compatibility. This needs a product decision — flagged as open in the prototype, still open here. |
| 5 | **Adressage / spécialité** (referral) | `window.NazSpecialities.specialities.filter(s => s.mvp)` — external file not present in repo | Répertoire Partagé des Professionnels de Santé (RPPS) specialty nomenclature | **RPPS / Annuaire Santé (ANS)** specialty codes — same list doctors are registered under, so a referral's "spécialité" should be drawn from the same enum used to validate the *referring* doctor's own profile, not a separate free list. |
| 6 | **Ordre / doctor identity** (letterhead: `DR.ordre`, `ordreBody`) | Hardcoded fallback `'ONMS-2024-00871'` / `'Ordre des Médecins du Sénégal'`, read from `localStorage fueni_pubprofile` | For France: **RPPS number** (11 digits) + **Conseil National de l'Ordre des Médecins (CNOM)** registration, verifiable via the ANS Annuaire Santé | **RPPS lookup API** (Annuaire Santé / ANS FHIR API, or INSi-adjacent services) to verify a doctor's RPPS at profile-verification time, not just store a free-text string as the prototype does today. This is a compliance requirement, not a nice-to-have — a French prescription document is legally required to show a valid RPPS/Ordre identifier. |
| 7 | **Allergènes** | `ALLERGENS` — 14 hardcoded French terms, `26-doctor-records.html` line 410 | SNOMED CT allergen substance hierarchy (explicitly flagged "V2: SNOMED CT à confirmer" in the prototype comment) | SNOMED CT France (extension maintained by ANS) — allergy/intolerance substance concepts. Needed for DMP interoperability (allergy data is one of the structured DMP sections). |
| 8 | **Antécédents personnels** (personal history) | `CONDITIONS` — 16 hardcoded French terms, line 411 | CIM-10 codification (prototype comment: "V2: codage CIM-10") | Same ICD-10-FR source as #1 — antecedents and diagnoses should share one coded referential, not two separate lists, once codified. |
| 9 | **Antécédents familiaux — lien de parenté** | `RELATIONS` — 9 fixed values, line 412 | No external standard strictly required (family-relationship is a small closed enum); HL7 FHIR `RelatedPerson` / `FamilyMemberHistory.relationship` uses a small ValueSet if FHIR alignment is wanted | Keep as a local enum; optionally align labels to FHIR's `v3-RoleCode` family relationship ValueSet if the eventual backend is FHIR-based (likely, given DMP/Mon Espace Santé is FHIR). |
| 10 | **Profession** | `PROFESSIONS` — 23 hardcoded French terms, line 414 | ISCO / French **PCS (Professions et Catégories Socioprofessionnelles, INSEE)** nomenclature (prototype comment references "CITP/ISCO") | **INSEE PCS-ESE** nomenclature API/dataset — occupational health context in France typically expects PCS codes, not raw ISCO, for compatibility with medical/occupational reporting. |
| 11 | **Patient (RDV combobox)** | `PATIENT_LIST` — 10 hardcoded names, `24-doctor-rendezvous.html` line 1144 | The doctor's own patient panel (should be `GET /patients` from the same source as screen 26, not a separate static list) | Internal API only — no external referential. This is a **data-consistency bug carried over from the prototype**, not a French-compliance gap: two different hardcoded patient lists exist (`PATIENT_LIST` in 24, `NazPatients` in 25/26) and they don't share data. Must be unified to one patient service in the rebuild. |
| 12 | **Indicatif téléphonique** (phone country code) | `NP_CC` — 9 African dial codes (+221, +225, +223…), line 294 | For a France-market rollout, default/priority should flip to `+33` with the standard E.164 metadata (length 9 after the code) | No external API needed; this is a locale/config change — swap the default country list and validation lengths per market, ideally driven by `libphonenumber` rather than a hand-maintained array so length validation isn't hardcoded per country. |
| 13 | **Groupe sanguin** (blood type) | 8 fixed values (`O+`, `O-`, …), line 487 | Fixed closed set — no external referential needed | Keep as local enum. |
| 14 | **Lieu de consultation** (location/practice site) | `LOCS` from `localStorage fueni_pubprofile_v2.locations` | Internal — doctor's own registered practice locations | Internal API; for France, a practice location typically also needs a **FINESS** (Fichier National des Établissements Sanitaires et Sociaux) number if it's an établissement, or is simply the doctor's own cabinet address otherwise. Worth confirming whether FINESS applies to this product's target user (independent practitioners vs. clinic staff). |

### Summary of API integrations required for French regulatory compliance

```mermaid
flowchart LR
    APP["FUENI Doctor App"]

    APP -->|"diagnostic codes,\nantécédents"| ICD["ICD-10-FR (ATIH)\ncoded diagnosis referential"]
    APP -->|"DCI/dose/forme,\ninteraction check"| BDPM["ANSM BDPM\n(or Vidal / Base Claude Bernard)"]
    APP -->|"lab test codes"| LOINC["LOINC-FR subset"]
    APP -->|"imaging acts"| CCAM["CCAM (imagerie) — TBD"]
    APP -->|"specialities,\nreferral target"| RPPS1["RPPS / Annuaire Santé (ANS)"]
    APP -->|"doctor identity\nverification"| RPPS2["RPPS number verification\n(ANS FHIR API)"]
    APP -->|"allergy substances"| SNOMED["SNOMED CT France (ANS extension)"]
    APP -->|"occupation"| PCS["INSEE PCS-ESE"]
    APP -.->|"eventual structured\nexport target"| DMP["Mon Espace Santé / DMP\n(FHIR-based)"]

    style DMP stroke-dasharray: 5 5
```

The dashed DMP/Mon Espace Santé node is not a combobox but the eventual consumer of all this
coded data — every referential choice above (ICD-10-FR, LOINC, SNOMED CT-FR, RPPS) is exactly
the set DMP integration in France expects, which is why standardizing on these now — even before
DMP integration is scoped — avoids a costly re-code of stored consultation/prescription data
later.

**Reference links** (official source for each node above — verify current access terms before
integrating; several require a producer/registration agreement with ANS, not just an API key):

| Referential | Owner | URL |
|---|---|---|
| ICD-10-FR (CIM-10 FR) | ATIH | <https://www.atih.sante.fr/cim-10-fr> |
| ICD-10/11 API (fallback / mapping source) | WHO | <https://icd.who.int/icdapi> |
| BDPM — Base de données publique des médicaments | ANSM | <https://base-donnees-publique.medicaments.gouv.fr/> |
| BDPM open-data extracts | data.gouv.fr | <https://www.data.gouv.fr/fr/datasets/base-de-donnees-publique-des-medicaments-base-officielle/> |
| LOINC | Regenstrief Institute | <https://loinc.org/> |
| LOINC France (ANS distribution) | ANS / esanté | <https://esante.gouv.fr/produits-services/loinc> |
| CCAM — Classification Commune des Actes Médicaux | CNAM (Ameli) | <https://www.ameli.fr/medecin/exercice-liberal/facturation-remuneration/nomenclatures-codage/ccam> |
| RPPS / Annuaire Santé | ANS | <https://annuaire.sante.fr/> |
| esanté / ANS API & interoperability platform (Ségur, FHIR referentials) | ANS | <https://esante.gouv.fr/segur/interoperabilite> |
| SNOMED CT France | ANS / esanté | <https://esante.gouv.fr/produits-services/snomed-ct> |
| INSEE PCS-ESE (professions nomenclature) | INSEE | <https://www.insee.fr/fr/information/2406153> |
| Mon Espace Santé / DMP | ANS | <https://www.mon-espace-sante.fr/> |
| FINESS — Fichier National des Établissements Sanitaires et Sociaux | ANS / data.gouv.fr | <https://finess.esante.gouv.fr/> |

---

## 6. Structural gaps to resolve before/during the Next.js rebuild

1. **No consultation draft persistence.** `C` (the consultation state object in 25) lives only in
   page memory; there's no `consultationId`, no autosave, no way to resume a half-written note.
   In the rebuild this needs a real entity (`Consultation`) keyed to a `Patient` and optionally a
   `RendezVous`, saved incrementally — not just rendered to a preview pane.
2. **Two disconnected patient lists.** `PATIENT_LIST` (24) vs. `window.NazPatients` (25/26) is a
   prototype-only inconsistency; the rebuild's `PATIENTS` mock array (already unified in
   `fueni-doctor-app/lib/mock-data/patients.ts`) is the correct fix and should stay the single
   source once a backend exists.
3. **`naz-patients.js` / `naz-specialities.js` referenced but absent from `prototypes/`.** Screens
   25 and 26 `<script src>` these files and read `window.NazPatients` / `window.NazSpecialities`
   at runtime; they are not in the folder that was reviewed, so their exact shape had to be
   reverse-engineered from usage sites (`p.allergies`, `p.ant`, `p.family`, `p.docs`, `p.consults`,
   `p.dob`, `p.sex`, `p.manual`, `s.mvp`, `s.fr/s.en`). If a later pass finds these files
   elsewhere, diff them against `fueni-doctor-app/lib/types.ts` / `lib/mock-data/*.ts` to confirm
   no field was missed.
4. **RDV ↔ Consultation ↔ Dossier linkage is param-based, not ID-based**, other than the online
   booking's `apptId`. A production data model needs explicit foreign keys
   (`Consultation.rdvId`, `Consultation.patientId`) instead of trusting a URL-decoded patient
   *name* match (`patDossier` derivation in 25 explicitly warns: "les homonymes doivent venir avec
   le n° explicite" — two patients with the same name will collide today).
5. **"Partager au patient" and document upload/download are UI-only.** `share()` just shows a
   toast; document view/download icons in 26 call `event.preventDefault()` and do nothing. These
   are the two actions that most need real backend endpoints (secure document storage + patient
   notification) before this can go beyond prototype.
