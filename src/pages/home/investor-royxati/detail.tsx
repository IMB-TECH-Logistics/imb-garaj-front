import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { looseSearch } from "@/lib/router-search"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { useContracts } from "@/pages/home/investor-lizing/api"
import { cash } from "@/pages/home/investor-lizing/calc"
import { ContractsTable } from "@/pages/home/investor-lizing/contracts-table"
import { amountText, Kontragent, kontragentUrl, num } from "@/pages/home/kontragent/api"
import { EditDeleteActions } from "@/pages/home/kontragent/edit-actions"
import { OwnedVehiclesCard, useOwnedVehicles } from "@/pages/home/kontragent/owned-vehicles-card"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { format } from "date-fns"
import { ArrowLeft } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { INVESTOR_LEDGER, INVESTORS_PATH, InvestorTab, LedgerDetail } from "./api"
import { balanceTone, rowValue, useColLabel, visibleCols } from "./cols"
import { CashDialog } from "./dialogs"
import { History } from "./history"
import { PreJoinCard } from "./pre-join"

const th = "px-4 py-2.5 text-left text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-4 py-3 text-sm align-top"

const InvestorDetailPage = ({ id }: { id: number }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const colLabel = useColLabel()
    const cashier = useHasAction("kassa_cashier_control")
    const editable = useHasAction("investor_control")
    const [dialog, setDialog] = useState<"in" | "out" | null>(null)
    const navigate = useNavigate()
    const { tab: picked = "history" } = useSearch({ strict: false }) as { tab?: InvestorTab }
    const setTab = (v: string) => navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, tab: v === "history" ? undefined : v })), replace: true })
    const { data: person } = useGet<Kontragent>(kontragentUrl(id))
    const { data: owned = [] } = useOwnedVehicles(id)
    const { data } = useGet<LedgerDetail>(`${INVESTOR_LEDGER}/${id}`)
    const { contracts } = useContracts()
    if (!data) return null
    const cols = visibleCols(data.rows ?? [])
    const own = contracts.filter((c) => c.kontragent === data.id)
    const leases = own.filter((c) => !c.closed)
    const tab = picked === "leasing" && !own.length ? "history" : picked
    const leaseSum = (k: "total" | "remaining") =>
        (["USD", "UZS"] as const)
            .filter((cur) => leases.some((c) => c.currency === cur))
            .map((cur) => cash(leases.filter((c) => c.currency === cur).reduce((x, c) => x + c.summary[k], 0), cur))
            .join(" + ")
    const stats: { label: string; value: string; tone?: string; sub?: string }[] = [
        { label: t("investor_ledger.due_total", { defaultValue: "Jami hisoblangan ulush" }), value: amountText(data.total.due) },
        ...(num(data.total.late ?? 0) !== 0 ? [{ label: t("investor_ledger.late_total", { defaultValue: "Jami kech qo'shilgan" }), value: amountText(data.total.late ?? "0"), tone: "text-amber-600" }] : []),
        ...(num(data.total.pre ?? 0) !== 0 ? [{ label: t("investor_ledger.pre_title", { defaultValue: "Ulushga qo'shilguncha" }), value: amountText(data.total.pre ?? "0"), tone: num(data.total.pre ?? 0) > 0 ? "text-green-600" : "text-destructive" }] : []),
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
                <Link to={INVESTORS_PATH as never} className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label={t("actions.back")}>
                    <ArrowLeft className="h-4 w-4" />
                </Link>
                <div className="min-w-0">
                    <h1 className="text-xl font-semibold">{data.name}</h1>
                    {(person?.phone || person?.comment) && (
                        <p className="text-sm text-muted-foreground">{[person.phone, person.comment].filter(Boolean).join(" · ")}</p>
                    )}
                </div>
                <div className="ml-auto flex flex-wrap justify-end gap-2">
                    {editable && person && <EditDeleteActions row={person} listUrl={INVESTORS_PATH} fixedType="investor" />}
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
                                {cols.map((c) => (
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
                                    {cols.map((c) => {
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
            <PreJoinCard investor={data} />
            <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-3">
                <TabsList className="w-fit">
                    <TabsTrigger value="history">
                        {t("investor_ledger.tab_history", { defaultValue: "Tranzaksiyalar" })} ({data.transactions.length})
                    </TabsTrigger>
                    <TabsTrigger value="cars">
                        {t("investor_ledger.tab_cars", { defaultValue: "Mashinalari" })} ({owned.length})
                    </TabsTrigger>
                    {own.length > 0 && (
                        <TabsTrigger value="leasing">
                            {t("investor_ledger.leasing", { defaultValue: "Lizing" })} ({own.length})
                        </TabsTrigger>
                    )}
                </TabsList>
                <TabsContent value="history" className="mt-0">
                    <History investor={data} />
                </TabsContent>
                <TabsContent value="cars" className="mt-0">
                    {owned.length > 0 ?
                        <OwnedVehiclesCard rows={owned} hideTitle />
                    :   <Card>
                            <CardContent className="p-6 text-center text-sm text-muted-foreground">
                                {t("investor_ledger.no_cars", { defaultValue: "Bu investorga mashina biriktirilmagan" })}
                            </CardContent>
                        </Card>
                    }
                </TabsContent>
                {own.length > 0 && (
                    <TabsContent value="leasing" className="mt-0">
                        <Card className="min-w-0">
                            <CardContent className="p-0">
                                <ContractsTable rows={own} />
                            </CardContent>
                        </Card>
                    </TabsContent>
                )}
            </Tabs>
            {dialog && <CashDialog investor={data} dir={dialog} onClose={() => setDialog(null)} />}
        </div>
    )
}

export default InvestorDetailPage
