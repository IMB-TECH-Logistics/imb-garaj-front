import { Card, CardContent } from "@/components/ui/card"
import Select from "@/components/ui/select"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { amountText } from "@/pages/home/kontragent/api"
import { useNavigate } from "@tanstack/react-router"
import { ChevronRight } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { INVESTOR_LEDGER, Ledger, LEDGER_PATH } from "./api"
import { balanceTone, COLS, rowValue, useColLabel } from "./cols"

const th = "px-4 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap first:text-left"
const td = "px-4 py-3 text-right text-sm tabular-nums whitespace-nowrap first:text-left"

const InvestorLedgerPage = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const label = useMonthLabel()
    const colLabel = useColLabel()
    const [picked, setPicked] = useState<string | null>(null)
    const { data } = useGet<Ledger>(INVESTOR_LEDGER)
    if (!data) return null
    const month = picked ?? data.months[0] ?? ""
    const list = data.investors.map((i) => ({ ...i, row: i.rows?.find((r) => r.month === month) }))
    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">{t("nav.investor_ledger", { defaultValue: "Oldi-berdi" })}</h1>
                {month && (
                    <Select
                        label=""
                        className="w-48"
                        ariaLabel={t("investor_ledger.month", { defaultValue: "Oy" })}
                        value={month}
                        setValue={setPicked}
                        options={data.months.map((m) => ({ value: m, label: label(m) }))}
                    />
                )}
            </div>
            <Card className="min-w-0">
                <CardContent className="overflow-x-auto p-0">
                    <table className="w-full min-w-[980px]">
                        <thead className="border-b bg-muted/50">
                            <tr>
                                <th className={th}>{t("investor_shares.owner")}</th>
                                {COLS.map((c) => (
                                    <th key={c.key} className={th}>
                                        {colLabel(c.key)}
                                    </th>
                                ))}
                                <th className="w-10" />
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {list.map((i) => (
                                <tr key={i.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate({ to: `${LEDGER_PATH}/${i.id}` as never })}>
                                    <td className={cn(td, "font-medium")}>{i.name}</td>
                                    {COLS.map((c) => {
                                        const v = rowValue(i.row, c.key)
                                        return (
                                            <td key={c.key} className={cn(td, c.key === "balance" && cn("font-semibold", balanceTone(v)), !v && "text-muted-foreground")}>
                                                {v ? amountText(v) : "—"}
                                            </td>
                                        )
                                    })}
                                    <td className="pr-3 text-muted-foreground">
                                        <ChevronRight className="h-4 w-4" />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="border-t bg-muted/50">
                            <tr>
                                <td className={cn(td, "font-semibold")}>{t("investor_hisob.total")}</td>
                                {COLS.map((c) => {
                                    const v = list.reduce((s, i) => s + rowValue(i.row, c.key), 0)
                                    return (
                                        <td key={c.key} className={cn(td, "font-semibold")}>
                                            {v ? amountText(v) : "—"}
                                        </td>
                                    )
                                })}
                                <td />
                            </tr>
                        </tfoot>
                    </table>
                </CardContent>
            </Card>
            <p className="text-xs text-muted-foreground">
                {t("investor_ledger.legend_formula", {
                    defaultValue:
                        "Balans = oy boshida + daromadi − lizing − investorga berildi + investordan olindi. Musbat bo'lsa biz investorga qarzdormiz, minus bo'lsa investor bizga qarzdor. Olinmagan pul keyingi oyga o'tadi.",
                })}
            </p>
        </div>
    )
}

export default InvestorLedgerPage
