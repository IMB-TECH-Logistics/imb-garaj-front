import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/datatable"
import { ColumnDef } from "@tanstack/react-table"
import { Plus } from "lucide-react"
import { useTranslation } from "react-i18next"
import PendingAdvances from "../pending-advances"
import { ADVANCE_ACTION } from "../row-extras"
import { noReceiptRow } from "./columns"
import { FinanceRow } from "./types"

const sortByDate = <T extends { created: string; id: number }>(rows: T[]) =>
    [...rows].sort((x, y) => String(y.created).localeCompare(String(x.created)) || y.id - x.id)

export function TAccountTwoColumns({
    incomeCols, expenseCols, incomeRows, expenseRows, isDriver, tripId, locked, lockedTitle,
    startAdd, startEdit, setAdvRow, openAdvDelete, handleDeleteIncome, handleDeleteExpense,
}: {
    incomeCols: ColumnDef<FinanceRow>[]
    expenseCols: ColumnDef<FinanceRow>[]
    incomeRows: FinanceRow[]
    expenseRows: FinanceRow[]
    isDriver: boolean
    tripId?: number | undefined
    locked: boolean
    lockedTitle?: string | undefined
    startAdd: (type: "tushum" | "xarajat") => void
    startEdit: (row: FinanceRow) => void
    setAdvRow: (row: FinanceRow) => void
    openAdvDelete: () => void
    handleDeleteIncome: (row: FinanceRow) => void
    handleDeleteExpense: (row: FinanceRow) => void
}) {
    const { t } = useTranslation()
    return (
    <div className="flex-1 min-h-0 grid grid-cols-2 gap-4 overflow-hidden">
        <div className="overflow-y-auto min-h-0">
            <DataTable
                columns={incomeCols}
                data={sortByDate(incomeRows)}
                numeration
                viewAll
                onDelete={({ original }) => {
                    if (original.action === ADVANCE_ACTION) {
                        setAdvRow(original)
                        openAdvDelete()
                        return
                    }
                    handleDeleteIncome(original)
                }}
                actionsDisabled={locked}
                actionsDisabledTitle={lockedTitle}
                onEdit={({ original }) => startEdit(original)}
                head={
                    <>
                        <div className="flex mb-3 items-center gap-3">
                            <h1 className="text-xl text-green-600">{t("form.income")}</h1>
                            <Badge className="text-sm">{incomeRows.length}</Badge>
                            <Button size="sm" className="ml-auto gap-1" disabled={locked} title={lockedTitle} onClick={() => startAdd("tushum")}>
                                <Plus size={16} />
                                {t("page.add_income")}
                            </Button>
                        </div>
                        {isDriver && <PendingAdvances tripId={tripId} />}
                    </>
                }
            />
        </div>
        <div className="overflow-y-auto min-h-0">
            <DataTable
                columns={expenseCols}
                data={sortByDate(expenseRows)}
                rowColor={noReceiptRow}
                numeration
                viewAll
                onDelete={({ original }) => handleDeleteExpense(original)}
                actionsDisabled={locked}
                actionsDisabledTitle={lockedTitle}
                onEdit={({ original }) => startEdit(original)}
                head={
                    <div className="flex mb-3 items-center gap-3">
                        <h1 className="text-xl text-red-600">{t("form.expense")}</h1>
                        <Badge className="text-sm">{expenseRows.length}</Badge>
                        <Button size="sm" className="ml-auto gap-1" disabled={locked} title={lockedTitle} onClick={() => startAdd("xarajat")}>
                            <Plus size={16} />
                            {t("page.add_expense")}
                        </Button>
                    </div>
                }
            />
        </div>
    </div>
    )
}
