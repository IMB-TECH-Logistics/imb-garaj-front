import Modal from "@/components/custom/modal"
import DeleteModal from "@/components/custom/delete-modal"
import { MANAGERS_CASHFLOW, MANAGERS_CASHFLOW_DRIVER_STAT, MANAGERS_CASHFLOW_TRIP_STAT, MANAGERS_EXPENSE_CATEGORIES, MANAGERS_EXPENSES, MANAGERS_INCOMES } from "@/constants/api-endpoints"
import { useUser } from "@/constants/useUser"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import ExtraPayModal from "../../manager-reys/extra-pay-modal"
import { useTripCashClosed } from "../use-trip-cash-closed"
import {
    ADVANCE_ACTION, ADVANCE_DELETE_MODAL, ADVANCE_EDIT_MODAL, ADVANCE_RETURN_MODAL,
    AdvanceChangeModals, SALARY_REQUEST_MODAL, SalaryRequestModal,
} from "../row-extras"
import { AddFinanceForm } from "./add-finance-form"
import { AddFromTAccount } from "./add-from-t-account"
import { AvansForm } from "./avans-form"
import { useExpenseCols, useIncomeCols } from "./columns"
import { ExtraDeleteModal } from "./extra-delete-modal"
import { ModeToggle } from "./mode-toggle"
import { CashierView } from "./t-account-cashier-view"
import { SECTION_ORDER, Section, sectionOfRow, useSectionAccess } from "./t-account-access"
import { SummaryRow } from "./t-account-summary-row"
import { TAccountTwoColumns } from "./t-account-two-columns"
import { CloseBalanceStrip } from "./close-balance"
import { isCashExpense, sumOf } from "./t-account-utils"
import { FinanceRow } from "./types"
import { useClosePreview } from "./use-close-preview"
import { useTAccountCols } from "./use-t-account-cols"
import { useTAccountData } from "./use-t-account-data"
import { useExtraPay } from "./use-extra-pay"
import { useKassaSync } from "./use-kassa-sync"
import { useReturnRows } from "./use-return-rows"

// ──── T hisob tab ────

export function TAccountTab({ mode, onToggle, tripId, hideToggle }: { mode: "aylanma" | "haydovchi"; onToggle: (m: "aylanma" | "haydovchi") => void; tripId?: number | undefined; hideToggle?: boolean | undefined }) {
    const { t } = useTranslation()
    const locked = useTripCashClosed(tripId)
    const lockedTitle = locked ? t("trips.reys_cols.trip_locked") : undefined
    const { openModal: openAvansModal } = useModal("avans-berish")
    const { setData } = useGlobalStore()
    const { data: me } = useUser()
    const isKassaV2 = me?.kassa_mode === "driver_cash" && me?.kassa_version === 2
    const { openModal: openDeleteIncomeModal } = useModal(`${MANAGERS_INCOMES}-thisob-delete`)
    const { openModal: openDeleteExpenseModal } = useModal(`${MANAGERS_EXPENSES}-thisob-delete`)
    const { openModal: openAdvEdit } = useModal(ADVANCE_EDIT_MODAL)
    const { openModal: openAdvDelete } = useModal(ADVANCE_DELETE_MODAL)
    const { openModal: openRowEdit } = useModal("t-hisob-edit")
    const [advRow, setAdvRow] = useState<FinanceRow | null>(null)
    const [editRow, setEditRow] = useState<FinanceRow | null>(null)
    const [salaryEditRow, setSalaryEditRow] = useState<FinanceRow | null>(null)
    const [addType, setAddType] = useState<"tushum" | "xarajat">("tushum")
    const [addPreset, setAddPreset] = useState<{ category?: string | undefined; method?: number | undefined; advance?: number | undefined }>({})
    const [selectedAdvance, setSelectedAdvance] = useState<number | null>(null)
    const { openModal: openAdd } = useModal("t-hisob-add")
    const { openModal: openSalaryRequest } = useModal(SALARY_REQUEST_MODAL)
    const { openModal: openReturn } = useModal(ADVANCE_RETURN_MODAL)
    const { clearKey } = useGlobalStore()
    const startAdd = (type: "tushum" | "xarajat", preset: { category?: string | undefined; method?: number | undefined; advance?: number | undefined } = {}) => {
        clearKey(MANAGERS_EXPENSES)
        setAddType(type)
        setAddPreset(preset)
        openAdd()
    }
    const access = useSectionAccess()
    const { extraTarget, setExtraTarget, extraDelete, setExtraDelete, openExtraPay, extraDeleteModal, deletingExtra, removeExtra } = useExtraPay()
    const [filter, setFilter] = useState<Section>("avans")
    const firstVisible = SECTION_ORDER.find((s) => access[s].view)
    const filterVisible = access[filter].view
    useEffect(() => {
        if (!filterVisible && firstVisible) setFilter(firstVisible)
    }, [filterVisible, firstVisible])
    const canControlRow = (row: FinanceRow) => access[sectionOfRow(row)].control
    const { returnRowsOf, returnRowAction } = useReturnRows({ tripId, hideToggle })
    const startEdit = (row: FinanceRow) => {
        if (!canControlRow(row)) {
            toast.error(t("trips.kirim.no_section_permission"))
            return
        }
        if (row.return_id) {
            returnRowAction(row, "edit")
            return
        }
        if (row.action === ADVANCE_ACTION) {
            setAdvRow(row)
            openAdvEdit()
            return
        }
        // Qo'shimcha oylik (buyurtmasiz, to'lov turisiz) — qo'shilgan oynaning o'zida tahrirlanadi
        if (row.category_code === "salary" && !row.order && !row.payment_type) {
            setSalaryEditRow(row)
            openSalaryRequest()
            return
        }
        setData(MANAGERS_EXPENSES, row)
        setEditRow(row)
        openRowEdit()
    }

    const handleDeleteIncome = (row: FinanceRow) => {
        setData(MANAGERS_INCOMES, row)
        openDeleteIncomeModal()
    }
    const handleDeleteExpense = (row: FinanceRow) => {
        setData(MANAGERS_EXPENSES, row)
        openDeleteExpenseModal()
    }

    useKassaSync()
    const { tripStat, driverStat, isDriver, incomeData, expenseData, allExpenseData } = useTAccountData({ mode, tripId, hideToggle })
    const incomeRows = incomeData?.results ?? []
    // UZS kartalar: summa serverdan so'mda keladi (uzsOf)
    const avansSum = sumOf(incomeRows.filter((r) => r.action === ADVANCE_ACTION))
    const allExpenses = allExpenseData?.results ?? []
    const transferFuelSum = sumOf(allExpenses.filter((r) => r.category_code === "fuel" && /o.?tkaz/i.test(r.payment_type_name ?? "")))
    const salarySum = sumOf(allExpenses.filter((r) => r.category_code === "salary"))
    const cashExpenseSum = sumOf(allExpenses.filter(isCashExpense))
    const { closePreview, salaryCardExtra, extraSalaryRows, profit, carryAvans, carryFrom } = useClosePreview({ tripId, hideToggle, salarySum })
    const latestAdvanceId = [...incomeRows.filter((r) => r.action === ADVANCE_ACTION)]
        .sort((x, y) => String(y.created).localeCompare(String(x.created)))[0]?.id
    const expenseRows = expenseData?.results ?? []

    const { moliyaTrip, fuelUnit, mixedCols, zapravkaCols } = useTAccountCols({ isKassaV2, tripId, closePreview, locked })
    const incomeCols = useIncomeCols({ withCategory: true })
    const expenseCols = useExpenseCols({ withCategory: true })
    const stat = mode === "aylanma" ? tripStat : driverStat
    const incomeUzs = Number(stat?.income_uzs ?? 0)
    const expenseUzs = Number(stat?.expense_uzs ?? 0)
    const balanceUzs = incomeUzs - expenseUzs

    return (
        <div className="flex flex-col h-full overflow-hidden gap-4">
            <div className="shrink-0 flex flex-col gap-3">
                {/* Mode switch */}
                {!hideToggle && <ModeToggle mode={mode} onToggle={onToggle} />}

                {/* Summary row */}
                <SummaryRow
                    mode={mode}
                    hideToggle={hideToggle}
                    access={access}
                    filter={filter}
                    setFilter={setFilter}
                    avansSum={avansSum}
                    carryAvans={carryAvans}
                    incomeUzs={incomeUzs}
                    expenseUzs={expenseUzs}
                    balanceUzs={balanceUzs}
                    cashExpenseSum={cashExpenseSum}
                    salarySum={salarySum}
                    salaryCardExtra={salaryCardExtra}
                    transferFuelSum={transferFuelSum}
                    profit={profit}
                    driverStat={driverStat}
                    fuelUnit={fuelUnit}
                    locked={locked}
                    lockedTitle={lockedTitle}
                    openAvansModal={openAvansModal}
                />
                {hideToggle && access.balance && <CloseBalanceStrip tripId={tripId} />}
            </div>

            {hideToggle ? (
                <CashierView
                    access={access}
                    filter={filter}
                    incomeRows={incomeRows}
                    expenseRows={expenseRows}
                    allExpenses={allExpenses}
                    selectedAdvance={selectedAdvance}
                    setSelectedAdvance={setSelectedAdvance}
                    canControlRow={canControlRow}
                    returnRowAction={returnRowAction}
                    returnRowsOf={returnRowsOf}
                    setAdvRow={setAdvRow}
                    openAdvDelete={openAdvDelete}
                    handleDeleteExpense={handleDeleteExpense}
                    handleDeleteIncome={handleDeleteIncome}
                    startEdit={startEdit}
                    startAdd={startAdd}
                    setSalaryEditRow={setSalaryEditRow}
                    openSalaryRequest={openSalaryRequest}
                    openAvansModal={openAvansModal}
                    openReturn={openReturn}
                    locked={locked}
                    lockedTitle={lockedTitle}
                    mixedCols={mixedCols}
                    zapravkaCols={zapravkaCols}
                    latestAdvanceId={latestAdvanceId}
                    carryFrom={carryFrom}
                    tripId={tripId}
                    extraSalaryRows={extraSalaryRows}
                    onEditExtra={(target) => { setExtraTarget(target); openExtraPay() }}
                    onDeleteExtra={(target) => { setExtraDelete(target); extraDeleteModal.openModal() }}
                />
            ) : (
                <TAccountTwoColumns
                    incomeCols={incomeCols}
                    expenseCols={expenseCols}
                    incomeRows={incomeRows}
                    expenseRows={expenseRows}
                    isDriver={isDriver}
                    tripId={tripId}
                    locked={locked}
                    lockedTitle={lockedTitle}
                    startAdd={startAdd}
                    startEdit={startEdit}
                    setAdvRow={setAdvRow}
                    openAdvDelete={openAdvDelete}
                    handleDeleteIncome={handleDeleteIncome}
                    handleDeleteExpense={handleDeleteExpense}
                />
            )}

            <AdvanceChangeModals row={advRow} />
            <Modal modalKey="t-hisob-add" title={addType === "xarajat" ? (addPreset.category === "fuel" ? t("trips.kirim.fuel_up") : t("page.add_expense")) : t("page.add_income")} size="max-w-md">
                <AddFromTAccount type={addType} tripId={tripId} presetCategoryCode={addPreset.category} defaultPaymentMethod={addPreset.method} advanceId={addPreset.advance} />
            </Modal>
            <SalaryRequestModal tripId={tripId} driverId={moliyaTrip?.driver} editRow={salaryEditRow} onDone={() => setSalaryEditRow(null)} />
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
            <Modal modalKey="avans-berish" title={isKassaV2 ? t("trips.kirim.give_advance_request") : t("actions.give_advance")} size="max-w-md">
                <AvansForm tripId={tripId} />
            </Modal>
            <ExtraPayModal target={extraTarget} />
            <ExtraDeleteModal
                extraDelete={extraDelete}
                deleting={deletingExtra}
                onCancel={() => extraDeleteModal.closeModal()}
                onConfirm={removeExtra}
            />
            <DeleteModal
                path={MANAGERS_INCOMES}
                id={useGlobalStore.getState().getData<{ id?: number | undefined }>(MANAGERS_INCOMES)?.id}
                modalKey={`${MANAGERS_INCOMES}-thisob-delete`}
                refetchKeys={[
                    MANAGERS_CASHFLOW,
                    MANAGERS_EXPENSE_CATEGORIES,
                    `${MANAGERS_CASHFLOW_TRIP_STAT}/${tripId}/statistic`,
                    `${MANAGERS_CASHFLOW_DRIVER_STAT}/${tripId}/statistic`,
                ]}
            />
            <DeleteModal
                path={MANAGERS_EXPENSES}
                id={useGlobalStore.getState().getData<{ id?: number | undefined }>(MANAGERS_EXPENSES)?.id}
                modalKey={`${MANAGERS_EXPENSES}-thisob-delete`}
                refetchKeys={[
                    MANAGERS_CASHFLOW,
                    MANAGERS_EXPENSE_CATEGORIES,
                    `${MANAGERS_CASHFLOW_TRIP_STAT}/${tripId}/statistic`,
                    `${MANAGERS_CASHFLOW_DRIVER_STAT}/${tripId}/statistic`,
                ]}
            />
        </div>
    )
}
