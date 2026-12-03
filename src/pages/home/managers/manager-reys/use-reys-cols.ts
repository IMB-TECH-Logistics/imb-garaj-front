import { useModal } from "@/hooks/useModal"
import { useState } from "react"
import { useColumnsManagersOrders } from "./cols"
import { EMPTY_LEG_PAY_MODAL_KEY, type EmptyLeg } from "./empty-leg-pay-modal"
import { EXTRA_PAY_MODAL_KEY, type ExtraPayTarget } from "./extra-pay-modal"

export function useReysCols({ canEditOrder, hasControl, vehicleId, locked }: {
    canEditOrder: boolean
    hasControl: boolean
    vehicleId: number | undefined
    locked: boolean
}) {
    const [previewImages, setPreviewImages] = useState<{ id: number; image: string }[]>([])
    const [previewIndex, setPreviewIndex] = useState<number | null>(null)

    const [payLeg, setPayLeg] = useState<EmptyLeg | null>(null)
    const { openModal: openPayModal } = useModal(EMPTY_LEG_PAY_MODAL_KEY)
    const [extraPay, setExtraPay] = useState<ExtraPayTarget | null>(null)
    const { openModal: openExtraPayModal } = useModal(EXTRA_PAY_MODAL_KEY)

    const cols = useColumnsManagersOrders({
        canEditPoints: canEditOrder,
        vehicleId,
        onLegPay: hasControl
            ? (leg) => {
                  setPayLeg(leg)
                  openPayModal()
              }
            : undefined,
        onExtraPay: hasControl
            ? (target) => {
                  setExtraPay(target)
                  openExtraPayModal()
              }
            : undefined,
        onImageClick: (images) => {
            setPreviewImages(images)
            setPreviewIndex(0)
        },
        locked,
    })
    return { cols, payLeg, extraPay, previewImages, previewIndex, setPreviewIndex }
}
