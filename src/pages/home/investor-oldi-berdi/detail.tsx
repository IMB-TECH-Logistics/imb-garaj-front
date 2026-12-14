import { Button, buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { useHasAction } from "@/constants/useUser"
import { useDelete } from "@/hooks/useDelete"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { useContracts } from "@/pages/home/investor-lizing/api"
import { cash } from "@/pages/home/investor-lizing/calc"
import { amountText, num } from "@/pages/home/kontragent/api"
import { Link, useParams } from "@tanstack/react-router"
import { format } from "date-fns"
import { ArrowLeft, Trash2 } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { INVESTOR_LEDGER, LEDGER_PATH, LedgerDetail } from "./api"
import { balanceTone, COLS, rowValue, useColLabel } from "./cols"
import { CashDialog, useLedgerOptions } from "./dialogs"

const th = "px-4 py-2.5 text-left text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-4 py-3 text-sm align-top"

const InvestorLedgerDetailPage = () => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const colLabel = useColLabel()
    const cashier = useHasAction("kassa_cashier_control")
    const editable = useHasAction("investor_control")
    const [dialog, setDialog] = useState<"in" | "out" | null>(null)
    const { mutate: remove } = useDelete(useLedgerOptions())
    const { id } = useParams({ strict: false }) as { id: string }
    const { data } = useGet<LedgerDetail>(`${INVESTOR_LEDGER}/${id}`)
    const { contracts } = useContracts()
    if (!data) return null
    const leases = contracts.filter((c) => c.kontragent === data.id && !c.closed)
    const leaseSum = (k: "total" | "remaining") =>
        (["USD", "UZS"] as const)
            .filter((cur) => leases.some((c) => c.currency === cur))
            .map((cur) => cash(leases.filter((c) => c.currency === cur).reduce((x, c) => x + c.summary[k], 0), cur))
            .join(" + ")
    const KIND = {
        due: { text: t("investor_ledger.due", { defaultValue: "Ulush hisoblandi" }), cls: "border-primary/40 text-primary" },
        late: { text: t("investor_ledger.late", { defaultValue: "Kech qo'shilgan" }), cls: "border-amber-500/40 text-amber-600" },
        leasing: { text: t("investor_ledger.leasing", { defaultValue: "Lizing" }), cls: "border-orange-500/40 text-orange-600" },
        given: { text: t("investor_ledger.given_to", { defaultValue: "Investorga berildi" }), cls: "border-green-600/40 text-green-600" },
        taken: { text: t("investor_ledger.taken_from", { defaultValue: "Investordan olindi" }), cls: "border-destructive/40 text-destructive" },
    }
    const stats: { label: string; value: string; tone?: string; sub?: string }[] = [
        { label: t("investor_ledger.due_total", { defaultValue: "Jami hisoblangan ulush" }), value: amountText(data.total.due) },
        ...(num(data.total.late ?? 0) !== 0 ? [{ label: t("investor_ledger.late_total", { defaultValue: "Jami kech qo'shilgan" }), value: amountText(data.total.late ?? "0"), tone: "text-amber-600" }] : []),
        ...(leases.length ?
            [
                {
                    label: t("investor_ledger.lease_total", { defaultValue: "Jami lizing" }),
                    value: leaseSum("total"),
                    sub: t("investor_ledger.lease_left", { defaultValue: "{{n}} ta mashina · qoldi {{sum}}", n: leases.length, sum: leaseSum("remaining") }),
                },
            ]
        :   []),
        { label: t("investor_ledger.leasing_charged", { defaultValue: "Ayirilgan lizing" }), value: amountText(data.total.leasing ?? "0"), tone: "text-orange-600" },
        { label: t("investor_ledger.given_total", { defaultValue: "Jami berildi" }), value: amountText(data.total.given), tone: "text-green-600" },
        { label: t("investor_ledger.taken_total", { defaultValue: "Jami olindi" }), value: amountText(data.total.taken), tone: "text-destructive" },
        { label: t("investor_ledger.balance", { defaultValue: "Balans (bizning qarz)" }), value: amountText(data.total.balance), tone: balanceTone(data.total.balance) },
    ]
    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex items-center gap-2">
                <Link to={LEDGER_PATH as never} className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label={t("actions.back")}>
                    <ArrowLeft className="h-4 w-4" />
                </Link>
                <h1 className="text-xl font-semibold">{data.name}</h1>
                <div className="ml-auto flex flex-wrap justify-end gap-2">
                    {cashier && (
                        <Button variant="outline" onClick={() => setDialog("in")}>
                            {t("investor_ledger.take_short", { defaultValue: "Kirim" })}
                        </Button>
                    )}
                    {cashier && <Button onClick={() => setDialog("out")}>{t("investor_ledger.give_short", { defaultValue: "Chiqim" })}</Button>}
                </div>
            </div>
            <div className="flex flex-wrap gap-3">
                {stats.map((s) => (
                    <Card key={s.label} className="min-w-fit flex-1 basis-44 border-none bg-muted/50 shadow-none">
                        <CardContent className="p-4">
                            <p className="whitespace-nowrap text-sm text-muted-foreground">{s.label}</p>
                            <p className={cn("whitespace-nowrap text-xl font-bold tabular-nums", s.tone)}>{s.value}</p>
                            {s.sub && <p className="mt-0.5 whitespace-nowrap text-xs text-muted-foreground">{s.sub}</p>}
                        </CardContent>
                    </Card>
                ))}
            </div>
            <Card className="min-w-0">
                <CardContent className="overflow-x-auto p-0">
                    <h2 className="px-4 pb-2 pt-3 text-base font-semibold">{t("investor_ledger.by_month", { defaultValue: "Oyma-oy hisob" })}</h2>
                    <table className="w-full min-w-[820px]">
                        <thead className="border-y bg-muted/50">
                            <tr>
                                <th className={th}>{t("investor_ledger.month", { defaultValue: "Oy" })}</th>
                                {COLS.map((c) => (
                                    <th key={c.key} className={cn(th, "text-right")}>
                                        {colLabel(c.key)}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {(data.rows ?? []).map((r) => (
                                <tr key={r.month}>
                                    <td className={cn(td, "whitespace-nowrap font-medium")}>
                                        {label(r.month)}
                                        {r.month === format(new Date(), "yyyy-MM") && (
                                            <span className="ml-2 text-xs font-normal text-muted-foreground">{t("investor_ledger.running", { defaultValue: "oy tugamagan" })}</span>
                                        )}
                                    </td>
                                    {COLS.map((c) => {
                                        const v = rowValue(r, c.key)
                                        return (
                                            <td
                                                key={c.key}
                                                className={cn(td, "whitespace-nowrap text-right tabular-nums", c.key === "balance" && cn("font-semibold", balanceTone(v)), !v && "text-muted-foreground")}
                                            >
                                                {v ? amountText(v) : "—"}
                                            </td>
                                        )
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </CardContent>
            </Card>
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
                                <th className="w-10" />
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
                                            {amountText(num(x.amount))}
                                        </td>
                                        <td className={cn(td, "max-w-[360px] whitespace-pre-wrap break-words text-muted-foreground")}>
                                            {x.kind === "due" || x.kind === "leasing" ? label(x.comment) : x.comment || "—"}
                                        </td>
                                        <td className={cn(td, "whitespace-nowrap text-right tabular-nums", balanceTone(x.balance))}>{amountText(x.balance)}</td>
                                        <td className="pr-3 pt-2">
                                            {editable && x.old && (
                                                <button
                                                    type="button"
                                                    aria-label={t("actions.delete")}
                                                    className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                    onClick={() => remove(`kontragent/entries/${x.id}`)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                )
                            })}
                            {!data.transactions.length && (
                                <tr>
                                    <td colSpan={6} className="p-6 text-center text-sm text-muted-foreground">
                                        {t("office_fund.empty", { defaultValue: "Hali yozuv yo'q" })}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </CardContent>
            </Card>
            {dialog && <CashDialog investor={data} dir={dialog} onClose={() => setDialog(null)} />}
        </div>
    )
}

export default InvestorLedgerDetailPage
