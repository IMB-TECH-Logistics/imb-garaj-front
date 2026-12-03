import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { formatMoney } from "@/lib/format-money"
import { useTranslation } from "react-i18next"
import { ExtraPayTarget } from "../../manager-reys/extra-pay-modal"

export function ExtraDeleteModal({
    extraDelete,
    deleting,
    onCancel,
    onConfirm,
}: {
    extraDelete: ExtraPayTarget | null
    deleting: boolean
    onCancel: () => void
    onConfirm: () => void
}) {
    const { t } = useTranslation()
    return (
    <Modal modalKey="extra-pay-delete" title={t("actions.delete")} size="max-w-sm">
        <div className="flex flex-col gap-4">
            <p className="text-sm">
                {extraDelete?.route} — {formatMoney(Number(extraDelete?.amount ?? 0))}
            </p>
            <p className="text-sm text-muted-foreground">{t("messages.confirm_delete")}</p>
            <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => onCancel()} disabled={deleting}>{t("actions.cancel")}</Button>
                <Button variant="destructive" onClick={onConfirm} loading={deleting}>{t("actions.delete")}</Button>
            </div>
        </div>
    </Modal>
    )
}
