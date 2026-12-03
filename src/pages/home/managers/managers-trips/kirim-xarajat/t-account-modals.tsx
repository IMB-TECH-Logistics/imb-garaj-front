import Modal from "@/components/custom/modal"
import DeleteModal from "@/components/custom/delete-modal"
import { MANAGERS_CASHFLOW, MANAGERS_CASHFLOW_DRIVER_STAT, MANAGERS_CASHFLOW_TRIP_STAT, MANAGERS_EXPENSE_CATEGORIES, MANAGERS_EXPENSES, MANAGERS_INCOMES } from "@/constants/api-endpoints"
import { useGlobalStore } from "@/store/global-store"
import { useTranslation } from "react-i18next"
import ExtraPayModal from "../../manager-reys/extra-pay-modal"
import type { ExtraPayTarget } from "../../manager-reys/extra-pay-modal"
import { AdvanceChangeModals, SalaryRequestModal } from "../row-extras"
import { AddFinanceForm } from "./add-finance-form"
import { AddFromTAccount } from "./add-from-t-account"
import { AvansForm } from "./avans-form"
import { ExtraDeleteModal } from "./extra-delete-modal"
import type { AddPreset } from "./use-t-account-actions"
import { FinanceRow } from "./types"

type Props = {
    tripId?: number | undefined
    isKassaV2: boolean
    driverId?: number | undefined
    advRow: FinanceRow | null
    editRow: FinanceRow | null
    salaryEditRow: FinanceRow | null
    setSalaryEditRow: (row: FinanceRow | null) => void
    addType: "tushum" | "xarajat"
    addPreset: AddPreset
    extraTarget: ExtraPayTarget | null
    extraDelete: ExtraPayTarget | null
    deletingExtra: boolean
    onCancelExtraDelete: () => void
    onConfirmExtraDelete: () => void
}

// T hisob tab modallari (qo'shish, tahrirlash, avans, o'chirish)
export function TAccountModals(p: Props) {
    const { t } = useTranslation()
    const { tripId, editRow, addType, addPreset } = p
    const refetchKeys = [
        MANAGERS_CASHFLOW,
        MANAGERS_EXPENSE_CATEGORIES,
        `${MANAGERS_CASHFLOW_TRIP_STAT}/${tripId}/statistic`,
        `${MANAGERS_CASHFLOW_DRIVER_STAT}/${tripId}/statistic`,
    ]
    return (
        <>
            <AdvanceChangeModals row={p.advRow} />
            <Modal modalKey="t-hisob-add" title={addType === "xarajat" ? (addPreset.category === "fuel" ? t("trips.kirim.fuel_up") : t("page.add_expense")) : t("page.add_income")} size="max-w-md">
                <AddFromTAccount type={addType} tripId={tripId} presetCategoryCode={addPreset.category} defaultPaymentMethod={addPreset.method} advanceId={addPreset.advance} />
            </Modal>
            <SalaryRequestModal tripId={tripId} driverId={p.driverId} editRow={p.salaryEditRow} onDone={() => p.setSalaryEditRow(null)} />
            <Modal
                modalKey="t-hisob-edit"
                title={editRow?.action === -1 ? t("trips.kclose.edit_expense") : t("trips.kirim.edit_income")}
                size="max-w-md"
            >
                {editRow && (
                    <AddFinanceForm
                        modalKey="t-hisob-edit"
                        advanceId={editRow.advance ?? undefined}
                        type={editRow.action === -1 ? "xarajat" : "tushum"}
                        categoryName={editRow.category_name ?? ""}
                        isFuel={editRow.category_code === "fuel"}
                        tripId={tripId}
                        selectedCategoryId={editRow.category ?? null}
                        selectedCategoryCode={editRow.category_code ?? null}
                        action={editRow.action === -1 ? -1 : 1}
                    />
                )}
            </Modal>
            <Modal modalKey="avans-berish" title={p.isKassaV2 ? t("trips.kirim.give_advance_request") : t("actions.give_advance")} size="max-w-md">
                <AvansForm tripId={tripId} />
            </Modal>
            <ExtraPayModal target={p.extraTarget} />
            <ExtraDeleteModal
                extraDelete={p.extraDelete}
                deleting={p.deletingExtra}
                onCancel={p.onCancelExtraDelete}
                onConfirm={p.onConfirmExtraDelete}
            />
            <DeleteModal
                path={MANAGERS_INCOMES}
                id={useGlobalStore.getState().getData<{ id?: number | undefined }>(MANAGERS_INCOMES)?.id}
                modalKey={`${MANAGERS_INCOMES}-thisob-delete`}
                refetchKeys={refetchKeys}
            />
            <DeleteModal
                path={MANAGERS_EXPENSES}
                id={useGlobalStore.getState().getData<{ id?: number | undefined }>(MANAGERS_EXPENSES)?.id}
                modalKey={`${MANAGERS_EXPENSES}-thisob-delete`}
                refetchKeys={refetchKeys}
            />
        </>
    )
}
