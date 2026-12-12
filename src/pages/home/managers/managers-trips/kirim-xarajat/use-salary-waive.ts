import { useDelete } from "@/hooks/useDelete"
import { usePost } from "@/hooks/usePost"
import { useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

export function useSalaryWaive(tripId?: number | undefined) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const done = (text: string) => {
        toast.success(text)
        queryClient.invalidateQueries({
            predicate: (q) => {
                const key = String(q.queryKey[0])
                return key.includes("close-preview") || key.includes("cashflow")
            },
        })
    }
    const post = usePost({ onSuccess: () => done(t("trips.kirim.salary_waived")) })
    const remove = useDelete({ onSuccess: () => done(t("trips.kirim.salary_restored")) })
    const url = (order: number) => `checkout/kassa-v2/trips/${tripId}/orders/${order}/salary-waive`
    return {
        waive: (order: number) => post.mutate(url(order), {}),
        restore: (order: number) => remove.mutate(url(order)),
        pending: post.isPending || remove.isPending,
    }
}
