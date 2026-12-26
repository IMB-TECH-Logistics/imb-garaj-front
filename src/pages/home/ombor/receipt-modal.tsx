import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"
import { ReceiptLinesSection, ReceiptMetaSection, ReceiptPaymentSection } from "./receipt-sections"
import { RECEIPT_EDIT_MODAL_KEY, RECEIPT_MODAL_KEY, useReceiptForm } from "./use-receipt-form"

export { RECEIPT_EDIT_MODAL_KEY, RECEIPT_MODAL_KEY }

type Props = { receiptId?: number | undefined; initialProduct?: number | undefined }

const ReceiptForm = ({ receiptId, initialProduct }: Props) => {
    const r = useReceiptForm(receiptId, initialProduct)
    const { t } = r

    return (
        <form
            onSubmit={r.handleSubmit(r.onSubmit)}
            className="flex flex-col gap-3 p-0.5"
        >
            <ReceiptLinesSection
                form={r.form}
                fields={r.fields}
                products={r.products}
                total={r.total}
                onAdd={r.onAdd}
                onRemove={r.onRemove}
            />

            <ReceiptMetaSection
                form={r.form}
                withSupplier={r.withSupplier}
                suppliers={r.suppliers}
                usedPriceChanged={r.usedPriceChanged}
            />

            <ReceiptPaymentSection
                withSupplier={r.withSupplier}
                bankEnabled={r.bankEnabled}
                via={r.via}
                setVia={r.setVia}
                control={r.control}
                total={r.total}
                debtLeft={r.debtLeft}
            />
            <div className="flex items-center justify-end gap-3 pt-1">
                {r.error && (
                    <span className="text-xs text-destructive">{r.error}</span>
                )}
                <Button
                    type="submit"
                    className="min-w-36"
                    disabled={!!r.validationError || (!!receiptId && !r.detail)}
                    loading={r.isPending}
                >
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}

const ReceiptModal = ({ receiptId, initialProduct }: Props) => {
    const { t } = useTranslation()
    if (receiptId !== undefined) {
        return (
            <Modal
                modalKey={RECEIPT_EDIT_MODAL_KEY}
                title={t("wh.receipt.edit_title", { id: receiptId })}
                size="max-w-5xl"
            >
                {receiptId > 0 && <ReceiptForm key={receiptId} receiptId={receiptId} />}
            </Modal>
        )
    }
    return (
        <Modal
            modalKey={RECEIPT_MODAL_KEY}
            title={t("wh.receipt.title")}
            size="max-w-5xl"
        >
            <ReceiptForm initialProduct={initialProduct} />
        </Modal>
    )
}

export default ReceiptModal
