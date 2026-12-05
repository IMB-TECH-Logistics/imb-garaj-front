import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { amountText, num } from "@/pages/home/kontragent/api"
import { useState } from "react"
import { useTranslation } from "react-i18next"

export const INVESTOR_LEDGER = "kontragent/investor-shares/ledger"

type Sums = { due: string; given: string; taken: string; balance: string }
type Row = Sums & { month: string }
type Investor = { id: number; name: string; rows: Row[]; total: Sums }
type Ledger = { months: string[]; investors: Investor[] }

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap first:text-left"
const td = "px-3 py-2.5 text-right text-sm tabular-nums whitespace-nowrap first:text-left"

const Money = ({ v, tone }: { v: string | number; tone?: string }) =>
    num(v) ? <span className={tone}>{amountText(v)}</span> : <span className="text-muted-foreground">—</span>

const Balance = ({ v }: { v: string | number }) => (
    <span className={cn("font-semibold", num(v) > 0 ? "text-destructive" : num(v) < 0 ? "text-green-600" : "text-muted-foreground")}>
        {amountText(v)}
    </span>
)

const InvestorLedgerPage = () => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const { data } = useGet<Ledger>(INVESTOR_LEDGER)
    const [tab, setTab] = useState("all")
    if (!data) return null
    const investors = data.investors.filter((i) => [i.total.due, i.total.given, i.total.taken].some((v) => num(v) !== 0))
    const current = investors.find((i) => String(i.id) === tab)
    const H = {
        due: t("investor_ledger.due", { defaultValue: "Hisoblangan ulush" }),
        given: t("investor_ledger.given", { defaultValue: "Berildi" }),
        taken: t("investor_ledger.taken", { defaultValue: "Olindi" }),
        balance: t("investor_ledger.balance", { defaultValue: "Qoldiq (bizning qarz)" }),
    }

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <h1 className="text-xl font-semibold">{t("nav.investor_ledger", { defaultValue: "Investor oldi-berdi" })}</h1>
            <Card className="min-w-0">
                <CardContent className="overflow-x-auto p-0">
                    <div className="p-3">
                        <Tabs value={tab} onValueChange={setTab}>
                            <TabsList className="h-auto flex-wrap justify-start">
                                <TabsTrigger value="all">{t("investor_ledger.all", { defaultValue: "Hammasi" })}</TabsTrigger>
                                {investors.map((i) => (
                                    <TabsTrigger key={i.id} value={String(i.id)}>
                                        {i.name}
                                    </TabsTrigger>
                                ))}
                            </TabsList>
                        </Tabs>
                    </div>
                    {current ? (
                        <table className="w-full min-w-[720px]">
                            <thead className="border-y bg-muted/50">
                                <tr>
                                    <th className={th}>{t("investor_shares.month")}</th>
                                    <th className={th}>{H.due}</th>
                                    <th className={th}>{H.given}</th>
                                    <th className={th}>{H.taken}</th>
                                    <th className={th}>{H.balance}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {current.rows.map((r) => (
                                    <tr key={r.month}>
                                        <td className={cn(td, "font-medium")}>{label(r.month)}</td>
                                        <td className={td}>
                                            <Money v={r.due} />
                                        </td>
                                        <td className={td}>
                                            <Money v={r.given} tone="text-green-600" />
                                        </td>
                                        <td className={td}>
                                            <Money v={r.taken} tone="text-destructive" />
                                        </td>
                                        <td className={td}>
                                            <Balance v={r.balance} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="border-t bg-muted/50">
                                <tr>
                                    <td className={cn(td, "font-semibold")}>{t("investor_hisob.total")}</td>
                                    <td className={cn(td, "font-semibold")}>{amountText(current.total.due)}</td>
                                    <td className={cn(td, "font-semibold")}>{amountText(current.total.given)}</td>
                                    <td className={cn(td, "font-semibold")}>{amountText(current.total.taken)}</td>
                                    <td className={td}>
                                        <Balance v={current.total.balance} />
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    ) : (
                        <table className="w-full min-w-[720px]">
                            <thead className="border-y bg-muted/50">
                                <tr>
                                    <th className={th}>{t("investor_shares.owner")}</th>
                                    <th className={th}>{H.due}</th>
                                    <th className={th}>{H.given}</th>
                                    <th className={th}>{H.taken}</th>
                                    <th className={th}>{H.balance}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {investors.map((i) => (
                                    <tr key={i.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setTab(String(i.id))}>
                                        <td className={cn(td, "font-medium")}>{i.name}</td>
                                        <td className={td}>
                                            <Money v={i.total.due} />
                                        </td>
                                        <td className={td}>
                                            <Money v={i.total.given} tone="text-green-600" />
                                        </td>
                                        <td className={td}>
                                            <Money v={i.total.taken} tone="text-destructive" />
                                        </td>
                                        <td className={td}>
                                            <Balance v={i.total.balance} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="border-t bg-muted/50">
                                <tr>
                                    <td className={cn(td, "font-semibold")}>{t("investor_hisob.total")}</td>
                                    {(["due", "given", "taken", "balance"] as const).map((f) => (
                                        <td key={f} className={cn(td, "font-semibold")}>
                                            {amountText(investors.reduce((s, i) => s + num(i.total[f]), 0))}
                                        </td>
                                    ))}
                                </tr>
                            </tfoot>
                        </table>
                    )}
                </CardContent>
            </Card>
            <p className="text-xs text-muted-foreground">
                {t("investor_ledger.hint", {
                    defaultValue:
                        "Berildi / Olindi — kontragent hisobidagi pul yozuvlari (kassadan investorga chiqim yoki undan kirim). Qoldiq = hisoblangan − berildi + olindi, oyma-oy yig'ilib boradi.",
                })}
            </p>
        </div>
    )
}

export default InvestorLedgerPage
