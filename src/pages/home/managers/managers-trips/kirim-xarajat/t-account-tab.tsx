import { useUser } from "@/constants/useUser"
import { useModal } from "@/hooks/useModal"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { useTripCashClosed } from "../use-trip-cash-closed"
import { ADVANCE_ACTION } from "../row-extras"
import { useExpenseCols, useIncomeCols } from "./columns"
import { ModeToggle } from "./mode-toggle"
import { CashierView } from "./t-account-cashier-view"
import { SECTION_ORDER, Section, useSectionAccess } from "./t-account-access"
import { SummaryRow } from "./t-account-summary-row"
import { TAccountModals } from "./t-account-modals"
import { TAccountTwoColumns } from "./t-account-two-columns"
import { CloseBalanceStrip } from "./close-balance"
import { isCashExpense, isCashlessExpense, isTransferFuel, sumOf } from "./t-account-utils"
import { useClosePreview } from "./use-close-preview"
import { useTAccountActions } from "./use-t-account-actions"
import { useTAccountCols } from "./use-t-account-cols"
import { useTAccountData } from "./use-t-account-data"
import { useExtraPay } from "./use-extra-pay"
import { useKassaSync } from "./use-kassa-sync"

// ──── T hisob tab ────

export function TAccountTab({ mode, onToggle, tripId, hideToggle }: { mode: "aylanma" | "haydovchi"; onToggle: (m: "aylanma" | "haydovchi") => void; tripId?: number | undefined; hideToggle?: boolean | undefined }) {
    const { t } = useTranslation()
    const locked = useTripCashClosed(tripId)
    const lockedTitle = locked ? t("trips.reys_cols.trip_locked") : undefined
    const { openModal: openAvansModal } = useModal("avans-berish")
    const { data: me } = useUser()
    const isKassaV2 = me?.kassa_mode === "driver_cash" && me?.kassa_version === 2
    const [selectedAdvance, setSelectedAdvance] = useState<number | null>(null)
    const access = useSectionAccess()
    const { extraTarget, setExtraTarget, extraDelete, setExtraDelete, openExtraPay, extraDeleteModal, deletingExtra, removeExtra } = useExtraPay()
    const [filter, setFilter] = useState<Section>("avans")
    const firstVisible = SECTION_ORDER.find((s) => access[s].view)
    const filterVisible = access[filter].view
    useEffect(() => {
        if (!filterVisible && firstVisible) setFilter(firstVisible)
    }, [filterVisible, firstVisible])
    const {
        advRow, setAdvRow, editRow, salaryEditRow, setSalaryEditRow, addType, addPreset, startAdd, startEdit,
        canControlRow, returnRowsOf, returnRowAction, openAdvDelete, openSalaryRequest, openReturn,
        handleDeleteIncome, handleDeleteExpense,
    } = useTAccountActions({ tripId, hideToggle, access })

    useKassaSync()
    const { tripStat, driverStat, isDriver, incomeData, expenseData, allExpenseData } = useTAccountData({ mode, tripId, hideToggle })
    const incomeRows = incomeData?.results ?? []
    // UZS kartalar: summa serverdan so'mda keladi (uzsOf)
    const avansSum = sumOf(incomeRows.filter((r) => r.action === ADVANCE_ACTION))
    const allExpenses = allExpenseData?.results ?? []
    const transferFuelSum = sumOf(allExpenses.filter(isTransferFuel))
    const salaryRows = allExpenses.filter((r) => r.category_code === "salary")
    const salarySum = sumOf(salaryRows)
    const cashExpenseSum = sumOf(allExpenses.filter(isCashExpense))
    const cashlessExpenseSum = sumOf(allExpenses.filter(isCashlessExpense))
    const { closePreview, salaryCardTotal, salaryUnpaid, pendingSalaryRows, extraSalaryRows, profit, carryAvans, carryFrom } = useClosePreview({
        tripId,
        hideToggle,
        salarySum,
        salaryOrderIds: salaryRows.flatMap((r) => (r.order ? [Number(r.order)] : [])),
    })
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
                    cashlessExpenseSum={cashlessExpenseSum}
                    salaryCardTotal={salaryCardTotal}
                    salaryUnpaid={salaryUnpaid}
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
                    pendingSalaryRows={pendingSalaryRows}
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

            <TAccountModals
                tripId={tripId}
                isKassaV2={isKassaV2}
                driverId={moliyaTrip?.driver}
                advRow={advRow}
                editRow={editRow}
                salaryEditRow={salaryEditRow}
                setSalaryEditRow={setSalaryEditRow}
                addType={addType}
                addPreset={addPreset}
                extraTarget={extraTarget}
                extraDelete={extraDelete}
                deletingExtra={deletingExtra}
                onCancelExtraDelete={() => extraDeleteModal.closeModal()}
                onConfirmExtraDelete={removeExtra}
            />
        </div>
    )
}
