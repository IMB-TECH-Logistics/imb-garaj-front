import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import axiosInstance from "@/services/axios-instance"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { KONTRAGENT_SALES, num, amountText, onApiError, useRefreshFinance } from "./api"

export const SALE_DELETE_MODAL = "kontragent-sale-delete"

type SaleRow = { id: number; paid?: string | number | null | undefined }

// G-34: to'lovi bor sotuvni o'chirishda "Pulni mijozga qaytardingizmi?" — Ha: kassadan chiqim, Yo'q: avans bo'lib qoladi
export const SaleDeleteModal = ({ saleId }: { saleId: number | null }) => {
    const { t } = useTranslation()
    const { isOpen, closeModal } = useModal(SALE_DELETE_MODAL)
    const refresh = useRefreshFinance()
    const [pending, setPending] = useState(false)
    const { data: sales } = useGet<SaleRow[]>(KONTRAGENT_SALES, { enabled: Boolean(isOpen) && saleId !== null })
    const sale = sales?.find((s) => s.id === saleId)
    const paid = num(sale?.paid)
    // G-108: "Ha, qaytardim" (kassadan chiqim) faqat kassaga chiqim yozish ruxsati borga; lavozimga emas, ruxsatga qarab
    const canRefund = useHasAction("kassa_cashier_control")

    const remove = (refund?: boolean) => {
        if (saleId === null) return
        setPending(true)
        axiosInstance
            .delete(`/kontragent/sales/${saleId}/`, { params: refund === undefined ? undefined : { refund } })
            .then(() => {
                toast.success(t("messages.success_delete"))
                closeModal()
                refresh()
            })
            .catch(onApiError(t("messages.error")))
            .finally(() => setPending(false))
    }

    return (
        <Modal size="max-w-md" modalKey={SALE_DELETE_MODAL} titleInChildren>
            <DialogHeader>
                <DialogTitle className="font-normal max-w-sm">
                    {paid > 0 ? t("wh.sale.refund_question") : t("wh.sale.delete_question", { id: saleId })}
                </DialogTitle>
                <DialogDescription>
                    {paid > 0 ? t("wh.sale.refund_paid", { amount: amountText(paid) }) : t("wh.sale.delete_hint")}
                    {paid > 0 && !canRefund && <span className="block mt-1">{t("wh.sale.refund_no_permission")}</span>}
                </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2">
                <Button variant="outline" onClick={closeModal} disabled={pending}>
                    {t("actions.cancel")}
                </Button>
                {paid > 0 ?
                    <>
                        <Button variant="outline" title={t("wh.sale.refund_no_hint")} onClick={() => remove(false)} disabled={pending || !sale}>
                            {t("wh.sale.refund_no")}
                        </Button>
                        {canRefund && (
                            <Button variant="destructive" title={t("wh.sale.refund_yes_hint")} onClick={() => remove(true)} loading={pending} disabled={!sale}>
                                {t("wh.sale.refund_yes")}
                            </Button>
                        )}
                    </>
                :   <Button variant="destructive" onClick={() => remove()} loading={pending} disabled={!sale}>
                        {t("actions.delete")}
                    </Button>
                }
            </DialogFooter>
        </Modal>
    )
}
