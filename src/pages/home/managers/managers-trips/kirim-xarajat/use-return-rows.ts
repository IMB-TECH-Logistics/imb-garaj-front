import { useGet } from "@/hooks/useGet"
import { usePost } from "@/hooks/usePost"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { FinanceRow } from "./types"

export function useReturnRows({ tripId, hideToggle }: { tripId?: number | undefined; hideToggle?: boolean | undefined }) {
    const { t } = useTranslation()
    const { mutate: postReturnAction } = usePost({ meta: { skipGlobalError: true } })
    const { data: returnsData, refetch: refetchReturns } = useGet<{ results: { id: number; status: number; amount: string; comment: string | null; created: string; target_cash_flow?: number | null | undefined }[] }>(
        "checkout/kassa-v2/requests",
        { params: { trip: tripId, kind: "avans_qaytarish", status: "10,-10,20" }, enabled: !!tripId && !!hideToggle },
    )
    const returnRowsOf = (advanceId: number): FinanceRow[] =>
        (returnsData?.results ?? [])
            .filter((r) => r.target_cash_flow === advanceId)
            .map((r) => ({
                id: -r.id,
                return_id: r.id,
                return_status: r.status,
                action: 1,
                amount: Number(r.amount),
                category_name: t("trips.row.remainder_returned"),
                comment: r.comment,
                payment_type_name: t("trips.kirim.cash"),
                created: r.created,
            }) as unknown as FinanceRow)
    const returnRowAction = (row: FinanceRow, kind: "edit" | "delete") => {
        if (row.return_status === 20) {
            toast.info(t("trips.kirim.cashier_accepted_info"))
            return
        }
        if (kind === "edit") {
            toast.info(t("trips.kirim.cancel_and_resend"))
            return
        }
        postReturnAction(`checkout/kassa-v2/requests/${row.return_id}/cancel`, {}, {
            onSuccess: () => {
                toast.success(t("trips.kirim.return_cancelled"))
                refetchReturns()
            },
            onError: () => toast.error(t("trips.kirim.cancel_failed")),
        })
    }
    return { returnRowsOf, returnRowAction }
}
