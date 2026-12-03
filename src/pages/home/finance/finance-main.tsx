import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable } from "@/components/ui/datatable"
import { OWNER_MAIN_STATISTIC, VEHICLES } from "@/constants/api-endpoints"
import { formatMoney, formatMoneyText } from "@/lib/format-money"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useNavigate, useParams, useSearch } from "@tanstack/react-router"
import { ArrowDownCircle, ArrowUpCircle, TrendingDown, TrendingUp, Wrench } from "lucide-react"
import { useMemo, useState } from "react"
import ParamDateRange, { useDefaultRangeApplied } from "@/components/as-params/date-picker-range"
import ParamYearMonth from "@/components/as-params/year-month-range"
import { useCostCols, OwnerStatistic } from "./cols"
import { MonthlyReport, VehicleExpensesByKind, useInvestors } from "./investor-report"
import { ParamCombobox } from "@/components/as-params/combobox"
import ParamTabs from "@/components/as-params/tabs"
import AddTransport from "./create"
import { TotalDetail, TotalKey, TotalsFooterRow, computeTotals } from "./totals"
import { useTranslation } from "react-i18next"

const FinanceStatisticMain = () => {
    const { t } = useTranslation()
    const search: any = useSearch({ strict: false })
    const navigate = useNavigate()
    const params = useParams({ strict: false })
    const { getData, setData, clearKey } = useGlobalStore()
    const { openModal: openCreateModal, closeModal: closeCreateModal } =
        useModal("create")
    const { openModal: openDeleteModal } = useModal("delete")
    const { openModal: openTotalsModal, closeModal: closeTotalsModal } = useModal("truck-totals")
    const currentTrip = getData<TripRow>(VEHICLES)

    const currentDate = new Date()
    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
    const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)
    const defaultDateRange = (!search?.from_date && !search?.to_date) 
        ? { from: startOfMonth, to: endOfMonth } 
        : undefined;

    const isValidRange = (!search?.from_date && !search?.to_date) ||
        (!!search?.from_date && !!search?.to_date && new Date(search.from_date) <= new Date(search.to_date))

    const rangeReady = useDefaultRangeApplied()

    const { data: statisticsData, isLoading, isError } = useGet<OwnerStatistic[]>(
        OWNER_MAIN_STATISTIC,
        {
            params: {
                search: search?.search,
                from_date: search?.from_date,
                to_date: search?.to_date,
                owner: search?.owner,
            },
            enabled: isValidRange && rangeReady,
        },
    )

    const { data: trailerData } = useGet<OwnerStatistic[]>(
        OWNER_MAIN_STATISTIC,
        {
            params: {
                search: search?.search,
                from_date: search?.from_date,
                to_date: search?.to_date,
                owner: search?.owner,
                kind: "trailer",
            },
            enabled: isValidRange && rangeReady,
        },
    )

    const trailerRows = useMemo(
        () => (trailerData || []).filter((r) => (Number(r.vehicle_expense) || 0) - (Number(r.investor_expense) || 0) !== 0),
        [trailerData],
    )
    const trailerIds = useMemo(() => new Set(trailerRows.map((r) => r.id)), [trailerRows])
    const allRows = useMemo(() => [...(statisticsData || []), ...trailerRows], [statisticsData, trailerRows])

    const handleCreate = () => {
        clearKey(VEHICLES)
        openCreateModal()
    }

    const handleEdit = (item: any) => {
        setData(VEHICLES, item)
        openCreateModal()
    }

    const handleDelete = (row: { original: any }) => {
        setData(VEHICLES, row.original)
        openDeleteModal()
    }
    const handleRowClick = (item: any) => {
        const id = item?.id
        if (!id) return
        if (trailerIds.has(id)) {
            navigate({ search: { ...search, inv_tab: "expenses", exp_kind: "trailer" } as any })
            return
        }

        navigate({
            to: "/truck-detail/$id",
            params: { id: id.toString() },
            search: {
                from_date: search?.from_date,
                to_date: search?.to_date,
                truck_number: item.truck_number,
                truck_type_name: item.truck_type_name,
                order_count_busy: item.order_count_busy,
                order_count_empty: item.order_count_empty,
            } as any
        })
    }

    const totals = useMemo(() => {
        const data = allRows
        const round3 = (v: number) => Math.round(v * 1000) / 1000
        const toNum = (v: string | number | null | undefined) => Number(v ?? 0) || 0
        const totalIncome = data.reduce((sum, item) => sum + toNum(item.income), 0)
        const totalExpense = data.reduce((sum, item) => sum + toNum(item.expense), 0)
        const totalInvestorExpense = data.reduce((sum, item) => sum + toNum(item.investor_expense), 0)
        const totalVehicleExpense =
            data.reduce((sum, item) => sum + toNum(item.vehicle_expense), 0) - totalInvestorExpense
        const totalProfit = totalIncome - totalExpense
        return {
            totalIncome: round3(totalIncome),
            totalExpense: round3(totalExpense),
            totalProfit: round3(totalProfit),
            totalVehicleExpense: round3(totalVehicleExpense),
            totalNet: round3(totalProfit - totalVehicleExpense),
            totalInvestorExpense: round3(totalInvestorExpense),
            trailerVehicleExpense: round3(
                trailerRows.reduce((sum, item) => sum + toNum(item.vehicle_expense) - toNum(item.investor_expense), 0),
            ),
        }
    }, [allRows, trailerRows])

    const rowTotals = useMemo(() => computeTotals(allRows), [allRows])
    const [totalCol, setTotalCol] = useState<TotalKey | null>(null)
    const openTotal = (key: TotalKey) => {
        setTotalCol(key)
        openTotalsModal()
    }

    const columns = useCostCols()
    const investors = useInvestors()

    const cards = [
        { title: t("fin.cols.trip_income"), value: totals.totalIncome, icon: ArrowUpCircle, tone: "green", signed: true },
        { title: t("fin.finance_main.trip_expense"), value: totals.totalExpense, icon: ArrowDownCircle, tone: "yellow", expense: true },
        { title: t("fin.cols.trip_profit"), value: totals.totalProfit, icon: totals.totalProfit >= 0 ? TrendingUp : TrendingDown, tone: totals.totalProfit >= 0 ? "green" : "red", signed: true },
        {
            title: t("fin.cols.vehicle_expense"),
            value: totals.totalVehicleExpense,
            icon: Wrench,
            tone: "yellow",
            expense: true,
            ...(totals.trailerVehicleExpense
                ? {
                      hint: `${t("fin.finance_main.kind_truck")}: ${formatMoneyText(totals.totalVehicleExpense - totals.trailerVehicleExpense)} · ${t("fin.finance_main.kind_trailer")}: ${formatMoneyText(totals.trailerVehicleExpense)}`,
                  }
                : {}),
        },
        { title: t("fin.cols.net_profit"), value: totals.totalNet, icon: totals.totalNet >= 0 ? TrendingUp : TrendingDown, tone: totals.totalNet >= 0 ? "green" : "red", signed: true },
        ...(totals.totalInvestorExpense
            ? [{ title: t("fin.cols.investor_expense"), hint: t("fin.cols.investor_expense_hint"), value: totals.totalInvestorExpense, icon: Wrench, tone: "orange", expense: true } as const]
            : []),
    ] as const

    const toneClass: Record<string, { card: string; icon: string }> = {
        green: { card: "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400", icon: "bg-green-100 dark:bg-green-900/50" },
        red: { card: "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400", icon: "bg-red-100 dark:bg-red-900/50" },
        blue: { card: "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400", icon: "bg-blue-100 dark:bg-blue-900/50" },
        yellow: { card: "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400", icon: "bg-amber-100 dark:bg-amber-900/50" },
        orange: { card: "bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-400", icon: "bg-orange-100 dark:bg-orange-900/50" },
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-end gap-3 flex-wrap">
                {investors.length > 1 && (
                    <ParamCombobox
                        paramName="owner"
                        options={investors}
                        label={t("fin.finance_main.investor")}
                        labelKey="name"
                        valueKey="id"
                        addButtonProps={{
                            className: "!bg-background dark:!bg-secondary min-w-48 justify-start",
                        }}
                    />
                )}
                <ParamYearMonth />
                <ParamDateRange
                    from="from_date"
                    to="to_date"
                    defaultValue={defaultDateRange}
                    addButtonProps={{
                        className: "!bg-background dark:!bg-secondary min-w-32 justify-start",
                    }}
                />
            </div>

            <div className={`grid grid-cols-2 md:grid-cols-3 gap-3 ${cards.length > 5 ? "xl:grid-cols-6" : "xl:grid-cols-5"}`}>
                {cards.map((c) => (
                    <Card key={c.title} className={`relative overflow-hidden border-none shadow-none ${toneClass[c.tone].card}`}>
                        <CardHeader className="pb-2">
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-sm font-medium opacity-80">{c.title}</CardTitle>
                                <div className={`rounded-full p-2 ${toneClass[c.tone].icon}`}>
                                    <c.icon className="h-4 w-4" />
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-xl font-bold tabular-nums">
                                {isError ? "—" : <>{"signed" in c && c.signed && c.value > 0 ? "+" : ""}{"expense" in c && c.expense && c.value > 0 ? "−" : ""}{formatMoney(c.value)} {t("page.som")}</>}
                            </div>
                            {"hint" in c && c.hint && <p className="mt-1 text-xs opacity-75">{c.hint}</p>}
                        </CardContent>
                    </Card>
                ))}
            </div>

            <ParamTabs
                paramName="inv_tab"
                options={[
                    {
                        value: "vehicles",
                        label: t("fin.finance_main.tab_vehicles"),
                        content: (
                            <DataTable
                                columns={columns}
                                loading={isLoading}
                                data={allRows}
                                numeration
                                viewAll
                                onRowClick={handleRowClick}
                                footer={allRows.length ? <TotalsFooterRow totals={rowTotals} onCell={openTotal} /> : null}
                            />
                        ),
                    },
                    { value: "monthly", label: t("fin.finance_main.tab_monthly"), content: <MonthlyReport /> },
                    { value: "expenses", label: t("fin.finance_main.tab_vehicle_expenses"), content: <VehicleExpensesByKind /> },
                ]}
            />

            <Modal
                modalKey="create"
                size="max-w-2xl"
                classNameTitle="font-medium text-xl"
                title={currentTrip?.id ? t("form.edit_vehicle") : t("form.add_vehicle")}
            >
                <div className="max-h-[80vh] overflow-y-auto p-0.5">
                    <AddTransport />
                </div>
            </Modal>
            <Modal
                modalKey="truck-totals"
                size="max-w-6xl"
                classNameTitle="font-medium text-xl"
                title={t("fin.totals.title", { defaultValue: "Jami summa qayerdan" })}
            >
                {totalCol && (
                    <TotalDetail
                        col={totalCol}
                        rows={allRows}
                        totals={rowTotals}
                        onTruck={(r) => {
                            closeTotalsModal()
                            handleRowClick(r)
                        }}
                    />
                )}
            </Modal>
            <DeleteModal path={VEHICLES} id={currentTrip?.id} />
        </div>
    )
}

export default FinanceStatisticMain
