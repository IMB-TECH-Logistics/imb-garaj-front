import { Button } from "@/components/ui/button"
import { formatMoney, formatNumber } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { Plus } from "lucide-react"
import { useTranslation } from "react-i18next"
import { SectionAccess, Section } from "./t-account-access"
import { SummaryCard } from "./summary-card"

export type SummaryRowProps = {
    mode: "aylanma" | "haydovchi"
    hideToggle?: boolean | undefined
    access: SectionAccess
    filter: Section
    setFilter: (s: Section) => void
    avansSum: number
    carryAvans: number
    incomeUzs: number
    expenseUzs: number
    balanceUzs: number
    cashExpenseSum: number
    cashlessExpenseSum: number
    salaryCardTotal: number
    salaryUnpaid: number
    transferFuelSum: number
    profit: number | null
    driverStat?: { return_fuel_amount_uzs?: number | string | null | undefined; return_fuel?: number | string | null | undefined } | null | undefined
    fuelUnit: string
    locked: boolean
    lockedTitle?: string | undefined
    openAvansModal: () => void
}

export function SummaryRow({
    mode, hideToggle, access, filter, setFilter, avansSum, carryAvans, incomeUzs, expenseUzs, balanceUzs,
    cashExpenseSum, cashlessExpenseSum, salaryCardTotal, salaryUnpaid, transferFuelSum, profit, driverStat, fuelUnit, locked, lockedTitle, openAvansModal,
}: SummaryRowProps) {
    const { t } = useTranslation()
    const unpaidHint =
        salaryUnpaid <= 0 ? undefined
        : salaryUnpaid === salaryCardTotal ? t("table.not_paid")
        : <>{t("table.not_paid")}: {formatMoney(salaryUnpaid)}</>
    return (
        <div className="flex items-center justify-between gap-3">
            <div className={cn("flex items-stretch gap-3 overflow-x-auto no-scrollbar", hideToggle && "flex-1")}>
                {hideToggle ?
                    <>
                        {access.avans.view && <SummaryCard label={t("trips.kclose.advance")} amountUzs={avansSum + carryAvans} variant="advance" active={filter === "avans"} onClick={() => setFilter("avans")} />}
                        {access.tushum.view && <SummaryCard label={t("trips.kclose.cash_trip_money")} amountUzs={incomeUzs - avansSum} variant="income" active={filter === "tushum"} onClick={() => setFilter("tushum")} />}
                        {access.xarajat.view && <SummaryCard label={t("trips.kirim.cash_expense")} amountUzs={cashExpenseSum} variant="expense" active={filter === "xarajat"} onClick={() => setFilter("xarajat")} />}
                        {access.naqdsiz.view && <SummaryCard label={t("trips.kirim.cashless_expense")} amountUzs={cashlessExpenseSum} variant="expense" active={filter === "naqdsiz"} onClick={() => setFilter("naqdsiz")} />}
                        {access.oylik.view && <SummaryCard label={t("trips.kclose.salary")} amountUzs={salaryCardTotal} sub={unpaidHint && <span className="text-xs text-muted-foreground">{unpaidHint}</span>} variant="expense" active={filter === "oylik"} onClick={() => setFilter("oylik")} />}
                        {profit != null && access.balance && <SummaryCard label={t("form.balance")} amountUzs={profit} variant={profit < 0 ? "expense" : "balance"} />}
                    </>
                :   <SummaryCard label={t("page.all_income")} amountUzs={incomeUzs} variant="income" />}
                {hideToggle ? null
                :   <SummaryCard label={t("page.all_expense")} amountUzs={expenseUzs} variant="expense" />}
                {hideToggle && <div className="ml-auto" />}
                {hideToggle ?
                    access.zapravka.view && <SummaryCard label={t("trips.kirim.fuel_transfer")} amountUzs={transferFuelSum} variant="expense" active={filter === "zapravka"} onClick={() => setFilter("zapravka")} />
                :   <SummaryCard label={mode === "haydovchi" ? t("form.balance") : t("table.profit")} amountUzs={balanceUzs} variant="balance" />}
                {mode === "haydovchi" && driverStat && access.fuelTank && (
                    <>
                        <SummaryCard
                            label={t("trips.kirim.fuel_in_tank")}
                            amountUzs={Number(driverStat.return_fuel_amount_uzs ?? 0)}
                            variant="balance"
                            hideAmount
                            sub={Number(driverStat.return_fuel ?? 0) > 0 ? <>{formatNumber(Number(driverStat.return_fuel))} {fuelUnit}</> : undefined}
                        />
                    </>
                )}
            </div>
            {mode === "haydovchi" && !hideToggle && (
                <Button
                    disabled={locked}
                    title={lockedTitle}
                    onClick={() => openAvansModal()}
                    variant="outline"
                    className="gap-1.5 shrink-0"
                >
                    <Plus size={16} />
                    {t("actions.give_advance")}
                </Button>
            )}
        </div>
    )
}
