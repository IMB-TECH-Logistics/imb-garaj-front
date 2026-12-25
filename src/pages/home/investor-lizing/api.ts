import { useGet } from "@/hooks/useGet"
import { onApiError } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { LeaseContract, LeaseTotals, normContract, normTotals } from "./calc"

export const LEASING = "kontragent/leasing"
export const LEASING_PATH = "/investor-lizing" as const

export const useContracts = (enabled = true) => {
    const q = useGet<{ totals: unknown; results: unknown[] }>(LEASING, { enabled })
    return useMemo(
        () => ({
            ...q,
            contracts: (q.data?.results ?? []).map(normContract) as LeaseContract[],
            totals: normTotals(q.data?.totals) as LeaseTotals,
        }),
        [q],
    )
}

export const useContract = (id: number) => {
    const q = useGet<unknown>(`${LEASING}/${id}`, { enabled: id > 0 })
    return { ...q, contract: q.data ? normContract(q.data) : undefined }
}

export const useRate = (date: string, enabled = true) => {
    const q = useGet<{ rate: string | number | null; date: string | null }>(`${LEASING}/rate`, {
        params: { date },
        enabled: enabled && !!date,
        options: { staleTime: 60 * 60 * 1000 },
    })
    return { rate: Number(q.data?.rate) || 0, failed: !!q.data && !q.data.rate }
}

export const useLeasingOptions = (extra?: { onSuccess: (data: unknown) => void }) => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    return {
        onSettled: () => qc.invalidateQueries({ predicate: (q) => [LEASING, "kontragent/investor-shares"].some((p) => String(q.queryKey[0]).startsWith(p)) }),
        onError: onApiError(t("messages.error")),
        ...extra,
    }
}
