import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { amountText, num } from "@/pages/home/kontragent/api"
import { useTranslation } from "react-i18next"
import { LedgerDetail } from "./api"

const th = "px-4 py-2.5 text-left text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-4 py-3 text-sm align-top"
const sum = "whitespace-nowrap text-right tabular-nums"

const tone = (v: string | number) => (num(v) > 0 ? "text-green-600" : num(v) < 0 ? "text-destructive" : "text-muted-foreground")
const signed = (v: string | number) => (num(v) > 0 ? `+${amountText(v)}` : amountText(v))

export const PreJoinCard = ({ investor }: { investor: LedgerDetail }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const rows = investor.pre_join ?? []
    if (!rows.length) return null
    const kind = (k: string) => (k === "trailer" ? t("investor_ledger.pre_trailer", { defaultValue: "Tirkama" }) : t("investor_ledger.pre_truck", { defaultValue: "Mashina" }))
    return (
        <Card className="min-w-0">
            <CardContent className="overflow-x-auto p-0">
                <div className="px-4 pb-2 pt-3">
                    <h2 className="text-base font-semibold">{t("investor_ledger.pre_title", { defaultValue: "Ulushga qo'shilguncha" })}</h2>
                    <p className="text-sm text-muted-foreground">
                        {t("investor_ledger.pre_hint", { defaultValue: "Investorlar ro'yxatiga kirguncha topgan foydasi yoki zarari. Faqat egasining balansiga o'tadi." })}
                    </p>
                </div>
                <table className="w-full min-w-[820px]">
                    <thead className="border-y bg-muted/50">
                        <tr>
                            <th className={th}>{t("investor_ledger.pre_vehicle", { defaultValue: "Mashina" })}</th>
                            <th className={th}>{t("investor_ledger.month", { defaultValue: "Oy" })}</th>
                            <th className={cn(th, "text-right")}>{t("investor_ledger.pre_income", { defaultValue: "Tushum" })}</th>
                            <th className={cn(th, "text-right")}>{t("investor_ledger.pre_expense", { defaultValue: "Xarajat" })}</th>
                            <th className={cn(th, "text-right")}>{t("investor_ledger.pre_net", { defaultValue: "Foyda / zarar" })}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {rows.map((r) => (
                            <tr key={`${r.vehicle}-${r.month}`}>
                                <td className={cn(td, "whitespace-nowrap")}>
                                    <span className="font-medium">{r.plate}</span>
                                    <span className="ml-2 text-xs text-muted-foreground">{kind(r.kind)}</span>
                                </td>
                                <td className={cn(td, "whitespace-nowrap")}>{label(r.month)}</td>
                                <td className={cn(td, sum)}>{num(r.income) ? amountText(r.income) : "—"}</td>
                                <td className={cn(td, sum)}>{num(r.expense) ? amountText(r.expense) : "—"}</td>
                                <td className={cn(td, sum, "font-semibold", tone(r.net))}>{signed(r.net)}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot className="border-t bg-muted/30">
                        {(investor.pre_join_dues ?? []).map((d) => (
                            <tr key={`${d.month}-${d.target}`}>
                                <td className={cn(td, "font-medium")} colSpan={4}>
                                    {t("investor_ledger.pre_to_balance", { defaultValue: "{{month}} balansiga o'tdi", month: label(d.target) })}
                                    {num(d.office) > 0 && (
                                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                                            {t("investor_ledger.pre_office", { defaultValue: "{{net}} − ofis 10% ({{office}})", net: amountText(d.net), office: amountText(d.office) })}
                                        </span>
                                    )}
                                </td>
                                <td className={cn(td, sum, "text-base font-bold", tone(d.amount))}>{signed(d.amount)}</td>
                            </tr>
                        ))}
                    </tfoot>
                </table>
            </CardContent>
        </Card>
    )
}
