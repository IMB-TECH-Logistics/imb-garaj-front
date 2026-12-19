import { cn } from "@/lib/utils"
import { subMoney } from "@/lib/money-math"
import { num } from "@/pages/home/kontragent/api"
import { MonthlyReport, RENT_PARTS } from "@/pages/home/moliyaviy-hisobot/api"
import { ChevronDown } from "lucide-react"
import { Fragment, ReactNode } from "react"
import type { TFunction } from "i18next"
import { Line, Amt, Delta, Col } from "./matrix-parts"

export const marja = (v: number, inc: number) => (inc ? `${((v / inc) * 100).toFixed(1)}%` : "—")

export function buildLines(t: TFunction, investors: [number, string][]): Line[] {
    const dist = (k: string) => (r: MonthlyReport) => (r as Col)._dist?.[k] ?? 0

    const rentParts = (r: MonthlyReport) => dist("rent_head")(r) + dist("rent_trailer")(r)
    const rentRest = (r: MonthlyReport) => subMoney(num(r.rent_total), rentParts(r))
    const noParts = (rs: MonthlyReport[]) => rs.every((r) => !rentParts(r))

    const neg = (f: (r: MonthlyReport) => number) => (r: MonthlyReport) => -f(r)
    const lines: Line[] = [
        { key: "income", label: t("fin_report.lines.income"), get: (r) => num(r.income) },
        {
            key: "trip",
            label: t("fin_report.lines.trip_expense"),
            get: neg((r) => num(r.trip_expense)),
            expense: true,
            children: [
                { key: "fuel", label: t("fin_report.lines.trip_fuel"), get: neg((r) => num(r.trip_fuel)), expense: true },
                { key: "salary", label: t("fin_report.lines.trip_salary"), get: neg((r) => num(r.trip_salary)), expense: true },
                { key: "trip_other", label: t("fin_report.lines.trip_other"), get: neg((r) => num(r.trip_other)), expense: true },
            ],
        },
        {
            key: "other",
            label: t("fin_report.lines.other_expense"),
            get: neg((r) => num(r.other_expense)),
            expense: true,
            children: [
                { key: "cve", label: t("fin_report.lines.company_vehicle_expense"), get: neg((r) => num(r.company_vehicle_expense)), expense: true },
                { key: "ok", label: t("fin_report.lines.other_kassa"), get: neg((r) => num(r.other)), expense: true },
            ],
        },
        { key: "profit", label: t("fin_report.lines.profit"), get: (r) => num(r.profit), kind: "head", margin: true },
        {
            key: "tax",
            label: t("fin_report.lines.tax"),
            get: neg((r) => num(r.tax_total)),
            kind: "indent",
            expense: true,
            children: [
                ...(["tax_profit", "tax_vat", "tax_payroll", "tax_cash"] as const).map((k) => ({
                    key: k,
                    label: t(`fin_report.lines.${k}`),
                    get: neg((r: MonthlyReport) => num(r[k])),
                    expense: true,
                })),
                { key: "tax_o", label: t("fin_report.lines.tax_other"), get: neg((r) => num(r.tax)), expense: true, hide: (rs) => rs.every((r) => !num(r.tax)) },
            ],
        },
        { key: "mgmt", label: t("fin_report.lines.management"), get: neg((r) => num(r.management_total)), kind: "indent", expense: true },
        { key: "rent", label: t("fin_report.lines.rent"), get: neg((r) => num(r.rent_total)), kind: "indent", expense: true, hide: (rs) => !noParts(rs) },
        ...RENT_PARTS.map((part) => ({
            key: `rent_${part}`,
            label: `${t("fin_report.lines.rent")} — ${t(`fin_report.part.${part}`)}`,
            get: neg(dist(`rent_${part}`)),
            kind: "indent" as const,
            expense: true,
            hide: noParts,
        })),
        {
            key: "rent_rest",
            label: t("fin_report.lines.rent_kassa"),
            get: neg(rentRest),
            kind: "indent",
            expense: true,
            hide: (rs) => noParts(rs) || rs.every((r) => !rentRest(r)),
        },
        {
            key: "leasing",
            label: t("fin_report.lines.leasing"),
            get: neg((r) => num(r.leasing_total)),
            kind: "indent",
            expense: true,
            hide: (rs) => rs.every((r) => !num(r.leasing_total)),
        },
        { key: "net", label: t("fin_report.lines.net"), get: (r) => num(r.net), kind: "total", margin: true },
        { key: "d_firm", label: t("fin_report.dist.firm"), get: dist("firm"), kind: "indent" },
        {
            key: "d_inv",
            label: t("fin_report.dist.investors"),
            get: dist("investors"),
            kind: "indent",
            hide: (rs) => rs.every((r) => !dist("investors")(r)) && !investors.length,
            children: investors.map(([id, name]) => ({
                key: `d_inv_${id}`,
                label: name,
                get: dist(`inv_${id}`),
                hide: (rs: MonthlyReport[]) => rs.every((r) => !dist(`inv_${id}`)(r)),
            })),
        },
    ]
    return lines
}

export type LineCtx = {
    months: Col[]
    open: Record<string, boolean>
    setOpen: React.Dispatch<React.SetStateAction<Record<string, boolean>>>
    showDelta: boolean
    sum: (f: (r: MonthlyReport) => number) => number
    totIncome: number
}

export const renderLine = (ctx: LineCtx, l: Line, depth: number): ReactNode => {
    const { months, open, setOpen, showDelta, sum, totIncome } = ctx
    if (l.hide?.(months)) return null
    const strong = l.kind === "head" || l.kind === "total"
    const canOpen = !!l.children?.length
    const isOpen = !!open[l.key]
    const total = sum(l.get)
    return (
        <Fragment key={l.key}>
            <tr
                onClick={canOpen ? () => setOpen((o) => ({ ...o, [l.key]: !o[l.key] })) : undefined}
                className={cn("border-b", depth > 0 && "bg-muted/10 text-xs", strong && "bg-muted", canOpen && "cursor-pointer hover:bg-muted/30")}
            >
                <td
                    className={cn(
                        "sticky left-0 z-10 bg-card px-4 whitespace-nowrap align-top",
                        depth > 0 ? "py-1.5 pl-11 text-muted-foreground" : "py-1.5",
                        l.kind === "indent" && "pl-8 text-muted-foreground",
                        strong && "font-semibold bg-muted",
                    )}
                >
                    <span className="inline-flex items-center gap-1.5">
                        {canOpen ?
                            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", !isOpen && "-rotate-90")} />
                        : depth === 0 && <span className="w-3.5" />}
                        {l.label}
                    </span>
                </td>
                {months.map((r, i) => {
                    const v = l.get(r)
                    return (
                        <td key={r.id} className="px-3 py-1.5 text-right align-top">
                            <Amt v={v} strong={strong} />
                            {l.margin && <div className="text-[11px] text-muted-foreground">marja {marja(v, num(r.income))}</div>}
                            {showDelta && i > 0 && (r._n ?? 1) === (months[i - 1]!._n ?? 1) && (
                                <Delta cur={v} prev={l.get(months[i - 1]!)} expense={l.expense} />
                            )}
                        </td>
                    )
                })}
                <td className={cn("sticky right-0 z-10 px-4 py-1.5 text-right align-top border-l", strong ? "bg-muted" : "bg-card")}>
                    <Amt v={total} strong />
                    {l.margin && <div className="text-[11px] text-muted-foreground">marja {marja(total, totIncome)}</div>}
                </td>
            </tr>
            {isOpen && l.children?.map((c) => renderLine(ctx, c, depth + 1))}
        </Fragment>
    )
}
