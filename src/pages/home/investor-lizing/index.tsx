import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { Asset, INVESTOR_ASSETS } from "@/pages/home/investor-ulush/api"
import { amountText, useKontragents } from "@/pages/home/kontragent/api"
import { useNavigate } from "@tanstack/react-router"
import { format } from "date-fns"
import { ChevronRight, FileText, Pencil, Plus } from "lucide-react"
import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { AgreedDialog } from "./agreed"
import { useContracts } from "./api"
import { cash, LeaseContract, LeaseVehicle } from "./calc"
import { ContractForm } from "./contract-form"
import { PaidBar, Stat, StatusBadge, useKindLabel } from "./parts"

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-3 py-2.5 text-right text-sm tabular-nums whitespace-nowrap"
const left = "text-left"

export const vehicleKey = (v: LeaseVehicle) => `${v.kind}:${v.plate}`
export const busyVehicles = (contracts: LeaseContract[]) => new Set(contracts.filter((c) => !c.closed).flatMap((c) => c.vehicles.map(vehicleKey)))
export const toVehicle = (a: Asset): LeaseVehicle => ({ kind: a.kind as LeaseVehicle["kind"], plate: a.plate, model: a.model })
export const dmy = (s: string) => s.split("-").reverse().join(".")

const InvestorLeasingPage = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const kind = useKindLabel()
    const editable = useHasAction("investor_control")
    const { data: investors = [] } = useKontragents("investor")
    const { data: assets = [] } = useGet<Asset[]>(INVESTOR_ASSETS, { params: { month: format(new Date(), "yyyy-MM") } })
    const { contracts, totals } = useContracts()
    const [adding, setAdding] = useState<{ id: number; name: string } | null>(null)
    const [agreeing, setAgreeing] = useState<LeaseContract | null>(null)

    const busy = useMemo(() => busyVehicles(contracts), [contracts])
    const both = (k: "this_month" | "overdue" | "remaining") =>
        !totals.usd ? amountText(totals[k])
        : totals.usd.active === totals.active ? cash(totals.usd[k], "USD")
        : `${cash(totals.usd[k], "USD")} + ${amountText(totals[k])}`
    const overdueCount = totals.overdue_contracts + (totals.usd?.overdue_contracts ?? 0)
    const debt = (rows: LeaseContract[]) =>
        (["USD", "UZS"] as const)
            .map((cur) => ({ cur, rows: rows.filter((c) => !c.closed && c.currency === cur) }))
            .filter((x) => x.rows.length > 0)
            .map((x) => cash(x.rows.reduce((s, c) => s + c.summary.remaining, 0), x.cur))
            .join(" + ") || "0"
    const open = (id: number) => navigate({ to: "/investor-lizing/$id", params: { id: String(id) } })
    const groups = investors
        .map((i) => ({ ...i, rows: contracts.filter((c) => c.kontragent === i.id), own: assets.filter((a) => a.kontragent === i.id) }))
        .filter((g) => g.rows.length > 0 || g.own.length > 0)

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">{t("nav.investor_leasing", { defaultValue: "Lizing" })}</h1>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat label={t("leasing.this_month", { defaultValue: "Bu oy to'lanishi kerak" })} value={both("this_month")} />
                <Stat
                    label={t("leasing.overdue", { defaultValue: "Kechikkan" })}
                    value={both("overdue")}
                    sub={overdueCount ? t("leasing.overdue_n", { defaultValue: "{{n}} ta shartnoma", n: overdueCount }) : undefined}
                    tone={overdueCount > 0 ? "text-destructive" : undefined}
                />
                <Stat label={t("leasing.remaining_all", { defaultValue: "Jami qolgan qarz" })} value={both("remaining")} />
                <Stat label={t("leasing.active", { defaultValue: "Faol shartnomalar" })} value={String(totals.active)} />
            </div>

            {groups.map((g) => {
                return (
                    <Card key={g.id} className="min-w-0">
                        <CardContent className="p-0">
                            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                                <div>
                                    <h2 className="text-base font-semibold">{g.name}</h2>
                                    <p className="text-xs text-muted-foreground">
                                        {g.rows.length ?
                                            t("leasing.group_sub", {
                                                defaultValue: "{{n}} ta shartnoma · qolgan qarz {{sum}}",
                                                n: g.rows.length,
                                                sum: debt(g.rows),
                                            })
                                        :   t("leasing.none", { defaultValue: "Lizing yo'q" })}
                                    </p>
                                </div>
                                {editable && (
                                    <Button size="sm" variant="outline" onClick={() => setAdding({ id: g.id, name: g.name })}>
                                        <Plus className="mr-1 h-4 w-4" />
                                        {t("leasing.add_short", { defaultValue: "Shartnoma qo'shish" })}
                                    </Button>
                                )}
                            </div>
                            {g.rows.length > 0 && (
                                <div className="overflow-x-auto border-t">
                                    <table className="w-full min-w-[1040px]">
                                        <thead className="bg-muted/50">
                                            <tr>
                                                <th className={cn(th, left)}>{t("leasing.number", { defaultValue: "Shartnoma" })}</th>
                                                <th className={cn(th, left)}>{t("leasing.vehicles", { defaultValue: "Mashina" })}</th>
                                                <th className={th}>{t("leasing.paper", { defaultValue: "Qog'ozda (oyiga)" })}</th>
                                                <th className={th}>{t("leasing.agreed", { defaultValue: "Kelishilgan (oyiga)" })}</th>
                                                <th className={cn(th, "w-56")}>{t("leasing.paid_of", { defaultValue: "To'langan / jami" })}</th>
                                                <th className={th}>{t("leasing.remaining", { defaultValue: "Qolgan" })}</th>
                                                <th className={th}>{t("leasing.next", { defaultValue: "Keyingi to'lov" })}</th>
                                                <th className={cn(th, left)}>{t("leasing.state", { defaultValue: "Holat" })}</th>
                                                <th className="w-8" />
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {g.rows.map((c) => {
                                                const s = c.summary
                                                return (
                                                    <tr key={c.id} className="cursor-pointer hover:bg-muted/40" onClick={() => open(c.id)}>
                                                        <td className={cn(td, left)}>
                                                            <div className="flex items-center gap-2">
                                                                {c.has_file && <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />}
                                                                <div>
                                                                    <p className="font-medium">{c.number}</p>
                                                                    <p className="text-xs text-muted-foreground">{c.company || "—"}</p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className={cn(td, left)}>
                                                            {c.vehicles.map((v) => (
                                                                <p key={vehicleKey(v)}>
                                                                    {v.plate} <span className="text-xs text-muted-foreground">{kind(v.kind)}</span>
                                                                </p>
                                                            ))}
                                                        </td>
                                                        <td className={cn(td, "text-muted-foreground")}>{cash(c.plan.length ? (s.next?.amount ?? 0) : c.monthly, c.currency)}</td>
                                                        <td className={td}>
                                                            <div className="flex items-center justify-end gap-1">
                                                                {c.agreed_monthly === null ?
                                                                    <span className="text-muted-foreground">{t("leasing.agreed_none", { defaultValue: "kiritilmagan" })}</span>
                                                                :   <div>
                                                                        <p className="font-semibold">{cash(c.agreed_monthly, c.currency)}</p>
                                                                        <p className="text-xs text-muted-foreground">
                                                                            {t("leasing.agreed_since", { defaultValue: "{{m}} dan", m: c.agreed_from?.split("-").reverse().join(".") })}
                                                                        </p>
                                                                    </div>
                                                                }
                                                                {editable && !c.closed && (
                                                                    <button
                                                                        type="button"
                                                                        aria-label={t("leasing.agreed_title", { defaultValue: "Investor haqiqatda to'laydi" })}
                                                                        className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation()
                                                                            setAgreeing(c)
                                                                        }}
                                                                    >
                                                                        <Pencil className="h-4 w-4" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className={td}>
                                                            <div className="flex flex-col items-end gap-1">
                                                                <span>
                                                                    {cash(s.paid, c.currency)} <span className="text-muted-foreground">/ {cash(s.total, c.currency)}</span>
                                                                </span>
                                                                <PaidBar value={s.progress} className="h-1.5 w-40" />
                                                            </div>
                                                        </td>
                                                        <td className={td}>
                                                            <p className="font-semibold">{cash(s.remaining, c.currency)}</p>
                                                            <p className="text-xs text-muted-foreground">{t("leasing.months_left", { defaultValue: "{{n}} oy qoldi", n: s.months_left })}</p>
                                                        </td>
                                                        <td className={td}>
                                                            {s.next ?
                                                                <>
                                                                    <p>{dmy(s.next.due_date)}</p>
                                                                    <p className="text-xs text-muted-foreground">{cash(s.next.amount, c.currency)}</p>
                                                                </>
                                                            :   "—"}
                                                        </td>
                                                        <td className={cn(td, left)}>
                                                            {c.closed ?
                                                                <Badge variant="secondary" className="font-normal">{t("leasing.closed", { defaultValue: "Yopilgan" })}</Badge>
                                                            : s.overdue > 0 ?
                                                                <div className="flex flex-col items-start gap-0.5">
                                                                    <StatusBadge status="overdue" />
                                                                    <span className="text-xs text-destructive">{cash(s.overdue, c.currency)}</span>
                                                                </div>
                                                            : s.remaining === 0 ?
                                                                <StatusBadge status="paid" />
                                                            :   <Badge variant="outline" className="font-normal">{t("leasing.on_time", { defaultValue: "O'z vaqtida" })}</Badge>}
                                                        </td>
                                                        <td className={td}>
                                                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                                        </td>
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )
            })}

            {agreeing && <AgreedDialog key={agreeing.id} contract={agreeing} onClose={() => setAgreeing(null)} />}
            {adding && (
                <ContractForm
                    open
                    onOpenChange={(o) => !o && setAdding(null)}
                    investor={adding}
                    vehicles={assets.filter((a) => a.kontragent === adding.id).map(toVehicle)}
                    busy={busy}
                    onSaved={open}
                />
            )}
        </div>
    )
}

export default InvestorLeasingPage
