import { useState, useEffect, useRef } from "react"
import { useSearch } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import { useGet } from "@/hooks/useGet"
import { FINANCE_SUMMARY } from "@/constants/api-endpoints"
import { cn } from "@/lib/utils"
import CandlestickChart from "./candlestick-chart"
import IncomeExpenseChart from "./income-expense-chart"
import FlowChart from "./flow-chart"
import TransactionLedger from "./transaction-ledger"
import { DebtorCard, CreditorCard } from "./debtor-creditor"
import CashflowForecast from "./cashflow-forecast"
import ParamDateRange, { isReversedRange } from "@/components/as-params/date-picker-range"
import { ChartPanel } from "./chart-panel"
import { fmt, WalletIcon, ArrowUpIcon, ArrowDownIcon, StatCard } from "./stat-card"
import { type UrlSearch } from "@/lib/router-search"

type FinanceSummary = {
    balance: number
    income_total: number
    expense_total: number
    advance_total: number
    profit: number
}

export default function MoliyaPage() {
    const { t } = useTranslation()
    const [expandedId, setExpandedId] = useState<string | null>(null)
    const pageRef = useRef<HTMLDivElement>(null)
    const search = useSearch({ strict: false }) as UrlSearch
    const reversedRange = isReversedRange(search?.from_date, search?.to_date)
    const { data: summary, isError: summaryError } = useGet<FinanceSummary>(FINANCE_SUMMARY, {
        enabled: !reversedRange,
        params: { from_date: search?.from_date, to_date: search?.to_date },
    })

    // Teskari davrda so'rov yuborilmaydi — kartalar «0 so'm» emas, xato holatini ko'rsatadi (GARAJ-02-UI-151)
    const summaryFailed = summaryError || reversedRange

    // Prevent browser pinch-to-zoom on this page
    useEffect(() => {
        const el = pageRef.current
        if (!el) return
        const prevent = (e: WheelEvent) => {
            if (e.ctrlKey) e.preventDefault()
        }
        el.addEventListener("wheel", prevent, { passive: false })
        return () => el.removeEventListener("wheel", prevent)
    }, [])

    return (
        <div ref={pageRef}>
            <div
                className={cn(
                    "fixed inset-0 z-40 bg-background/60 backdrop-blur-sm transition-opacity duration-500",
                    expandedId ? "opacity-100" : "opacity-0 pointer-events-none",
                )}
                onClick={() => setExpandedId(null)}
            />
            <div className="sm:hidden mb-3">
                <ParamDateRange from="from_date" to="to_date" />
            </div>
            {/* Stats row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                <StatCard
                    // G-89: kassadagi haqiqiy pul (hamma kassa yozuvlari) — daftar ro'yxatidagi "Daftar natijasi" bilan adashmasin
                    label={search?.to_date ? t("fin.moliya.cash_balance_period_end") : t("fin.moliya.cash_balance")}
                    value={Number(summary?.balance ?? 0)}
                    icon={<WalletIcon />}
                    color="blue"
                    failed={summaryFailed}
                    pending={!summary && !summaryFailed}
                />
                <StatCard
                    label={t("form.income")}
                    value={Number(summary?.income_total ?? 0)}
                    icon={<ArrowUpIcon />}
                    color="emerald"
                    failed={summaryFailed}
                    pending={!summary && !summaryFailed}
                />
                <StatCard
                    label={t("form.expense")}
                    value={Number(summary?.expense_total ?? 0)}
                    hint={t("fin.moliya.advance_hint", { amount: `${fmt(Number(summary?.advance_total ?? 0))} ${t("page.som")}` })}
                    icon={<ArrowDownIcon />}
                    color="red"
                    failed={summaryFailed}
                    pending={!summary && !summaryFailed}
                />
            </div>

            {/* Main 2x2 grid */}
            <div
                className={cn(
                    "grid gap-3 auto-rows-[26rem] md:auto-rows-auto md:h-[calc(100vh-80px-76px)]",
                    "grid-cols-1 md:grid-cols-2 md:grid-rows-2",
                )}
            >
                <ChartPanel expandedId={expandedId} panelId="income-expense" onToggle={setExpandedId}>
                    <IncomeExpenseChart />
                </ChartPanel>

                <ChartPanel expandedId={expandedId} panelId="candlestick" onToggle={setExpandedId}>
                    <CandlestickChart />
                </ChartPanel>

                <ChartPanel expandedId={expandedId} panelId="flow" onToggle={setExpandedId}>
                    <FlowChart />
                </ChartPanel>

                <ChartPanel expandedId={expandedId} panelId="ledger" onToggle={setExpandedId}>
                    <TransactionLedger />
                </ChartPanel>
            </div>

            {/* Bottom row - same height as grid rows */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 pb-4 auto-rows-[26rem] md:auto-rows-auto md:h-[calc((100vh-80px-12px)/2)]">
                <div className="grid grid-cols-2 gap-3 h-full">
                    <ChartPanel expandedId={expandedId} panelId="debtor" onToggle={setExpandedId}>
                        <DebtorCard />
                    </ChartPanel>
                    <ChartPanel expandedId={expandedId} panelId="creditor" onToggle={setExpandedId}>
                        <CreditorCard />
                    </ChartPanel>
                </div>
                <ChartPanel expandedId={expandedId} panelId="forecast" onToggle={setExpandedId}>
                    <CashflowForecast />
                </ChartPanel>
            </div>
        </div>
    )
}
