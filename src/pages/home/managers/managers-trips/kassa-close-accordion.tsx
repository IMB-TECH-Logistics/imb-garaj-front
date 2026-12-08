import { addMoney } from "@/lib/money-math"
import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/ui/datatable"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { cn } from "@/lib/utils"
import { salaryMissingRow } from "@/lib/salary-missing"
import type { ColumnDef } from "@tanstack/react-table"
import type { Dispatch, SetStateAction } from "react"
import { useTranslation } from "react-i18next"
import type { useModal } from "@/hooks/useModal"
import PendingAdvances from "./pending-advances"
import { SalaryExtraItems, line, trigger } from "./kassa-close-parts"
import { COMPACT, Row, minus, money, type EmptyLegSalary, type Expense, type ExtraPaySalary, type FlowRow, type ManualSalary, type Preview, type SalaryOrder } from "./kassa-close-types"

type Modal = ReturnType<typeof useModal>

export function KassaCloseAccordion({ salaryHidden = false, preview, tripId, pendingCount, pendingSum, carryAvans, carryIn, due, net, salaryTotal, salaryRows, incomes, advanceRows, advanceCols, incomeCols, expenseCols, salaryCols, emptyLegs, emptyLegAmount, emptyLegCols, extraPay, extraPayAmount, extraPayCols, manualSalary, manualAmount, manualCols, returns, setSelected, edit, del, setSalaryRow, salaryModal }: {
    /** G-104: «Haydovchi oyligini ko'rish» ruxsati yo'q — oylik qatori chizilmaydi */
    salaryHidden?: boolean | undefined
    preview: Preview
    tripId?: number | undefined
    pendingCount: number
    pendingSum: number
    carryAvans: number
    carryIn: number
    due: number
    net: number
    salaryTotal: number
    salaryRows: SalaryOrder[]
    incomes: FlowRow[]
    advanceRows: FlowRow[]
    advanceCols: ColumnDef<FlowRow>[]
    incomeCols: ColumnDef<FlowRow>[]
    expenseCols: ColumnDef<Expense>[]
    salaryCols: ColumnDef<SalaryOrder>[]
    emptyLegs: Preview["empty_leg_salary"]
    emptyLegAmount: number
    emptyLegCols: ColumnDef<EmptyLegSalary["legs"][number]>[]
    extraPay: Preview["extra_pay_salary"]
    extraPayAmount: number
    extraPayCols: ColumnDef<ExtraPaySalary["orders"][number]>[]
    manualSalary: Preview["manual_salary"]
    manualAmount: number
    manualCols: ColumnDef<ManualSalary["rows"][number]>[]
    returns: boolean
    setSelected: Dispatch<SetStateAction<Expense | null>>
    edit: Modal
    del: Modal
    setSalaryRow: Dispatch<SetStateAction<SalaryOrder | null>>
    salaryModal: Modal
}) {
    const { t } = useTranslation()
    return (
        <Accordion type="single" collapsible className="rounded-lg border bg-muted/20 px-4 py-1 divide-y">
            <AccordionItem value="given" className="border-0">
                <AccordionTrigger className={trigger}>
                    {line(
                        <>{t("trips.kclose.advance")}{pendingCount ? <Badge variant="orange" className="h-5 px-1.5">{pendingCount}</Badge> : null}</>,
                        `+${money(addMoney(preview.given, carryAvans))}`,
                    )}
                </AccordionTrigger>
                <AccordionContent className="pb-3 space-y-2">
                    {pendingCount > 0 && (
                        <div className="rounded-md border border-orange-500/30 bg-orange-500/5 px-3 py-2 text-sm text-orange-600">
                            {t("trips.kclose.pending_text", { count: pendingCount, sum: money(pendingSum) })}
                        </div>
                    )}
                    <div className="max-h-[38vh] overflow-y-auto">
                        <PendingAdvances tripId={tripId} />
                        <DataTable columns={advanceCols} data={advanceRows} numeration viewAll className={COMPACT} />
                    </div>
                </AccordionContent>
            </AccordionItem>
            <AccordionItem value="incomes" className="border-0">
                <AccordionTrigger className={trigger}>{line(t("trips.kclose.cash_trip_money"), `+${money(Number(preview.earned))}`)}</AccordionTrigger>
                <AccordionContent className="pb-3">
                    <div className="max-h-[38vh] overflow-y-auto">
                        <DataTable columns={incomeCols} data={incomes} numeration viewAll className={COMPACT} />
                    </div>
                </AccordionContent>
            </AccordionItem>
            <AccordionItem value="expenses" className="border-0">
                <AccordionTrigger className={trigger}>{line(t("trips.kclose.cash_expenses"), minus(Number(preview.spent)))}</AccordionTrigger>
                <AccordionContent className="pb-3">
                    <div className="max-h-[38vh] overflow-y-auto">
                        <DataTable
                            className={COMPACT}
                            columns={expenseCols}
                            data={preview.expenses}
                            numeration
                            viewAll
                            onEdit={({ original }) => { setSelected(original); edit.openModal() }}
                            onDelete={({ original }) => { setSelected(original); del.openModal() }}
                        />
                    </div>
                </AccordionContent>
            </AccordionItem>
            {carryIn < 0 && (
                <Row
                    className="py-2.5 pr-6"
                    label={t("trips.kclose.carry_in_owed")}
                    value={<span className="text-destructive">{minus(Math.abs(carryIn))}</span>}
                />
            )}
            <Row className="py-2.5 pr-6" label={t("trips.kclose.driver_holds")} value={<span className="text-blue-600 dark:text-blue-400">{money(due)}</span>} />
            {!salaryHidden && <AccordionItem value="salaries" className="border-0">
                <AccordionTrigger className={trigger}>{line(t("trips.kclose.salary"), minus(salaryTotal))}</AccordionTrigger>
                <AccordionContent className="pb-3">
                    <div className="max-h-[38vh] overflow-y-auto">
                        <DataTable
                            className={COMPACT}
                            columns={salaryCols}
                            data={salaryRows}
                            rowColor={(r) => salaryMissingRow(r.salary_missing)}
                            numeration
                            viewAll
                            onEdit={({ original }) => { setSalaryRow(original); salaryModal.openModal() }}
                        />
                    </div>
                </AccordionContent>
            </AccordionItem>}
            <SalaryExtraItems
                emptyLegs={emptyLegs} emptyLegAmount={emptyLegAmount} emptyLegCols={emptyLegCols}
                extraPay={extraPay} extraPayAmount={extraPayAmount} extraPayCols={extraPayCols}
                manualSalary={manualSalary} manualAmount={manualAmount} manualCols={manualCols}
            />
            <Row
                className={cn("font-semibold py-2.5 pr-6", returns ? "text-green-600" : "text-destructive")}
                label={returns ? t("trips.kclose.cashier_takes") : t("trips.kclose.cashier_gives")}
                value={money(Math.abs(net))}
            />
        </Accordion>
)
}
