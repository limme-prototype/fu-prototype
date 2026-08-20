import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

import type { ConsultationDraft } from "@/lib/types"

type ConsultationDraftState = {
  drafts: Record<string, ConsultationDraft>
  setDraft: (key: string, draft: ConsultationDraft) => void
  clearDraft: (key: string) => void
}

/**
 * Keeps a consultation-in-progress alive across navigation (e.g. jumping to the
 * patient record mid-note to double-check an allergy) instead of the page-local
 * `useState` losing everything typed — see docs/frontend-code-audit.md §1c. `sessionStorage`
 * (not `localStorage`) so a draft doesn't outlive the browser tab/session.
 *
 * `typeof window === "undefined"` guard: this module is evaluated on the server bundle
 * too ("use client" pages still render once on the server for the initial HTML), where
 * `sessionStorage` doesn't exist — persistence is simply a no-op there, which is fine
 * since there's nothing to persist during SSR anyway.
 */
export const useConsultationDraftStore = create<ConsultationDraftState>()(
  persist(
    (set) => ({
      drafts: {},
      setDraft: (key, draft) =>
        set((state) => ({ drafts: { ...state.drafts, [key]: draft } })),
      clearDraft: (key) =>
        set((state) => {
          const next = { ...state.drafts }
          delete next[key]
          return { drafts: next }
        }),
    }),
    {
      name: "fueni-consultation-drafts",
      storage: typeof window !== "undefined" ? createJSONStorage(() => sessionStorage) : undefined,
      // Rehydrated explicitly (see consultation page's mount effect) rather than
      // automatically, so the client's first render matches the server-rendered HTML
      // (empty store) instead of racing sessionStorage and causing a hydration mismatch.
      skipHydration: true,
    }
  )
)

export function consultationDraftKey(patientName: string, rdvId: string | null): string {
  return `${patientName}|${rdvId ?? "adhoc"}`
}
