import { MANAGERS_ORDERS, MANAGERS_ORDERS_INTEGRATION_COUNT } from "@/constants/api-endpoints"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import type { QueryClient } from "@tanstack/react-query"
import { useRef } from "react"
import type { UseFormReset } from "react-hook-form"
import { toast } from "sonner"
import type { TFunction } from "i18next"
import type { ReysFormValues } from "./create-reys-defaults"
import { buildReysFormData } from "./create-reys-formdata"
import type { useReysDirections } from "./use-reys-directions"
import type { TripOrdersRow } from '@/types/trip'

type SubmitArgs = {
    t: TFunction
    id: string | undefined
    currentTripOrder: TripOrdersRow | undefined
    reset: UseFormReset<ReysFormValues>
    clearKey: (key: string) => void
    closeModal: () => void
    queryClient: QueryClient
    matchedDirection: ReturnType<typeof useReysDirections>["matchedDirection"]
    isLogisticsOrder: boolean
    isDraft: boolean
    images: File[]
    removedImageIds: number[]
}

/** Reys formasini yuborish: yaratish / tahrirlash / tasdiqlash so'rovlari. */
export const useReysSubmit = ({ t, id, currentTripOrder, reset, clearKey, closeModal, queryClient, matchedDirection, isLogisticsOrder, isDraft, images, removedImageIds }: SubmitArgs) => {
    const finalize = (approved: boolean) => {
        toast.success(
            approved
                ? t("reys_confirm.approved")
                : currentTripOrder?.id
                  ? t("messages.success_edit")
                  : t("messages.success_add"),
        )
        reset()
        clearKey(MANAGERS_ORDERS)
        closeModal()
        queryClient.refetchQueries({ queryKey: [MANAGERS_ORDERS] })
        queryClient.invalidateQueries({
            queryKey: [MANAGERS_ORDERS_INTEGRATION_COUNT],
        })
    }

    const onSuccess = () => finalize(false)

    const submittingRef = useRef(false)
    const { mutate: create, isPending: creating } = usePost({ onSuccess })
    const { mutate: update, isPending: updating } = usePatch({})
    const { mutate: approve, isPending: approving } = usePost({})
    const isPending = creating || updating || approving

    const runApprove = (orderId: number) => {
        approve(
            `${MANAGERS_ORDERS}/${orderId}/approve`,
            {},
            {
                onSuccess: () => finalize(true),
                onError: () => toast.error(t("reys_confirm.error")),
            },
        )
    }

    const approveOnly = () => {
        if (!currentTripOrder?.id) return
        runApprove(currentTripOrder.id)
    }

    const onSubmit = (data: ReysFormValues) => {
        const activity = Number(data.activity) || 1
        const isReysSel = activity === 1
        const isCityOnlySel = activity === 4 || activity === 5
        const isNaqdSel = !!data.is_naqd

        if (isReysSel && !isNaqdSel && !matchedDirection) {
            toast.error(t("page.direction_config_not_found"))
            return
        }

        const formData = buildReysFormData({
            data,
            activity,
            isReysSel,
            isCityOnlySel,
            isNaqdSel,
            matchedDirection,
            id,
            isLogisticsOrder,
            currentTripOrder,
            images,
            removedImageIds,
        })

        if (submittingRef.current) return
        submittingRef.current = true
        const release = () => {
            submittingRef.current = false
        }

        if (currentTripOrder?.id) {
            if (!isDraft) {
                formData.append("status", String(Number(data.status)))
            }
            update(`${MANAGERS_ORDERS}/${currentTripOrder.id}`, formData, {
                onSettled: release,
                onSuccess: () => {
                    if (isDraft) {
                        runApprove(currentTripOrder.id)
                    } else {
                        finalize(false)
                    }
                },
            })
        } else {
            create(MANAGERS_ORDERS, formData, { onSettled: release })
        }
    }

    return { approving, isPending, approveOnly, onSubmit }
}
