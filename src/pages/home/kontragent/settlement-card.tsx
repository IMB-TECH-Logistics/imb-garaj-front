import { Card, CardContent } from "@/components/ui/card"
import { looseSearch } from "@/lib/router-search"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { Link } from "@tanstack/react-router"
import { ChevronRight } from "lucide-react"
import { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { amountText, num, som } from "./api"
import { closedSum, Part, Settlement, SettlementRow, shownParts, useParts } from "./settlement"

const head = "px-4 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap"
const cell = "px-4 py-3 text-right text-sm tabular-nums whitespace-nowrap"
const first = "text-left"

const Left = ({ v, big }: { v: string | number; big?: boolean }) => {
    const { t } = useTranslation()
    const n = num(v)
    if (!n) return <span className="text-muted-foreground">{big ? t("contragent.settled") : "—"}</span>
    return <span className={n > 0 ? "text-green-600" : "text-destructive"}>{big ? som(Math.abs(n)) : amountText(n)}</span>
}

const MonthCard = ({ id, row, parts }: { id: number; row: SettlementRow; parts: Part[] }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const names = useParts()
    const lines: [string, ReactNode][] = [
        [t("contragent.settle.start", { defaultValue: "Oy boshida" }), num(row.start) ? amountText(row.start) : "—"],
        ...parts.map((p): [string, ReactNode] => [names[p], num(row[p]) ? amountText(row[p]) : "—"]),
    ]
    return (
        <Link to="/kontragentlar/$id/$month" params={{ id: String(id), month: row.month }} className="flex flex-col gap-2 px-4 py-3 active:bg-muted/50">
            <span className="flex items-center justify-between font-semibold">
                {label(row.month)}
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </span>
            {lines.map(([name, value]) => (
                <span key={name} className="flex justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">{name}</span>
                    <span className="tabular-nums">{value}</span>
                </span>
            ))}
            <span className="flex justify-between gap-3 border-t pt-2 text-sm font-semibold">
                <span>{t("contragent.settle.left", { defaultValue: "Qoldiq" })}</span>
                <span className="tabular-nums"><Left v={row.left} /></span>
            </span>
        </Link>
    )
}

export const SettlementCard = ({ id, data }: { id: number; data: Settlement }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const parts = useParts()
    const { rows, total } = data
    if (!total) return null
    const closed = closedSum(total)
    const shown = shownParts(total)
    const left = num(total.left)
    const stats: { name: string; value: ReactNode }[] = [
        { name: parts.should, value: som(total.should) },
        { name: t("contragent.settle.closed", { defaultValue: "Yopib berdi" }), value: som(closed) },
        { name: left < 0 ? t("contragent.we_owe") : t("contragent.they_owe"), value: <Left v={left} big /> },
    ]
    return (
        <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {stats.map((s) => (
                    <Card key={s.name}>
                        <CardContent className="flex flex-col gap-1 p-4">
                            <span className="text-sm text-muted-foreground">{s.name}</span>
                            <span className="text-2xl font-semibold tabular-nums">{s.value}</span>
                        </CardContent>
                    </Card>
                ))}
            </div>
            <Card className="min-w-0">
                <CardContent className="p-0">
                    <h2 className="px-4 pb-2 pt-3 text-base font-semibold">{t("contragent.settle.title", { defaultValue: "Oyma-oy hisob" })}</h2>
                    <div className="divide-y border-t sm:hidden">
                        {rows.map((r) => <MonthCard key={r.month} id={id} row={r} parts={shown} />)}
                    </div>
                    <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full min-w-[820px]">
                        <thead className="border-y bg-muted/50">
                            <tr>
                                <th className={cn(head, first)}>{t("fin_report.month")}</th>
                                <th className={head}>{t("contragent.settle.start", { defaultValue: "Oy boshida" })}</th>
                                {shown.map((p) => <th key={p} className={cn(head, "pr-[34px]")}>{parts[p]}</th>)}
                                <th className={head}>{t("contragent.settle.left", { defaultValue: "Qoldiq" })}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {rows.map((r) => (
                                <tr key={r.month}>
                                    <td className={cn(cell, first, "font-medium")}>
                                        <Link to="/kontragentlar/$id/$month" params={{ id: String(id), month: r.month }} className="hover:text-primary hover:underline">
                                            {label(r.month)}
                                        </Link>
                                    </td>
                                    <td className={cn(cell, "text-muted-foreground")}>{num(r.start) ? amountText(r.start) : "—"}</td>
                                    {shown.map((p) => (
                                        <td key={p} className={cn(cell, !num(r[p]) && "pr-[34px]")}>
                                            {num(r[p]) ?
                                                <Link
                                                    to="/kontragentlar/$id/$month"
                                                    params={{ id: String(id), month: r.month }}
                                                    search={looseSearch({ part: p })}
                                                    className="group inline-flex items-center gap-1 hover:text-primary"
                                                >
                                                    <span>
                                                        {amountText(r[p])}
                                                        {p === "should" && r.trips > 0 && (
                                                            <span className="block text-xs text-muted-foreground">{t("contragent.settle.trip_count", { defaultValue: "{{n}} ta reys", n: r.trips })}</span>
                                                        )}
                                                    </span>
                                                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary" />
                                                </Link>
                                            :   "—"}
                                        </td>
                                    ))}
                                    <td className={cn(cell, "font-semibold")}><Left v={r.left} /></td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="border-t bg-muted/50">
                            <tr>
                                <td className={cn(cell, first, "font-semibold")}>{t("investor_hisob.total")}</td>
                                <td />
                                {shown.map((p) => <td key={p} className={cn(cell, "pr-[34px] font-semibold")}>{num(total[p]) ? amountText(total[p]) : "—"}</td>)}
                                <td className={cn(cell, "font-semibold")}><Left v={total.left} /></td>
                            </tr>
                        </tfoot>
                    </table>
                    </div>
                </CardContent>
            </Card>
        </>
    )
}
