import { useModalContext } from "@/providers/modal-provider"
import { useCallback } from "react"

export const useModal = (key = "default") => {
    const { modals, openModal, closeModal } = useModalContext()

    // R18: openModal/closeModal identifikatsiyasi key o'zgarmaguncha barqaror (effekt/memo bog'liqligida xavfsiz)
    const open = useCallback(() => openModal(key), [openModal, key])
    const close = useCallback(() => closeModal(key), [closeModal, key])

    return {
        isOpen: modals[key],
        openModal: open,
        closeModal: close,
    }
}
