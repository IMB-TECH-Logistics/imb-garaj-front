import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { Asset, INVESTOR_ASSETS } from "@/pages/home/investor-ulush/api"
import { amountText, useKontragents } from "@/pages/home/kontragent/api"
import { useNavigate } from "@tanstack/react-router"
import { format } from "date-fns"
import { Plus } from "lucide-react"
import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useContracts } from "./api"
import { cash, LeaseContract, LeaseVehicle } from "./calc"
import { ContractForm } from "./contract-form"
import { ContractsTable, vehicleKey } from "./contracts-table"
import { Stat } from "./parts"

export const busyVehicles = (contracts: LeaseContract[]) => new Set(contracts.filter((c) => !c.closed).flatMap((c) => c.vehicles.map(vehicleKey)))
export const toVehicle = (a: Asset): LeaseVehicle => ({ kind: a.kind as LeaseVehicle["kind"], plate: a.plate, model: a.model })

const InvestorLeasingPage = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const editable = useHasAction("investor_control")
    const { data: investors = [] } = useKontragents("investor")
    const { data: assets = [] } = useGet<Asset[]>(INVESTOR_ASSETS, { params: { month: format(new Date(), "yyyy-MM") } })
    const { contracts, totals } = useContracts()
    const [adding, setAdding] = useState<{ id: number; name: string } | null>(null)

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
                                <ContractsTable rows={g.rows} className="border-t" />
                            )}
                        </CardContent>
                    </Card>
                )
            })}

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
