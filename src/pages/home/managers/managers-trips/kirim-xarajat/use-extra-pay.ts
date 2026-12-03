import { MANAGERS_EMPTY_LEGS, MANAGERS_ORDERS } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { EXTRA_PAY_MODAL_KEY, type ExtraPayTarget } from "../../manager-reys/extra-pay-modal"

export function useExtraPay() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [extraTarget, setExtraTarget] = useState<ExtraPayTarget | null>(null)
    const [extraDelete, setExtraDelete] = useState<ExtraPayTarget | null>(null)
    const { openModal: openExtraPay } = useModal(EXTRA_PAY_MODAL_KEY)
    const extraDeleteModal = useModal("extra-pay-delete")
    const { mutate: patchExtra, isPending: deletingExtra } = usePatch({
        onSuccess: () => {
            toast.success(t("messages.success_delete"))
            queryClient.invalidateQueries({
                predicate: (q) => {
                    const key = String(q.queryKey[0])
                    return key.includes("empty-legs") || key.includes(MANAGERS_ORDERS) || key.includes("close-preview") || key.includes("cashflow")
                },
            })
            extraDeleteModal.closeModal()
        },
    })
    const removeExtra = () => {
        if (!extraDelete) return
        if (extraDelete.kind === "order") {
            patchExtra(`${MANAGERS_ORDERS}/${extraDelete.id}/extra-pay`, { extra_pay_amount: null, extra_pay_comment: null })
        } else {
            patchExtra(`${MANAGERS_EMPTY_LEGS}/${extraDelete.id}`, { idle_payment_amount: null, idle_payment_comment: null })
        }
    }
    return { extraTarget, setExtraTarget, extraDelete, setExtraDelete, openExtraPay, extraDeleteModal, deletingExtra, removeExtra }
}
