import type { ErrorLike } from "@/lib/api-error"
import { MANAGERS_TRIPS } from "@/constants/api-endpoints"
import { format } from "date-fns"
import { useQueryClient } from "@tanstack/react-query"
import i18n from "@/i18n/i18n"

export const ADVANCE_ACTION = 2
export const REQUESTS = "checkout/kassa-v2/requests"

export type RowExtras = {
    id: number
    amount: number
    action?: number | undefined
    comment?: string | null | undefined
    history_count?: number | undefined
    pending_change?: { id: number; type: "edit" | "delete" | "return"; amount: number | null } | null | undefined
    created?: string | null | undefined
    payment_type?: number | null | undefined
    advance_source?: { id: string; name: string } | null | undefined
}

export const KASSA_SOURCE = "kassa"

export type AdvanceEditForm = { source: string; amount: number | ""; date: string; payment_type: number | ""; comment: string }

export const dayOf = (value?: string | null) => (value ? format(new Date(value), "yyyy-MM-dd") : "")

export type HistoryEntry = {
    id: number
    at: string
    user_name: string | null
    changes: { field: string; label: string; old: string | null; new: string | null }[]
}

export const errorText = (e: unknown) => {
    const d = (e as ErrorLike | undefined)?.response?.data as Record<string, unknown> | undefined
    if (!d) return i18n.t("trips.row.error")
    if (d.detail) return String(d.detail)
    const first = Object.values(d)[0]
    return Array.isArray(first) ? String(first[0]) : typeof first === "string" ? first : i18n.t("trips.row.error")
}

export const useRefreshFinance = () => {
    const qc = useQueryClient()
    return () =>
        qc.invalidateQueries({
            predicate: (q) => {
                const k = String(q.queryKey[0])
                return k.includes("cashflow") || k.startsWith("checkout/kassa-v2") || k.startsWith(MANAGERS_TRIPS)
            },
        })
}
