import { Card, CardContent } from "@/components/ui/card"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { amountText, num } from "@/pages/home/kontragent/api"
import { useNavigate } from "@tanstack/react-router"
import { ChevronRight } from "lucide-react"
import { useTranslation } from "react-i18next"
import { INVESTOR_LEDGER, Ledger, LEDGER_PATH } from "./api"

const th = "px-4 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap first:text-left"
const td = "px-4 py-3 text-right text-sm tabular-nums whitespace-nowrap first:text-left"

export const balanceTone = (v: string | number) => (num(v) > 0 ? "text-destructive" : num(v) < 0 ? "text-green-600" : "text-muted-foreground")

const InvestorLedgerPage = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { data } = useGet<Ledger>(INVESTOR_LEDGER)
    if (!data) return null
    const investors = data.investors.filter((i) => [i.total.due, i.total.late ?? 0, i.total.leasing ?? 0, i.total.given, i.total.taken].some((v) => num(v) !== 0))
    const total = investors.reduce((s, i) => s + num(i.total.balance), 0)
    return (
        <div className="flex min-w-0 flex-col gap-4">
            <h1 className="text-xl font-semibold">{t("nav.investor_ledger", { defaultValue: "Oldi-berdi" })}</h1>
            <Card className="min-w-0">
                <CardContent className="overflow-x-auto p-0">
                    <table className="w-full min-w-[520px]">
                        <thead className="border-b bg-muted/50">
                            <tr>
                                <th className={th}>{t("investor_shares.owner")}</th>
                                <th className={th}>{t("investor_ledger.balance", { defaultValue: "Balans (bizning qarz)" })}</th>
                                <th className="w-10" />
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {investors.map((i) => (
                                <tr
                                    key={i.id}
                                    className="cursor-pointer hover:bg-muted/50"
                                    onClick={() => navigate({ to: `${LEDGER_PATH}/${i.id}` as never })}
                                >
                                    <td className={cn(td, "font-medium")}>{i.name}</td>
                                    <td className={cn(td, "font-semibold", balanceTone(i.total.balance))}>{amountText(i.total.balance)}</td>
                                    <td className="pr-3 text-muted-foreground">
                                        <ChevronRight className="h-4 w-4" />
                                    </td>
                                </tr>
                            ))}
                            {!investors.length && (
                                <tr>
                                    <td colSpan={3} className="p-6 text-center text-sm text-muted-foreground">
                                        {t("investor_shares.empty")}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                        <tfoot className="border-t bg-muted/50">
                            <tr>
                                <td className={cn(td, "font-semibold")}>{t("investor_hisob.total")}</td>
                                <td className={cn(td, "font-semibold")}>{amountText(total)}</td>
                                <td />
                            </tr>
                        </tfoot>
                    </table>
                </CardContent>
            </Card>
        </div>
    )
}

export default InvestorLedgerPage
