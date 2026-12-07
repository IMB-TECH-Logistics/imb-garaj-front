import { Card, CardContent } from "@/components/ui/card"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useVstFinance } from "@/hooks/use-vst-finance"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { DUE_GIVEN, Due, DueGiven, REPORT_DUES } from "@/pages/home/moliyaviy-hisobot/dues-api"
import { netGroups } from "@/pages/home/moliyaviy-hisobot/dues"
import { Fragment } from "react"
import { useTranslation } from "react-i18next"
import { amountText, num, som } from "./api"

const cell = "px-4 py-2.5 text-right text-sm tabular-nums whitespace-nowrap first:text-left"
const head = cn(cell, "font-medium text-muted-foreground")

type Month = { month: string; should: number; paid: number; left: number }

const toMonths = (rows: Due[]): Month[] => {
    const months = [...new Set(rows.map((r) => r.month))].sort().reverse()
    return months.map((month) => {
        const own = rows.filter((r) => r.month === month)
        const sum = (f: (r: Due) => number) => own.reduce((s, r) => s + f(r), 0)
        return {
            month,
            should: sum((r) => num(r.amount) - num(r.deducted)),
            paid: sum((r) => num(r.paid)),
            left: sum((r) => Math.max(num(r.left), 0)),
        }
    })
}

export const useKontragentDues = (kontragentId: number) => {
    const vst = useVstFinance()
    const allowed = useHasAction(["fin_report_view", "fin_report_control"]) && !vst
    const { data: dues = [] } = useGet<Due[]>(REPORT_DUES, { enabled: allowed })
    const { data: given = [] } = useGet<DueGiven[]>(DUE_GIVEN, { enabled: allowed })
    const own = dues.filter((d) => d.kontragent === kontragentId)
    const rows = toMonths(own.filter((d) => d.direction === "receive"))
    return { rows: allowed ? rows : [], groups: netGroups(own, given) }
}

export const DuesSummary = ({ kontragentId }: { kontragentId: number }) => {
    const { t } = useTranslation()
    const { rows, groups } = useKontragentDues(kontragentId)
    if (!rows.length) return null
    const plus = rows.reduce((s, r) => s + r.left, 0)
    const minus = groups.reduce((s, g) => s + g.minus.reduce((a, m) => a + m.amount, 0), 0)
    const total = plus - minus
    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Card>
                <CardContent className="flex flex-col gap-1 p-4">
                    <span className="text-sm text-muted-foreground">{t("fin_report.dues.net.card_plus")}</span>
                    <span className="text-2xl font-semibold tabular-nums">{som(plus)}</span>
                </CardContent>
            </Card>
            <Card>
                <CardContent className="flex flex-col gap-1 p-4">
                    <span className="text-sm text-muted-foreground">{t("fin_report.dues.net.card_minus")}</span>
                    <span className="text-2xl font-semibold tabular-nums">{som(minus)}</span>
                </CardContent>
            </Card>
            <Card className={cn(total < 0 && "border-destructive/40", total > 0 && "border-green-600/40")}>
                <CardContent className="flex flex-col gap-1 p-4">
                    <span className="text-sm text-muted-foreground">
                        {t("fin_report.dues.net.diff")}
                        {total !== 0 && ` · ${t(total < 0 ? "contragent.we_owe" : "contragent.they_owe")}`}
                    </span>
                    <span className={cn("text-2xl font-semibold tabular-nums", total < 0 && "text-destructive", total > 0 && "text-green-600")}>
                        {total ? som(Math.abs(total)) : t("contragent.settled")}
                    </span>
                </CardContent>
            </Card>
        </div>
    )
}

export const DuesCard = ({ kontragentId }: { kontragentId: number }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const { rows, groups } = useKontragentDues(kontragentId)
    if (!rows.length) return null
    const total = (k: "should" | "paid" | "left") => rows.reduce((s, r) => s + r[k], 0)
    const show = (v: number) => (v > 0 ? amountText(v) : "—")
    return (
        <Card className="min-w-0">
            <CardContent className="overflow-x-auto p-0">
                <h2 className="px-4 pb-2 pt-3 text-base font-semibold">{t("fin_report.dues.receive")}</h2>
                <table className="w-full min-w-[520px]">
                    <thead className="border-y bg-muted/50">
                        <tr>
                            <th className={head}>{t("fin_report.month")}</th>
                            <th className={head}>{t("fin_report.dues.net.should")}</th>
                            <th className={head}>{t("fin_report.dues.net.paid")}</th>
                            <th className={head}>{t("fin_report.dues.net.left")}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {rows.map((r) => (
                            <tr key={r.month}>
                                <td className={cn(cell, "font-medium")}>{label(r.month)}</td>
                                <td className={cell}>{show(r.should)}</td>
                                <td className={cell}>{show(r.paid)}</td>
                                <td className={cn(cell, "font-semibold")}>{show(r.left)}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot className="border-t bg-muted/50">
                        <tr>
                            <td className={cn(cell, "font-semibold")}>{t("investor_hisob.total")}</td>
                            <td className={cn(cell, "font-semibold")}>{show(total("should"))}</td>
                            <td className={cn(cell, "font-semibold")}>{show(total("paid"))}</td>
                            <td className={cn(cell, "font-semibold")}>{show(total("left"))}</td>
                        </tr>
                        {groups.map((g) => (
                            <Fragment key={g.id}>
                                {g.minus.map((m) => (
                                    <tr key={m.key}>
                                        <td className={cn(cell, "text-muted-foreground")} colSpan={3}>
                                            {t(`fin_report.dues.net.${m.key}`)}
                                        </td>
                                        <td className={cn(cell, "text-destructive")}>−{amountText(m.amount)}</td>
                                    </tr>
                                ))}
                                <tr className="border-t">
                                    <td className={cn(cell, "font-semibold")} colSpan={3}>
                                        {t(`fin_report.dues.net.${g.total < 0 ? "total_we" : "total_they"}`, { name: g.name })}
                                    </td>
                                    <td className={cn(cell, "font-semibold", g.total < 0 ? "text-destructive" : "text-green-600")}>
                                        {g.total < 0 ? "−" : "+"}
                                        {amountText(Math.abs(g.total))}
                                    </td>
                                </tr>
                            </Fragment>
                        ))}
                    </tfoot>
                </table>
            </CardContent>
        </Card>
    )
}
