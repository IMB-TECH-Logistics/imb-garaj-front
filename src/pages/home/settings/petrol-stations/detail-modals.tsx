import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { SETTINGS_PETROL_STATIONS } from "@/constants/api-endpoints"
import type { TFunction } from "i18next"
import AddExpenseModal from "./add-expense-modal"
import { type StationCashFlowRow } from "./cashflow-cols"
import EditCashFlowModal from "./edit-cashflow-modal"
import TopUpModal from "./top-up-modal"
import { CASH_FLOW_DELETE_KEY } from "./use-petrol-detail"

type Props = {
    t: TFunction
    stationId: number
    editAction: number | undefined
    deletingCashFlow: StationCashFlowRow | null
    refetchAll: () => void
}

export const PetrolDetailModals = ({ t, stationId, editAction, deletingCashFlow, refetchAll }: Props) => (
    <>
        <Modal
            title={t("settings.petrol.prepayment")}
            modalKey="petrol-top-up"
            size="max-w-md"
        >
            <TopUpModal stationId={stationId} />
        </Modal>
        <Modal
            title={t("settings.petrol.expense")}
            modalKey="petrol-expense"
            size="max-w-md"
        >
            <AddExpenseModal stationId={stationId} />
        </Modal>
        <Modal
            title={
                editAction === -1
                    ? t("settings.petrol.edit_expense")
                    : t("settings.petrol.edit_prepayment")
            }
            modalKey="petrol-cash-flow-edit"
            size="max-w-md"
        >
            <EditCashFlowModal />
        </Modal>
        <DeleteModal
            path={`${SETTINGS_PETROL_STATIONS}/cash-flows`}
            id={
                deletingCashFlow ? `${deletingCashFlow.id}/delete` : undefined
            }
            modalKey={CASH_FLOW_DELETE_KEY}
            onSuccessAction={refetchAll}
            disableRefetch
        />
    </>
)
