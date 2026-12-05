import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { pct } from "@/pages/home/investors"
import { amountText, num, useKontragents } from "@/pages/home/kontragent/api"
import { Link, useParams } from "@tanstack/react-router"
import { ArrowLeft, Pencil } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Asset, AssetMonths, INVESTOR_ASSET_MONTHS, INVESTOR_ASSETS, INVESTOR_SHARES, Shares } from "./api"
import { AssetTabs } from "./asset-tabs"
import { MonthClose } from "./month-close"
import { SETTINGS_PATH } from "./paths"

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap first:text-left"
const td = "px-3 py-2.5 text-right text-sm tabular-nums whitespace-nowrap first:text-left"

const InvestorMonthPage = () => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const { month } = useParams({ strict: false }) as { month: string }
    const { data: shares } = useGet<Shares>(INVESTOR_SHARES)
    const { data: info } = useGet<AssetMonths>(INVESTOR_ASSET_MONTHS, { params: { month } })
    const { data: assets = [] } = useGet<Asset[]>(INVESTOR_ASSETS, { params: { month } })
    const { data: investors = [] } = useKontragents("investor")
    const row = shares?.months.find((m) => m.month === month)
    const cells = new Map((row?.cells ?? []).map((c) => [c.kontragent, c]))
    const owners = info?.owners ?? []
    const version = info?.version ?? null

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Link to={"/investor-ulush" as any} className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label={t("actions.back")}>
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    <h1 className="text-xl font-semibold">{label(month)}</h1>
                    {version && (
                        <Badge variant="outline" className="font-normal">
                            {version === month
                                ? t("investor_shares.own_list", { defaultValue: "Shu oyning o'z ro'yxati" })
                                : t("investor_shares.uses_list", { defaultValue: "{{month}} ro'yxati amal qiladi", month: label(version) })}
                        </Badge>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {row && <MonthClose row={row} />}
                    <Link to={SETTINGS_PATH as any} search={{ month } as any} className={buttonVariants({ variant: "outline", size: "sm" })}>
                        <Pencil className="mr-1 h-4 w-4" />
                        {t("investor_shares.edit_list", { defaultValue: "Ro'yxatni tahrirlash" })}
                    </Link>
                </div>
            </div>
            {row && (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <Card className="border-none bg-muted/50 shadow-none">
                        <CardContent className="p-4">
                            <p className="text-sm text-muted-foreground">{t("investor_shares.net", { defaultValue: "Sof foyda" })}</p>
                            <p className="text-xl font-bold tabular-nums">{amountText(row.net)}</p>
                        </CardContent>
                    </Card>
                    <Card className="border-none bg-muted/50 shadow-none">
                        <CardContent className="p-4">
                            <p className="text-sm text-muted-foreground">{t("investor_shares.rent", { defaultValue: "Ijara" })}</p>
                            <p className="text-xl font-bold tabular-nums">{amountText(row.rent ?? 0)}</p>
                        </CardContent>
                    </Card>
                    <Card className="border-none bg-muted/50 shadow-none">
                        <CardContent className="p-4">
                            <p className="text-sm text-muted-foreground">{t("investor_shares.office", { defaultValue: "Ofis xarajatlari (10%)" })}</p>
                            <p className="text-xl font-bold tabular-nums">{amountText(row.office)}</p>
                        </CardContent>
                    </Card>
                    <Card className="border-none bg-muted/50 shadow-none">
                        <CardContent className="p-4">
                            <p className="text-sm text-muted-foreground">{t("investor_shares.distributable", { defaultValue: "Taqsimlanadigan" })}</p>
                            <p className="text-xl font-bold tabular-nums">{amountText(row.profit)}</p>
                        </CardContent>
                    </Card>
                </div>
            )}
            <Card className="min-w-0">
                <CardContent className="overflow-x-auto p-0">
                    <h2 className="px-3 pb-2 pt-3 text-base font-semibold">{t("investor_shares.owners")}</h2>
                    <table className="w-full min-w-[720px]">
                        <thead className="border-y bg-muted/50">
                            <tr>
                                <th className={th}>{t("investor_shares.owner")}</th>
                                <th className={th}>{t("investor_shares.count", { defaultValue: "Mashina soni" })}</th>
                                <th className={th}>{t("investor_shares.sum")}</th>
                                <th className={th}>{t("investor_shares.share")}</th>
                                <th className={th}>{t("investor_shares.amount", { defaultValue: "Ulush summasi" })}</th>
                                <th className={th}>{t("investor_shares.leasing", { defaultValue: "Lizing (oylik)" })}</th>
                                <th className={th}>{t("investor_shares.net_amount", { defaultValue: "Qo'liga tegadi" })}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {owners.map((o) => {
                                const c = cells.get(o.id)
                                return (
                                    <tr key={o.id}>
                                        <td className={cn(td, "font-medium")}>{o.name}</td>
                                        <td className={td}>{o.count ?? "—"}</td>
                                        <td className={td}>{amountText(o.value)}</td>
                                        <td className={cn(td, "font-semibold")}>{pct(num(c?.share ?? o.share) * 100)}</td>
                                        <td className={td}>{c ? amountText(c.gross ?? c.amount) : "—"}</td>
                                        <td className={cn(td, "text-destructive")}>{num(c?.leasing) ? `−${amountText(c?.leasing ?? 0)}` : "—"}</td>
                                        <td className={cn(td, "font-semibold")}>{c ? amountText(c.amount) : "—"}</td>
                                    </tr>
                                )
                            })}
                        </tbody>
                        <tfoot className="border-t bg-muted/50">
                            <tr>
                                <td className={cn(td, "font-semibold")}>{t("investor_hisob.total")}</td>
                                <td className={cn(td, "font-semibold")}>{owners.reduce((s, o) => s + (o.count ?? 0), 0)}</td>
                                <td className={cn(td, "font-semibold")}>{amountText(owners.reduce((s, o) => s + num(o.value), 0))}</td>
                                <td className={cn(td, "font-semibold")}>100%</td>
                                <td className={cn(td, "font-semibold")}>{amountText(owners.reduce((s, o) => s + num(cells.get(o.id)?.gross ?? cells.get(o.id)?.amount ?? 0), 0))}</td>
                                <td className={cn(td, "font-semibold")}>{amountText(owners.reduce((s, o) => s + num(cells.get(o.id)?.leasing ?? 0), 0))}</td>
                                <td className={cn(td, "font-semibold")}>{amountText(owners.reduce((s, o) => s + num(cells.get(o.id)?.amount ?? 0), 0))}</td>
                            </tr>
                        </tfoot>
                    </table>
                </CardContent>
            </Card>
            <AssetTabs assets={assets} owners={investors} editable={false} />
        </div>
    )
}

export default InvestorMonthPage
