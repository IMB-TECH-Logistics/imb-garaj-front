import { useGet } from "@/hooks/useGet"
import { num, som, usd } from "@/pages/home/kontragent/api"
import { StatCard, pct } from "@/pages/home/investors"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { INVESTOR_SUMMARY, InvestorSummary } from "./api"
import { toMonths, totals } from "./rows"
import { CompanyTable, CostTable, VehiclesTable } from "./sections"
import { InvestorView } from "./view"

const InvestorHisob = () => {
    const { t } = useTranslation()
    const [picked, setPicked] = useState<number | null>(null)
    const { data, isError } = useGet<InvestorSummary>(INVESTOR_SUMMARY, { params: picked ? { kontragent: picked } : undefined })

    if (isError) return <p className="text-sm text-muted-foreground">{t("investor_hisob.no_access")}</p>
    if (!data) return null
    if (!data.investor || !data.investment) return <p className="text-sm text-muted-foreground">{t("investor_hisob.empty")}</p>

    const { investor, investment } = data
    const rows = toMonths(data.months ?? [])
    const sum = totals(rows)
    const vehicleUzs = num(investment.vehicle_uzs)
    const invested = vehicleUzs + num(investment.cash)
    const perMonth = rows.length ? sum.profit / rows.length : 0
    const priced = vehicleUzs > 0 || investment.vehicle_count === 0
    const monthsLeft = priced && invested > sum.paid && perMonth > 0 ? Math.ceil((invested - sum.paid) / perMonth) : null
    const none = t("investor_hisob.not_set")

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">{investor.name}</h1>
                {data.investors.length > 1 && (
                    <select
                        aria-label={t("investors.fields.name")}
                        className="h-10 w-64 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        value={investor.id}
                        onChange={(e) => setPicked(Number(e.target.value))}
                    >
                        {data.investors.map((i) => (
                            <option key={i.id} value={i.id}>{i.name}</option>
                        ))}
                    </select>
                )}
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard label={t("investor_hisob.invested")} value={invested ? som(invested) : none} />
                <StatCard label={t("investor_hisob.returned")} value={som(sum.paid)} />
                <StatCard label={t("investor_hisob.returned_share")} value={priced && invested ? pct((sum.paid / invested) * 100) : "—"} />
                <StatCard
                    label={t("investor_hisob.payback")}
                    value={monthsLeft === null ? "—" : t("investor_hisob.months_left", { count: monthsLeft })}
                />
            </div>
            <InvestorView
                name={investor.name}
                rows={rows}
                info={{
                    vehicles: Array.from({ length: investment.vehicle_count }, (_, i) => String(i)),
                    vehicleValue: vehicleUzs ? som(vehicleUzs) : num(investment.vehicle_usd) ? usd(investment.vehicle_usd) : none,
                    cash: num(investment.cash) ? som(investment.cash) : none,
                }}
            />
            <VehiclesTable rows={data.vehicles ?? []} />
            <CostTable rows={data.company ?? []} />
            <CompanyTable rows={data.company ?? []} name={investor.name} />
        </div>
    )
}

export default InvestorHisob
