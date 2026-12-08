import DeleteModal from "@/components/custom/delete-modal"
import { MANAGERS_EXPENSES } from "@/constants/api-endpoints"
import { usePatch } from "@/hooks/usePatch"
import { ColumnDef } from "@tanstack/react-table"
import { ReactNode, useEffect, useMemo } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import SplitPreview from "./split-preview"
import { roundMoney } from "@/lib/number-format"
import { OutOfRangeWarning, SettleSection } from "./kassa-close-parts"
import { ExpenseEditModal, SalaryEditModal } from "./kassa-close-modals"
import { KassaCloseAccordion } from "./kassa-close-accordion"
import { useKassaCloseData } from "./kassa-close-data"
import { advanceColumns, emptyLegColumns, expenseColumns, extraPayColumns, incomeColumns, manualColumns, salaryColumns } from "./kassa-close-cols"
import { DELETE_MODAL, type EmptyLegSalary, type Expense, type ExtraPaySalary, type FlowRow, type KassaCloseState, type ManualSalary, type SalaryOrder } from "./kassa-close-types"
export type { KassaCloseState } from "./kassa-close-types"

export default function KassaCloseSection({ tripId, onChange, tech, closeDate }: {
    tripId?: number | undefined
    onChange: (s: KassaCloseState) => void
    tech?: ReactNode | undefined
    closeDate?: string | undefined
    onCloseDateChange?: ((d: string) => void) | undefined
}) {
    const { t } = useTranslation()
    const { salaryHidden, preview, isLoading, categories, salaries, setSalaries, reasons, setReasons, selected, setSelected, salaryRow, setSalaryRow, edit, del, salaryModal, refresh, incomes, pendingCount, pendingSum, salaryRows, emptyLegs, emptyLegAmount, extraPay, extraPayAmount, manualSalary, manualAmount, salaryTotal, due, net, settle, setSettle, settleRaw, setSettleRaw, settleParsed, settleBad, carryOut, carryIn, carryAvans, advanceRows } = useKassaCloseData({ tripId, closeDate, onChange, t })
    const { mutate: patch, isPending: saving } = usePatch({ meta: { skipGlobalError: true } })
    const form = useForm<{ amount: number | ""; category: string; comment: string }>({ defaultValues: { amount: "", category: "", comment: "" } })
    useEffect(() => {
        if (edit.isOpen && selected)
            form.reset({ amount: Number(selected.amount), category: selected.category ? String(selected.category) : "", comment: selected.comment ?? "" })
    }, [edit.isOpen, selected, form])
    const salaryForm = useForm<{ amount: number | ""; reason: string }>({ defaultValues: { amount: "", reason: "" } })
    useEffect(() => {
        if (salaryModal.isOpen && salaryRow) salaryForm.reset({ amount: salaries[salaryRow.order] ?? 0, reason: reasons[salaryRow.order] ?? "" })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- forma modal ochilganda/qator almashganda to'ldiriladi; salaries qo'shilsa ochiq modaldagi kiritilgan summa qayta yoziladi
    }, [salaryModal.isOpen, salaryRow])

    const expenseCols = useMemo<ColumnDef<Expense>[]>(() => expenseColumns(t), [t])
    const advanceCols = useMemo<ColumnDef<FlowRow>[]>(() => advanceColumns(t), [t])
    const incomeCols = useMemo<ColumnDef<FlowRow>[]>(() => incomeColumns(t), [t])
    const salaryCols = useMemo<ColumnDef<SalaryOrder>[]>(() => salaryColumns(t, salaries, reasons), [salaries, reasons, t])

    const emptyLegCols = useMemo<ColumnDef<EmptyLegSalary["legs"][number]>[]>(() => emptyLegColumns(t), [t])

    const extraPayCols: ColumnDef<ExtraPaySalary["orders"][number]>[] = extraPayColumns(t)

    const manualCols: ColumnDef<ManualSalary["rows"][number]>[] = manualColumns(t)

    if (isLoading || !preview) return <p className="text-sm text-muted-foreground">{t("trips.kclose.loading")}</p>

    const returns = net >= 0
    const catList = (() => {
        const list = categories ?? []
        return selected?.category && !list.some((c) => c.id === selected.category)
            ? [...list, { id: selected.category, name: selected.category_name ?? `#${selected.category}` }]
            : list
    })()


    return (
        <div className="flex flex-col gap-3">
            {tech && <section className="rounded-lg border bg-muted/20 p-4 space-y-3">{tech}</section>}
            {closeDate && <SplitPreview tripId={tripId} date={closeDate} />}
            {!!preview.out_of_range?.length && <OutOfRangeWarning items={preview.out_of_range} />}

            <KassaCloseAccordion
                salaryHidden={salaryHidden} preview={preview} tripId={tripId} pendingCount={pendingCount} pendingSum={pendingSum} carryAvans={carryAvans} carryIn={carryIn} due={due} net={net}
                salaryTotal={salaryTotal} salaryRows={salaryRows} incomes={incomes} advanceRows={advanceRows} advanceCols={advanceCols} incomeCols={incomeCols}
                expenseCols={expenseCols} salaryCols={salaryCols} emptyLegs={emptyLegs} emptyLegAmount={emptyLegAmount} emptyLegCols={emptyLegCols}
                extraPay={extraPay} extraPayAmount={extraPayAmount} extraPayCols={extraPayCols} manualSalary={manualSalary} manualAmount={manualAmount}
                manualCols={manualCols} returns={returns} setSelected={setSelected} edit={edit} del={del} setSalaryRow={setSalaryRow} salaryModal={salaryModal}
            />

            {roundMoney(net) > 0 && (
                <SettleSection net={net} settle={settle} settleRaw={settleRaw} settleBad={settleBad} settleParsed={settleParsed} carryOut={carryOut} setSettle={setSettle} setSettleRaw={setSettleRaw} />
            )}

            <ExpenseEditModal form={form} selected={selected} patch={patch} saving={saving} refresh={refresh} edit={edit} catList={catList} />

            <SalaryEditModal salaryForm={salaryForm} salaryRow={salaryRow} setSalaries={setSalaries} setReasons={setReasons} salaryModal={salaryModal} />

            <DeleteModal path={MANAGERS_EXPENSES} id={selected?.id} modalKey={DELETE_MODAL} onSuccessAction={refresh} />
        </div>
    )
}
