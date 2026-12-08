import { buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { amountText, num } from "@/pages/home/kontragent/api"
import { Link, useParams } from "@tanstack/react-router"
import { format } from "date-fns"
import { ArrowLeft } from "lucide-react"
import { useTranslation } from "react-i18next"
import { INVESTOR_LEDGER, LEDGER_PATH, LedgerDetail } from "./api"
import { balanceTone } from "."

const th = "px-4 py-2.5 text-left text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-4 py-3 text-sm align-top"

const InvestorLedgerDetailPage = () => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const { id } = useParams({ strict: false }) as { id: string }
    const { data } = useGet<LedgerDetail>(`${INVESTOR_LEDGER}/${id}`)
    if (!data) return null
    const KIND = {
        due: { text: t("investor_ledger.due", { defaultValue: "Ulush hisoblandi" }), cls: "border-primary/40 text-primary", sign: "+" },
        late: { text: t("investor_ledger.late", { defaultValue: "Kech qo'shilgan" }), cls: "border-amber-500/40 text-amber-600", sign: "" },
        leasing: { text: t("investor_ledger.leasing", { defaultValue: "Lizing" }), cls: "border-orange-500/40 text-orange-600", sign: "−" },
        given: { text: t("investor_ledger.given", { defaultValue: "Berildi" }), cls: "border-green-600/40 text-green-600", sign: "−" },
        taken: { text: t("investor_ledger.taken", { defaultValue: "Olindi" }), cls: "border-destructive/40 text-destructive", sign: "+" },
    }
    const stats = [
        { label: t("investor_ledger.due_total", { defaultValue: "Jami hisoblangan ulush" }), value: data.total.due },
        ...(num(data.total.late ?? 0) !== 0 ? [{ label: t("investor_ledger.late_total", { defaultValue: "Jami kech qo'shilgan" }), value: data.total.late ?? "0", tone: "text-amber-600" }] : []),
        { label: t("investor_ledger.leasing_total", { defaultValue: "Jami lizing" }), value: data.total.leasing ?? "0", tone: "text-orange-600" },
        { label: t("investor_ledger.given_total", { defaultValue: "Jami berildi" }), value: data.total.given, tone: "text-green-600" },
        { label: t("investor_ledger.taken_total", { defaultValue: "Jami olindi" }), value: data.total.taken, tone: "text-destructive" },
        { label: t("investor_ledger.balance", { defaultValue: "Balans (bizning qarz)" }), value: data.total.balance, tone: balanceTone(data.total.balance) },
    ]
    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex items-center gap-2">
                <Link to={LEDGER_PATH as never} className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label={t("actions.back")}>
                    <ArrowLeft className="h-4 w-4" />
                </Link>
                <h1 className="text-xl font-semibold">{data.name}</h1>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                {stats.map((s) => (
                    <Card key={s.label} className="border-none bg-muted/50 shadow-none">
                        <CardContent className="p-4">
                            <p className="text-sm text-muted-foreground">{s.label}</p>
                            <p className={cn("text-xl font-bold tabular-nums", s.tone)}>{amountText(s.value)}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>
            <Card className="min-w-0">
                <CardContent className="overflow-x-auto p-0">
                    <h2 className="px-4 pb-2 pt-3 text-base font-semibold">{t("investor_ledger.history", { defaultValue: "Tranzaksiyalar tarixi" })}</h2>
                    <table className="w-full min-w-[720px]">
                        <thead className="border-y bg-muted/50">
                            <tr>
                                <th className={th}>{t("office_fund.date", { defaultValue: "Sana" })}</th>
                                <th className={th}>{t("office_fund.type", { defaultValue: "Turi" })}</th>
                                <th className={cn(th, "text-right")}>{t("office_fund.amount", { defaultValue: "Summa" })}</th>
                                <th className={th}>{t("office_fund.comment", { defaultValue: "Izoh" })}</th>
                                <th className={cn(th, "text-right")}>{t("investor_ledger.balance_after", { defaultValue: "Balans" })}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {data.transactions.map((x, i) => {
                                const k = KIND[x.kind]
                                return (
                                    <tr key={`${x.kind}-${x.id ?? x.date}-${i}`}>
                                        <td className={cn(td, "whitespace-nowrap tabular-nums")}>{format(new Date(x.date), "dd.MM.yyyy")}</td>
                                        <td className={td}>
                                            <Badge variant="outline" className={k.cls}>
                                                {k.text}
                                            </Badge>
                                        </td>
                                        <td className={cn(td, "whitespace-nowrap text-right font-semibold tabular-nums")}>
                                            {k.sign}
                                            {amountText(num(x.amount))}
                                        </td>
                                        <td className={cn(td, "max-w-[360px] whitespace-pre-wrap break-words text-muted-foreground")}>
                                            {x.kind === "due" || x.kind === "leasing" ? label(x.comment) : x.comment || "—"}
                                        </td>
                                        <td className={cn(td, "whitespace-nowrap text-right tabular-nums", balanceTone(x.balance))}>{amountText(x.balance)}</td>
                                    </tr>
                                )
                            })}
                            {!data.transactions.length && (
                                <tr>
                                    <td colSpan={5} className="p-6 text-center text-sm text-muted-foreground">
                                        {t("office_fund.empty", { defaultValue: "Hali yozuv yo'q" })}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </CardContent>
            </Card>
        </div>
    )
}

export default InvestorLedgerDetailPage
