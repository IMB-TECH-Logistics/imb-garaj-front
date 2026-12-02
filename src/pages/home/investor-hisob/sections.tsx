import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { amountText, num } from "@/pages/home/kontragent/api"
import { pct } from "@/pages/home/investors"
import { ReactNode, useState } from "react"
import { useTranslation } from "react-i18next"
import { InvestorSummary } from "./api"
import { useMonthLabel } from "./view"

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap first:text-left"
const td = "px-3 py-2.5 text-right text-sm tabular-nums whitespace-nowrap first:text-left"

type Line = { name: string; values: number[]; notes?: Record<number, string> }

const SumTable = ({ title, head, lines, action }: { title: string; head: string[]; lines: Line[]; action?: ReactNode }) => {
    const { t } = useTranslation()
    const cell = (v: number) => (Math.round(v) === 0 ? "—" : `${v < 0 ? "−" : ""}${amountText(Math.abs(v))}`)
    if (!lines.length) return null
    return (
        <Card className="min-w-0">
            <CardContent className="overflow-x-auto p-0">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2 pt-3">
                    <h2 className="text-base font-semibold">{title}</h2>
                    {action}
                </div>
                <table className="w-full min-w-[640px]">
                    <thead className="border-y bg-muted/50">
                        <tr>{head.map((h) => <th key={h} className={th}>{h}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y">
                        {lines.map((l) => (
                            <tr key={l.name}>
                                <td className={cn(td, "font-medium")}>{l.name}</td>
                                {l.values.map((v, i) => (
                                    <td key={i} className={cn(td, v < 0 && "text-destructive", i === l.values.length - 1 && "font-semibold")}>
                                        {cell(v)}
                                        {l.notes?.[i] && <span className="ml-1.5 text-xs font-normal text-muted-foreground">{l.notes[i]}</span>}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                    <tfoot className="border-t bg-muted/50">
                        <tr>
                            <td className={cn(td, "font-semibold")}>{t("investor_hisob.total")}</td>
                            {lines[0].values.map((_, i) => {
                                const s = lines.reduce((a, l) => a + l.values[i], 0)
                                return <td key={i} className={cn(td, "font-semibold", s < 0 && "text-destructive")}>{cell(s)}</td>
                            })}
                        </tr>
                    </tfoot>
                </table>
            </CardContent>
        </Card>
    )
}

export const VehiclesTable = ({ rows }: { rows: NonNullable<InvestorSummary["vehicles"]> }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const [month, setMonth] = useState("all")
    const months = [...new Set(rows.map((r) => r.month))].sort()
    if (!months.length) return null
    const shown = rows.filter((r) => month === "all" || r.month === month)
    const plates = [...new Set(shown.map((r) => r.plate))]
    const lines = plates.map((plate) => {
        const own = shown.filter((r) => r.plate === plate)
        const sum = (f: (r: (typeof rows)[number]) => number) => own.reduce((a, r) => a + f(r), 0)
        return { name: plate, values: [sum((r) => r.orders), sum((r) => num(r.km)), sum((r) => r.working_days), sum((r) => r.idle_days), sum((r) => num(r.income)), sum((r) => num(r.expense)), sum((r) => num(r.rent)), sum((r) => num(r.net))] }
    })
    const period = month === "all" ? `${label(months[0])} – ${label(months[months.length - 1])}` : label(month)
    return (
        <SumTable
            title={`${t("investor_hisob.vehicles_title")} · ${period}`}
            head={[t("investor_hisob.vehicle"), t("investor_hisob.orders"), t("investor_hisob.km"), t("investor_hisob.working_days"), t("investor_hisob.idle_days"), t("investor_hisob.revenue"), t("investor_hisob.expense"), t("investor_hisob.rent"), t("investor_hisob.profit")]}
            lines={lines}
            action={
                <select
                    aria-label={t("investor_hisob.month")}
                    className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                >
                    <option value="all">{t("investor_hisob.all_months")}</option>
                    {months.map((m) => <option key={m} value={m}>{label(m)}</option>)}
                </select>
            }
        />
    )
}

type CompanyRows = NonNullable<InvestorSummary["company"]>

export const CostTable = ({ rows }: { rows: CompanyRows }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    return (
        <SumTable
            title={t("investor_hisob.cost_title")}
            head={[t("investor_hisob.month"), t("investor_hisob.fuel"), t("investor_hisob.salary"), t("investor_hisob.vehicle_cost"), t("investor_hisob.other"), t("investor_hisob.cost_total")]}
            lines={rows.map((r) => ({ name: label(r.month), values: [num(r.costs.fuel), num(r.costs.salary), num(r.costs.vehicle), num(r.costs.other), num(r.costs.total)] }))}
        />
    )
}

export const CompanyTable = ({ rows, name }: { rows: CompanyRows; name: string }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    return (
        <SumTable
            title={t("investor_hisob.company_title")}
            head={[t("investor_hisob.month"), t("investor_hisob.revenue"), t("investor_hisob.expense"), t("investor_hisob.rent"), t("investor_hisob.profit"), name, t("investor_hisob.other_owners"), t("investor_hisob.firm_part")]}
            lines={rows.map((r) => ({ name: label(r.month), values: [num(r.income), num(r.costs.total), num(r.rent), num(r.net), num(r.dividend), num(r.net) - num(r.dividend) - num(r.firm_amount), num(r.firm_amount)], notes: { 4: pct(num(r.pct)), 5: pct(100 - num(r.pct) - num(r.firm_share)), 6: pct(num(r.firm_share)) } }))}
        />
    )
}
