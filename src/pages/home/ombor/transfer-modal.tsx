import Modal from "@/components/custom/modal"
import { TransferFooter, TransferMetaSection, TransferSourceSection } from "./transfer-sections"
import type { TenantOption } from "./transfer-line-card"
import { TRANSFER_MODAL_KEY, useTransferForm } from "./use-transfer-form"
import { useTranslation } from "react-i18next"

export { TRANSFER_MODAL_KEY }

type FormProps = {
    fromTenant?: number | undefined
    tenants: TenantOption[]
}

const TransferForm = ({ fromTenant, tenants }: FormProps) => {
    const f = useTransferForm(fromTenant)
    const { t, form } = f

    return (
        <form
            onSubmit={f.handleSubmit(f.onSubmit)}
            className="flex flex-col gap-3 p-0.5"
        >
            <TransferSourceSection
                t={t} form={form} tenants={tenants} fromTenant={fromTenant} source={f.source}
                fields={f.fields} stock={f.stock} append={f.append} remove={f.remove} setServerError={f.setServerError}
            />
            <TransferMetaSection t={t} form={form} />
            <TransferFooter t={t} total={f.total} error={f.error} validationError={f.validationError} isPending={f.isPending} />
        </form>
    )
}

const TransferModal = ({ fromTenant, tenants }: FormProps) => {
    const { t } = useTranslation()
    return (
        <Modal
            modalKey={TRANSFER_MODAL_KEY}
            title={t("wh.transfer.title")}
            size="max-w-2xl"
        >
            <TransferForm
                key={fromTenant ?? 0}
                fromTenant={fromTenant}
                tenants={tenants}
            />
        </Modal>
    )
}

export default TransferModal
