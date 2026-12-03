import { COMMON_DIRECTIONS } from "@/constants/api-endpoints"
import { usePost } from "@/hooks/usePost"
import { useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

export type PendingProposal = {
    id: number
    status?: number | undefined
    price: string | number
    api_price?: string | number | null | undefined
    percent?: string | number | null | undefined
    valid_from?: string | null | undefined
    source?: string | undefined
    created?: string | undefined
    approved_price?: string | number | null | undefined
    approved_valid_from?: string | null | undefined
    decided_at?: string | null | undefined
    decided_by_name?: string | null | undefined
    comment?: string | undefined
}

export const PROPOSAL_STATUS = { PENDING: 1, APPROVED: 2, REJECTED: 3 } as const

export type ProposalTarget = { directionId: number; proposal: PendingProposal; currentPrice?: string | number | null | undefined }

export const EDIT_MODAL = "direction-proposal-edit"
export const STORE_KEY = "direction-proposal"
export const HISTORY_MODAL = "direction-proposal-history"
export const HISTORY_KEY = "direction-proposal-history"

export const errText = (e: unknown, fallback: string) => {
    const d = (e as { response?: { data?: unknown } | undefined } | null)?.response?.data as Record<string, unknown> | string | unknown[] | undefined
    if (typeof d === "string") return d
    if (Array.isArray(d)) return String(d[0])
    if (d && typeof d === "object") {
        const v = d.detail ?? Object.values(d)[0]
        return Array.isArray(v) ? String(v[0]) : String(v ?? fallback)
    }
    return fallback
}

export const useProposalActions = () => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const refresh = () =>
        qc.invalidateQueries({
            predicate: (q) => typeof q.queryKey[0] === "string" && String(q.queryKey[0]).startsWith(COMMON_DIRECTIONS),
        })
    const approve = usePost({
        onSuccess: (data: { orders_updated?: number | undefined }) => {
            const n = data?.orders_updated ?? 0
            toast.success(n > 0 ? t("form.dm_proposal_approved_n", { count: n }) : t("form.dm_proposal_approved"))
            refresh()
        },
        onError: (e) => toast.error(errText(e, t("messages.error"))),
    })
    const reject = usePost({
        onSuccess: () => {
            toast.success(t("form.dm_proposal_rejected"))
            refresh()
        },
        onError: (e) => toast.error(errText(e, t("messages.error"))),
    })
    return {
        // proposalId — kelgan narx yozuvining ID'si: har bir narx alohida tasdiqlanadi yoki rad etiladi
        approve: (proposalId: number, payload: Record<string, unknown>, onDone?: () => void) =>
            approve.mutate(`${COMMON_DIRECTIONS}/proposals/${proposalId}/approve`, payload, { onSuccess: () => onDone?.() }),
        reject: (proposalId: number) => reject.mutate(`${COMMON_DIRECTIONS}/proposals/${proposalId}/reject`, {}),
        busy: approve.isPending || reject.isPending,
    }
}
