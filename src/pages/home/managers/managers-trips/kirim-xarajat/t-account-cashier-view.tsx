import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/datatable"
import { formatMoney } from "@/lib/format-money"
import { formatDateTime } from "@/lib/format-date"
import { ColumnDef } from "@tanstack/react-table"
import { Plus } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { ExtraPayTarget } from "../../manager-reys/extra-pay-modal"
import PendingAdvances from "../pending-advances"
import { ADVANCE_ACTION, AdvanceReturnModal, RowMarks } from "../row-extras"
import { noReceiptRow } from "./columns"
import { ExtraSalaryList } from "./extra-salary-list"
import { PendingSalaryList } from "./pending-salary-list"
import { Section, SectionAccess } from "./t-account-access"
import { isCashExpense, isCashlessExpense, isTransferFuel, sumOf } from "./t-account-utils"
import { FinanceRow, formatAmount } from "./types"
import { ClosePreview, ExtraSalaryRow, PendingSalaryRow } from "./use-close-preview"

const dmy = (d: string | null) => (d ? d.slice(0, 10).split("-").reverse().join(".") : "…")

export type CashierViewProps = {
    access: SectionAccess
    filter: Section
    incomeRows: FinanceRow[]
    expenseRows: FinanceRow[]
    allExpenses: FinanceRow[]
    selectedAdvance: number | null
    setSelectedAdvance: (id: number | null) => void
    canControlRow: (row: FinanceRow) => boolean
    returnRowAction: (row: FinanceRow, kind: "edit" | "delete") => unknown
    returnRowsOf: (advanceId: number) => FinanceRow[]
    setAdvRow: (row: FinanceRow) => void
    openAdvDelete: () => void
    handleDeleteExpense: (row: FinanceRow) => void
    handleDeleteIncome: (row: FinanceRow) => void
    startEdit: (row: FinanceRow) => void
    startAdd: (type: "tushum" | "xarajat", preset?: { category?: string | undefined; method?: number | undefined; advance?: number | undefined }) => void
    setSalaryEditRow: (row: FinanceRow | null) => void
    openSalaryRequest: () => void
    openAvansModal: () => void
    openReturn: () => void
    locked: boolean
    lockedTitle?: string | undefined
    mixedCols: ColumnDef<FinanceRow>[]
    zapravkaCols: ColumnDef<FinanceRow>[]
    latestAdvanceId?: number | undefined
    carryFrom: NonNullable<ClosePreview["carry_from"]>
    tripId?: number | undefined
    extraSalaryRows: ExtraSalaryRow[]
    pendingSalaryRows: PendingSalaryRow[]
    onEditExtra: (target: ExtraPayTarget) => void
    onDeleteExtra: (target: ExtraPayTarget) => void
}

export function CashierView(props: CashierViewProps) {
    const {
        access, filter, incomeRows, expenseRows, allExpenses, selectedAdvance, setSelectedAdvance, canControlRow,
        returnRowAction, returnRowsOf, setAdvRow, openAdvDelete, handleDeleteExpense, handleDeleteIncome, startEdit,
        startAdd, setSalaryEditRow, openSalaryRequest, openAvansModal, openReturn, locked, lockedTitle, mixedCols,
        zapravkaCols, latestAdvanceId, carryFrom, tripId, extraSalaryRows, pendingSalaryRows, onEditExtra, onDeleteExtra,
    } = props
    const { t } = useTranslation()
    if (!access[filter].view) return null
    const control = access[filter].control
    // Hamma ro'yxatlar yozuv qilingan sana bo'yicha: yangisi tepada, eskisi pastda
    const byDate = (rows: FinanceRow[]) => [...rows].sort((x, y) => String(y.created).localeCompare(String(x.created)) || y.id - x.id)
    // To'lanmagan reys oyligi jadvalda emas, pastdagi ro'yxatda («Oylik berilmaydi» tugmasi bilan) ko'rinadi
    const pendingOrders = new Set(pendingSalaryRows.map((r) => r.order))
    const pendingFlow = (r: FinanceRow) => r.order != null && pendingOrders.has(Number(r.order))
    if (filter === "avans") {
        const advances = byDate(incomeRows.filter((r) => r.action === ADVANCE_ACTION))
        const spentOf = (a: FinanceRow) =>
            a.advance_spent != null ? Number(a.advance_spent) : sumOf((allExpenses.length ? allExpenses : expenseRows).filter((e) => e.advance === a.id))
        const returnedOf = (a: FinanceRow) => Number(a.advance_returned ?? 0)
        const leftOf = (a: FinanceRow) =>
            a.advance_left != null ? Number(a.advance_left) : Number(a.amount) - spentOf(a) - returnedOf(a)
        const advanceCols: ColumnDef<FinanceRow>[] = [
            { header: t("form.amount_total"), accessorKey: "amount", cell: ({ row }) => <span className="font-medium whitespace-nowrap text-red-500">- {formatAmount(row.original)}</span> },
            { header: t("trips.kclose.what_for"), id: "kind", cell: ({ row }) => (row.original.comment?.toLowerCase().includes("qo'shimcha") ? t("trips.kirim.extra_money") : t("trips.kclose.advance")) },
            { header: t("form.comment"), accessorKey: "comment", cell: ({ row }) => <span className="text-muted-foreground">{row.original.comment || "—"}</span> },
            {
                header: t("form.date"),
                accessorKey: "created",
                cell: ({ row }) => (
                    <div className="flex items-center gap-2 whitespace-nowrap">
                        {formatDateTime(row.original.created)}
                        <RowMarks row={row.original} />
                    </div>
                ),
            },
        ]
        const sel = advances.find((a) => a.id === selectedAdvance)
        const deleteRow = (original: FinanceRow) => {
            if (!canControlRow(original)) {
                toast.error(t("trips.kirim.no_section_permission"))
                return
            }
            if (original.return_id) {
                returnRowAction(original, "delete")
                return
            }
            if (original.action === ADVANCE_ACTION) {
                setAdvRow(original)
                openAdvDelete()
                return
            }
            handleDeleteExpense(original)
        }
        if (sel) {
            const linked = byDate([...(allExpenses.length ? allExpenses : expenseRows).filter((e) => e.advance === sel.id), ...returnRowsOf(sel.id)])
            const left = leftOf(sel)
            return (
                <div className="flex-1 min-h-0 overflow-y-auto">
                    <DataTable
                        columns={mixedCols}
                        data={linked}
                        rowColor={noReceiptRow}
                        numeration
                        viewAll
                        actionsDisabled={locked}
                        actionsDisabledTitle={lockedTitle}
                        onEdit={({ original }) => startEdit(original)}
                        onDelete={({ original }) => deleteRow(original)}
                        head={
                            <>
                            <div className="flex flex-wrap mb-3 items-center gap-3">
                                <Badge className="gap-1.5 cursor-pointer text-sm" onClick={() => setSelectedAdvance(null)}>
                                    {sel.comment?.toLowerCase().includes("qo'shimcha") ? t("trips.kirim.extra_money") : t("trips.kclose.advance")} · {formatDateTime(sel.created)} ✕
                                </Badge>
                                {control && (
                                    <div className="ml-auto flex items-center gap-2">
                                        <Button size="sm" variant="outline" className="gap-1" disabled={locked} title={lockedTitle} onClick={() => openReturn()}>
                                            {t("trips.kirim.return_remainder")}
                                        </Button>
                                    </div>
                                )}
                            </div>
                            <AdvanceReturnModal advanceId={sel.id} left={left} />
                            </>
                        }
                    />
                </div>
            )
        }
        return (
            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-4">
                <DataTable
                    columns={advanceCols}
                    data={advances}
                    numeration
                    viewAll
                    actionsDisabled={locked}
                    actionsDisabledTitle={lockedTitle}
                    onEdit={control ? ({ original }) => startEdit(original) : undefined}
                    onDelete={control ? ({ original }) => deleteRow(original) : undefined}
                    head={
                        <>
                            <div className="flex mb-3 items-center gap-3">
                                <h1 className="text-lg font-semibold">{t("trips.kirim.advances")}</h1>
                                <Badge className="text-sm">{advances.length}</Badge>
                                {control && (
                                    <div className="ml-auto">
                                        <Button size="sm" className="gap-1" disabled={locked} title={lockedTitle} onClick={() => openAvansModal()}><Plus size={16} />{t("actions.give_advance")}</Button>
                                    </div>
                                )}
                            </div>
                            <PendingAdvances tripId={tripId} />
                            {carryFrom.map((c) => (
                                <div key={c.trip} className="mb-3 flex items-center justify-between gap-3 rounded-md border border-blue-500/30 bg-blue-500/5 px-3 py-2 text-sm">
                                    <span>
                                        {t("trips.kclose.carry_in_avans")}
                                        <span className="text-muted-foreground"> · {t("trips.kirim.carry_from_trip", { from: dmy(c.start), to: dmy(c.end) })}</span>
                                    </span>
                                    <span className="font-medium whitespace-nowrap tabular-nums">{formatMoney(Number(c.amount))}</span>
                                </div>
                            ))}
                        </>
                    }
                />
            </div>
        )
    }
    const rows =
        filter === "tushum" ? byDate(incomeRows.filter((r) => r.action === 1))
        : filter === "zapravka" ? byDate(allExpenses.filter(isTransferFuel))
        : filter === "xarajat" ? byDate(allExpenses.filter(isCashExpense))
        : filter === "naqdsiz" ? byDate(allExpenses.filter(isCashlessExpense))
        : byDate(allExpenses.filter((r) => r.category_code === "salary" && !pendingFlow(r)))
    const title = { tushum: t("trips.kclose.cash_trip_money"), avans: t("trips.kirim.advance_and_expenses"), xarajat: t("trips.kirim.cash_expense"), naqdsiz: t("trips.kirim.cashless_expense"), zapravka: t("trips.kirim.fuel_transfer"), oylik: t("trips.kclose.salary") }[filter]
    const actions =
        !control ? null
        : filter === "tushum" ?
            <Button size="sm" className="gap-1" disabled={locked} title={lockedTitle} onClick={() => startAdd("tushum")}><Plus size={16} />{t("page.add_income")}</Button>
        : filter === "zapravka" ?
            <Button size="sm" className="gap-1" onClick={() => startAdd("xarajat", { category: "fuel", method: 3 })}><Plus size={16} />{t("trips.kirim.fuel_up")}</Button>
        : filter === "xarajat" || filter === "naqdsiz" ?
            <Button size="sm" className="gap-1" disabled={locked} title={lockedTitle} onClick={() => startAdd("xarajat", { advance: latestAdvanceId })}><Plus size={16} />{t("page.add_expense")}</Button>
        :   <Button size="sm" className="gap-1" disabled={locked} title={lockedTitle} onClick={() => { setSalaryEditRow(null); openSalaryRequest() }}><Plus size={16} />{t("trips.row.extra_salary")}</Button>
    const head = (
        <div className="flex mb-3 items-center gap-3">
            <h1 className="text-lg font-semibold">{title}</h1>
            <Badge className="text-sm">{rows.length + (filter === "oylik" ? pendingSalaryRows.length : 0)}</Badge>
            <div className="ml-auto flex items-center gap-2">{actions}</div>
        </div>
    )
    const salaryLists = filter === "oylik" && (
        <>
            {pendingSalaryRows.length > 0 && (
                <PendingSalaryList
                    rows={pendingSalaryRows}
                    flows={allExpenses.filter((r) => r.category_code === "salary" && pendingFlow(r))}
                    tripId={tripId}
                    canControl={access.oylik.control}
                    locked={locked}
                    lockedTitle={lockedTitle}
                    onEdit={startEdit}
                />
            )}
            {extraSalaryRows.length > 0 && (
            <ExtraSalaryList
                rows={extraSalaryRows}
                canControl={access.oylik.control}
                locked={locked}
                lockedTitle={lockedTitle}
                onEdit={onEditExtra}
                onDelete={onDeleteExtra}
            />
            )}
        </>
    )
    // Bo'sh jadval o'rni (75vh) ro'yxatlarni ekrandan pastga surib yubormasin
    if (filter === "oylik" && rows.length === 0 && (pendingSalaryRows.length > 0 || extraSalaryRows.length > 0)) {
        return (
            <div className="flex-1 min-h-0 overflow-y-auto">
                <div className="w-full p-4 bg-card rounded-md">
                    {head}
                    {salaryLists}
                </div>
            </div>
        )
    }
    return (
        <div className="flex-1 min-h-0 overflow-y-auto">
            <DataTable
                columns={filter === "zapravka" ? zapravkaCols : mixedCols}
                data={rows}
                rowColor={noReceiptRow}
                numeration
                viewAll
                actionsDisabled={locked && filter !== "zapravka"}
                actionsDisabledTitle={filter === "zapravka" ? undefined : lockedTitle}
                onEdit={control ? ({ original }) => startEdit(original) : undefined}
                onDelete={!control ? undefined : ({ original }) => {
                    if (original.action === ADVANCE_ACTION) {
                        setAdvRow(original)
                        openAdvDelete()
                        return
                    }
                    if (original.action === 1) handleDeleteIncome(original)
                    else handleDeleteExpense(original)
                }}
                head={head}
            />
            {salaryLists}
        </div>
    )
}
