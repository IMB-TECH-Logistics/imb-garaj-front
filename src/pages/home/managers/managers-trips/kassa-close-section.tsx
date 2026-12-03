import { addMoney, subMoney, sumMoney } from "@/lib/money-math"
import DeleteModal from "@/components/custom/delete-modal"
import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/ui/datatable"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { MANAGERS_CASHFLOW, MANAGERS_EXPENSES, MANAGERS_ORDERS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { cn } from "@/lib/utils"
import { useQueryClient } from "@tanstack/react-query"
import { ColumnDef } from "@tanstack/react-table"
import { ReactNode, useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { parseWholeAmount } from "@/lib/amount-input"
import { useTranslation } from "react-i18next"
import PendingAdvances from "./pending-advances"
import SplitPreview from "./split-preview"
import { roundMoney } from "@/lib/number-format"
import { OutOfRangeWarning, SalaryExtraItems, SettleSection, line, trigger } from "./kassa-close-parts"
import { ExpenseEditModal, SalaryEditModal } from "./kassa-close-modals"
import { advanceColumns, emptyLegColumns, expenseColumns, extraPayColumns, incomeColumns, manualColumns, salaryColumns } from "./kassa-close-cols"
import { COMPACT, DELETE_MODAL, EDIT_MODAL, ORDER_STATUS, Row, SALARY_MODAL, minus, money, route, type EmptyLegSalary, type Expense, type ExtraPaySalary, type FlowRow, type KassaCloseState, type ManualSalary, type OrderRow, type Preview, type SalaryOrder } from "./kassa-close-types"
export type { KassaCloseState } from "./kassa-close-types"


export default function KassaCloseSection({ tripId, onChange, tech, closeDate }: {
    tripId?: number | undefined
    onChange: (s: KassaCloseState) => void
    tech?: ReactNode | undefined
    closeDate?: string | undefined
    onCloseDateChange?: ((d: string) => void) | undefined
}) {
    const { t } = useTranslation()
    const previewUrl = `checkout/kassa-v2/trips/${tripId}/close-preview`
    const qc = useQueryClient()
    const { data: preview, isLoading } = useGet<Preview>(previewUrl, { params: { date: closeDate }, enabled: !!tripId, options: { staleTime: 0, gcTime: 0, retry: closeDate ? false : 3 } })
    const { data: categories } = useGet<{ id: number; name: string }[]>("checkout/kassa-v2/expense-categories")
    const { data: flows } = useGet<{ results: FlowRow[] }>(MANAGERS_CASHFLOW, {
        params: { trip: tripId, action: "1,2", driver: true, page_size: 100000 },
        enabled: !!tripId,
        options: { queryKey: [MANAGERS_CASHFLOW, "kassa-close", tripId] },
    })
    const { data: orders } = useGet<{ results: OrderRow[] }>(MANAGERS_ORDERS, { params: { trip: tripId, page_size: 10000 }, enabled: !!tripId })
    const { data: pendingReqs } = useGet<{ results: { amount: string }[] }>("checkout/kassa-v2/requests", {
        params: { trip: tripId, kind: "avans,qoshimcha", status: "10" },
        enabled: !!tripId,
    })

    const [salaries, setSalaries] = useState<Record<number, number>>({})
    const [selected, setSelected] = useState<Expense | null>(null)
    const [salaryRow, setSalaryRow] = useState<SalaryOrder | null>(null)
    const edit = useModal(EDIT_MODAL)
    const del = useModal(DELETE_MODAL)
    const salaryModal = useModal(SALARY_MODAL)

    const refresh = () =>
        qc.invalidateQueries({
            predicate: (q) => {
                const k = String(q.queryKey[0])
                return k === previewUrl || k.includes("cashflow") || k.startsWith("checkout/kassa-v2")
            },
        })

    const keptFlows = useMemo(() => {
        const all = flows?.results ?? []
        if (!closeDate) return all
        const limit = new Date(`${closeDate}T23:59:59+05:00`).getTime()
        return all.filter((f) => new Date(f.created).getTime() <= limit)
    }, [flows, closeDate])
    const advances = useMemo(() => keptFlows.filter((f) => f.action === 2), [keptFlows])
    const incomes = useMemo(() => keptFlows.filter((f) => f.action === 1), [keptFlows])
    const pendingCount = pendingReqs?.results?.length ?? 0
    const pendingSum = sumMoney((pendingReqs?.results ?? []).map((r) => r.amount))

    const salaryRows = useMemo<SalaryOrder[]>(() => {
        if (preview?.salary_orders) return preview.salary_orders
        return (orders?.results ?? []).map((o) => ({
            order: o.id,
            route: route(o.loading_name, o.unloading_name),
            date: o.date ?? null,
            status_label: o.status != null && ORDER_STATUS[o.status] ? t(ORDER_STATUS[o.status]!) : null,
            tariff: null,
            amount: null,
        }))
    }, [preview, orders, t])

    useEffect(() => {
        const init: Record<number, number> = {}
        salaryRows.forEach((r) => { init[r.order] = Number(r.amount ?? r.tariff ?? 0) })
        setSalaries(init)
    }, [salaryRows])

    const emptyLegs = preview?.empty_leg_salary
    const emptyLegAmount = Number(emptyLegs?.amount ?? 0)
    const extraPay = preview?.extra_pay_salary
    const extraPayAmount = Number(extraPay?.amount ?? 0)
    const manualSalary = preview?.manual_salary
    const manualAmount = Number(manualSalary?.amount ?? 0)
    const salaryTotal = sumMoney(Object.values(salaries).map((v) => Number(v) || 0))
    const due = preview ? Number(preview.due) : 0
    const net = subMoney(subMoney(subMoney(subMoney(due, salaryTotal), emptyLegAmount), extraPayAmount), manualAmount)
    const [settle, setSettle] = useState<number | "">("")
    // Yozilayotgan matn (minglik ajratgichlar harfma-harf yozilishi mumkin); tekshiruv blur/saqlashda
    const [settleRaw, setSettleRaw] = useState<string | null>(null)
    const settleParsed = settleRaw === null ? null : parseWholeAmount(settleRaw)
    const settleBad = !!settleParsed && !settleParsed.ok && settleParsed.reason !== "empty"
    useEffect(() => { setSettle(Math.abs(roundMoney(net))); setSettleRaw(null) }, [net])
    const settleNow = net > 0 ? Math.min(Number(settle) || 0, roundMoney(net)) : Math.abs(roundMoney(net))
    const carryOut = Math.abs(roundMoney(net)) - settleNow
    const carryIn = Number(preview?.carry_in ?? 0)
    const carryAvans = carryIn > 0 ? carryIn : 0
    const carrySrc = preview?.carry_from?.find((c) => Number(c.amount) > 0)
    const dmy = (d: string | null) => (d ? d.slice(0, 10).split("-").reverse().join(".") : "…")
    const carryLabel = carrySrc
        ? `${t("trips.kclose.carry_in_avans")} · ${t("trips.kirim.carry_from_trip", { from: dmy(carrySrc.start), to: dmy(carrySrc.end) })}`
        : t("trips.kclose.carry_in_avans")
    const advanceRows = useMemo<FlowRow[]>(() => carryAvans > 0
        ? [{ id: 0, action: 2, amount: carryAvans, comment: carryLabel, created: "", loading_name: null, unloading_name: null, payment_type_name: null }, ...advances]
        : advances, [advances, carryAvans, carryLabel])

    useEffect(() => {
        onChange({
            ready: !!preview && !preview.out_of_range?.length && !settleBad,
            amount: net,
            settle: settleNow,
            salary: salaryTotal + emptyLegAmount + extraPayAmount + manualAmount,
            salaries: Object.entries(salaries).map(([order, value]) => ({ order: Number(order), amount: Number(value) || 0 })),
            expenses: [],
        })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onChange ota-komponentning har renderda yangi funksiyasi; qo'shilsa ota setState -> qayta render -> onChange sikli
    }, [preview, net, settleNow, settleBad, salaryTotal, emptyLegAmount, extraPayAmount, manualAmount, salaries])

    const { mutate: patch, isPending: saving } = usePatch({ meta: { skipGlobalError: true } })
    const form = useForm<{ amount: number | ""; category: string; comment: string }>({ defaultValues: { amount: "", category: "", comment: "" } })
    useEffect(() => {
        if (edit.isOpen && selected)
            form.reset({ amount: Number(selected.amount), category: selected.category ? String(selected.category) : "", comment: selected.comment ?? "" })
    }, [edit.isOpen, selected, form])
    const salaryForm = useForm<{ amount: number | "" }>({ defaultValues: { amount: "" } })
    useEffect(() => {
        if (salaryModal.isOpen && salaryRow) salaryForm.reset({ amount: salaries[salaryRow.order] ?? 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- forma modal ochilganda/qator almashganda to'ldiriladi; salaries qo'shilsa ochiq modaldagi kiritilgan summa qayta yoziladi
    }, [salaryModal.isOpen, salaryRow])

    const expenseCols = useMemo<ColumnDef<Expense>[]>(() => expenseColumns(t), [t])
    const advanceCols = useMemo<ColumnDef<FlowRow>[]>(() => advanceColumns(t), [t])
    const incomeCols = useMemo<ColumnDef<FlowRow>[]>(() => incomeColumns(t), [t])
    const salaryCols = useMemo<ColumnDef<SalaryOrder>[]>(() => salaryColumns(t, salaries), [salaries, t])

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
                <AccordionItem value="salaries" className="border-0">
                    <AccordionTrigger className={trigger}>{line(t("trips.kclose.salary"), minus(salaryTotal))}</AccordionTrigger>
                    <AccordionContent className="pb-3">
                        <div className="max-h-[38vh] overflow-y-auto">
                            <DataTable
                                className={COMPACT}
                                columns={salaryCols}
                                data={salaryRows}
                                numeration
                                viewAll
                                onEdit={({ original }) => { setSalaryRow(original); salaryModal.openModal() }}
                            />
                        </div>
                    </AccordionContent>
                </AccordionItem>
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

            {roundMoney(net) > 0 && (
                <SettleSection net={net} settle={settle} settleRaw={settleRaw} settleBad={settleBad} settleParsed={settleParsed} carryOut={carryOut} setSettle={setSettle} setSettleRaw={setSettleRaw} />
            )}

            <ExpenseEditModal form={form} selected={selected} patch={patch} saving={saving} refresh={refresh} edit={edit} catList={catList} />

            <SalaryEditModal salaryForm={salaryForm} salaryRow={salaryRow} setSalaries={setSalaries} salaryModal={salaryModal} />

            <DeleteModal path={MANAGERS_EXPENSES} id={selected?.id} modalKey={DELETE_MODAL} onSuccessAction={refresh} />
        </div>
    )
}
