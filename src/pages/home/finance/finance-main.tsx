import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable } from "@/components/ui/datatable"
import { OWNER_MAIN_STATISTIC, VEHICLES } from "@/constants/api-endpoints"
import { formatMoney, formatMoneyText } from "@/lib/format-money"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useNavigate, useParams, useSearch } from "@tanstack/react-router"
import { ArrowDownCircle, ArrowUpCircle, TrendingDown, TrendingUp, Wrench } from "lucide-react"
import { keepPreviousData } from "@tanstack/react-query"
import { useEffect, useMemo, useRef, useState } from "react"
import ParamDateRange, { useDefaultRangeApplied } from "@/components/as-params/date-picker-range"
import ParamYearMonth from "@/components/as-params/year-month-range"
import { useCostCols, OwnerStatistic } from "./cols"

import { MonthlyReport, VehicleExpensesByKind, useInvestors } from "./investor-report"
import { ParamCombobox } from "@/components/as-params/combobox"
import ParamTabs from "@/components/as-params/tabs"
import AddTransport from "./create"
import { TotalDetail, TotalKey, TotalsFooterRow, computeTotals } from "./totals"
import { useTranslation } from "react-i18next"
import type { TripRow } from '@/types/trip'
import { roundMoneyUi } from "@/lib/number-format"
import { addMoney, subMoney, sumMoneyBy } from "@/lib/money-math"
import { looseSearch, type UrlSearch } from "@/lib/router-search"

type StatisticPage = {
    results: OwnerStatistic[]
    count: number
    total_pages: number
    totals: Record<"income" | "expense" | "vehicle_expense" | "investor_expense" | "unpriced_count", string | number>
}

const FinanceStatisticMain = () => {
    const { t } = useTranslation()
    const search = useSearch({ strict: false }) as UrlSearch
    const navigate = useNavigate()
    useParams({ strict: false })
    const { getData } = useGlobalStore()
    useModal("create")
    useModal("delete")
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

    // 02-PERF-152: ro'yxat sahifalab olinadi (st_page / st_page_size), tartib serverda (`ordering`);
    // kartalardagi jamilar butun tanlov bo'yicha serverdan keladi (`totals`) — sahifadagi qatorlardan emas.
    const filterKey = [search?.search, search?.from_date, search?.to_date, search?.owner, search?.ordering].join("|")
    const { data: statisticsPage, isLoading, isError } = useGet<StatisticPage>(
        OWNER_MAIN_STATISTIC,
        {
            params: {
                search: search?.search,
                from_date: search?.from_date,
                to_date: search?.to_date,
                owner: search?.owner,
                ordering: search?.ordering,
                page: search?.st_page ?? 1,
                page_size: search?.st_page_size,
            },
            enabled: isValidRange && rangeReady,
            options: { placeholderData: keepPreviousData },
        },
    )
    const statisticsData = statisticsPage?.results
    // Filtr o'zgarsa 1-sahifaga qaytamiz (tartib o'zgarishini DataTable o'zi qaytaradi)
    const firstFilterRun = useRef(true)
    useEffect(() => {
        if (firstFilterRun.current) {
            firstFilterRun.current = false
            return
        }
        navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, st_page: undefined })), replace: true })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterKey])

    // Tirkamalar (kind=trailer) alohida so'raladi (sahifalanmaydi): faqat mashina xarajati bor tirkamalar kartalarga qo'shiladi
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
        () =>
            (Array.isArray(trailerData) ? trailerData : []).filter(
                (r) => subMoney(Number(r.vehicle_expense) || 0, Number(r.investor_expense) || 0) !== 0,
            ),
        [trailerData],
    )

    const handleRowClick = (item: OwnerStatistic) => {
        const id = item?.id
        if (!id) return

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
            } as never
        })
    }

    const totals = useMemo(() => {
        const sums = statisticsPage?.totals
                const toNum = (v: string | number | null | undefined) => Number(v ?? 0) || 0
        const trailerSum = (key: "income" | "expense" | "vehicle_expense" | "investor_expense") =>
            sumMoneyBy(trailerRows, (r) => toNum(r[key]))
        const totalIncome = addMoney(toNum(sums?.income), trailerSum("income"))
        const totalExpense = addMoney(toNum(sums?.expense), trailerSum("expense"))
        const totalInvestorExpense = addMoney(toNum(sums?.investor_expense), trailerSum("investor_expense"))
        const totalVehicleExpense = subMoney(addMoney(toNum(sums?.vehicle_expense), trailerSum("vehicle_expense")), totalInvestorExpense)
        const trailerVehicleExpense = subMoney(trailerSum("vehicle_expense"), trailerSum("investor_expense"))
        const totalProfit = subMoney(totalIncome, totalExpense)
        const totalUnpriced = toNum(sums?.unpriced_count)
        return {
            totalUnpriced,
            totalIncome: roundMoneyUi(totalIncome),
            totalExpense: roundMoneyUi(totalExpense),
            totalProfit: roundMoneyUi(totalProfit),
            totalVehicleExpense: roundMoneyUi(totalVehicleExpense),
            totalNet: roundMoneyUi(subMoney(totalProfit, totalVehicleExpense)),
            totalInvestorExpense: roundMoneyUi(totalInvestorExpense),
            trailerVehicleExpense: roundMoneyUi(trailerVehicleExpense),
        }
    }, [statisticsPage?.totals, trailerRows])

    const truckRows = useMemo(() => statisticsData ?? [], [statisticsData])
    // «Jami» qatori — sahifalangan bo'lsa faqat ko'rinib turgan sahifa qatorlari yig'indisi (butun tanlov jami — yuqoridagi kartalarda)
    const rowTotals = useMemo(() => computeTotals(truckRows), [truckRows])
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
        { title: t("fin.cols.trip_profit"), value: totals.totalProfit, icon: totals.totalProfit >= 0 ? TrendingUp : TrendingDown, tone: totals.totalProfit >= 0 ? "green" : "red", signed: true, hint: totals.totalUnpriced > 0 ? t("fin.cols.unpriced_warn", { count: totals.totalUnpriced }) : undefined },
        {
            title: t("fin.cols.vehicle_expense"),
            value: totals.totalVehicleExpense,
            icon: Wrench,
            tone: "yellow",
            expense: true,
            ...(totals.trailerVehicleExpense
                ? {
                      hint: `${t("fin.finance_main.kind_truck")}: ${formatMoneyText(subMoney(totals.totalVehicleExpense, totals.trailerVehicleExpense))} · ${t("fin.finance_main.kind_trailer")}: ${formatMoneyText(totals.trailerVehicleExpense)}`,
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
                    <Card key={c.title} className={`relative overflow-hidden border-none shadow-none ${toneClass[c.tone]!.card}`}>
                        <CardHeader className="pb-2">
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-sm font-medium opacity-80">{c.title}</CardTitle>
                                <div className={`rounded-full p-2 ${toneClass[c.tone]!.icon}`}>
                                    <c.icon className="h-4 w-4" />
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-xl font-bold tabular-nums">
                                {isError ? "—" : <>{"signed" in c && c.signed && c.value > 0 ? "+" : ""}{"expense" in c && c.expense && c.value > 0 ? "-" : ""}{formatMoney(c.value)} {t("page.som")}</>}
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
                                data={truckRows}
                                numeration
                                manualSorting
                                paginationProps={{ totalPages: statisticsPage?.total_pages, paramName: "st_page", pageSizeParamName: "st_page_size" }}
                                onRowClick={handleRowClick}
                                footer={truckRows.length ? <TotalsFooterRow totals={rowTotals} onCell={openTotal} /> : null}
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
                        rows={truckRows}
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
