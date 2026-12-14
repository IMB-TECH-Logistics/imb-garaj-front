import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { useRate } from "@/pages/home/investor-lizing/api"
import { pct } from "@/pages/home/investors"
import { amountText, num } from "@/pages/home/kontragent/api"
import { endOfMonth, format, min } from "date-fns"
import { Lock } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Owner, ShareMonth } from "./api"

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap first:text-left"
const td = "px-3 py-2.5 text-right text-sm tabular-nums whitespace-nowrap first:text-left align-top"
const first = "sticky left-0 z-10 bg-card shadow-[inset_-1px_0_0_hsl(var(--border))]"
const tint = "[background-image:linear-gradient(hsl(var(--muted)/0.5),hsl(var(--muted)/0.5))]"
const hoverTint = "group-hover:[background-image:linear-gradient(hsl(var(--muted)/0.5),hsl(var(--muted)/0.5))]"

const useProfitUsd = (month: ShareMonth) => {
    const day = format(min([endOfMonth(new Date(`${month.month}-01T00:00:00`)), new Date()]), "yyyy-MM-dd")
    const { rate } = useRate(day)
    return { rate, profit: rate ? num(month.profit) / rate : 0 }
}

const ProfitUsd = ({ month }: { month: ShareMonth }) => {
    const { rate, profit } = useProfitUsd(month)
    if (!rate) return <span className="text-muted-foreground">—</span>
    return (
        <>
            <p className="font-semibold">${amountText(profit)}</p>
            <p className="mt-1 text-xs text-muted-foreground">1$ = {amountText(rate)}</p>
        </>
    )
}

const Roi = ({ month }: { month: ShareMonth }) => {
    const { t } = useTranslation()
    const invested = num(month.invested ?? 0)
    const { rate, profit } = useProfitUsd(month)
    if (!rate || invested <= 0) return null
    return (
        <p
            className="mt-1 text-xs font-normal text-muted-foreground"
            title={t("investor_shares.roi_hint", {
                defaultValue: "{{profit}} $ / {{invested}} $ (1$ = {{rate}})",
                profit: amountText(profit),
                invested: amountText(invested),
                rate: amountText(rate),
            })}
        >
            ROI {((profit / invested) * 100).toFixed(2).replace(".", ",")}%
        </p>
    )
}

type Props = {
    owners: Owner[]
    months: ShareMonth[]
    onMonth?: (month: string) => void
}

export const SharesTable = ({ owners, months, onMonth }: Props) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    return (
        <Card className="min-w-0">
            <CardContent className="overflow-x-auto p-0">
                <table className="w-full min-w-[1200px]">
                    <thead className="border-b bg-muted/50">
                        <tr>
                            <th className={cn(th, first, tint)}>{t("investor_shares.month")}</th>
                            <th className={th}>{t("investor_shares.net", { defaultValue: "Sof foyda" })}</th>
                            <th className={th}>{t("investor_shares.rent", { defaultValue: "Ijara" })}</th>
                            <th className={th}>{t("investor_shares.office", { defaultValue: "Ofis xarajatlari (10%)" })}</th>
                            <th className={th}>{t("investor_shares.distributable", { defaultValue: "Taqsimlanadigan" })}</th>
                            {owners.map((o) => (
                                <th key={o.id} className={th}>
                                    {o.name}
                                </th>
                            ))}
                            <th className={cn(th, tint)}>{t("investor_hisob.total")}</th>
                            <th className={th}>{t("investor_shares.distributable_usd", { defaultValue: "Taqsimlanadigan, $" })}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {months.map((m) => (
                            <tr
                                key={m.month}
                                className={cn(onMonth && "group cursor-pointer hover:bg-muted/50")}
                                title={t("investor_shares.open_month", { defaultValue: "Shu oydagi mashina egalarini ko'rish" })}
                                onClick={() => onMonth?.(m.month)}
                            >
                                <td className={cn(td, first, "font-medium", hoverTint)}>
                                    <span className="inline-flex items-center gap-1.5">
                                        {label(m.month)}
                                        {m.closed && <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-label={t("investor_shares.closed", { defaultValue: "Oy yopilgan" })} />}
                                    </span>
                                </td>
                                <td className={td}>{amountText(m.net)}</td>
                                <td className={cn(td, "text-muted-foreground")} title={m.rent_rate ? `1$ = ${amountText(m.rent_rate)}` : undefined}>
                                    {num(m.rent) ? amountText(m.rent ?? 0) : "—"}
                                </td>
                                <td className={cn(td, "text-muted-foreground")}>{amountText(m.office)}</td>
                                <td className={cn(td, "font-semibold")}>
                                    {amountText(m.profit)}
                                    <Roi month={m} />
                                </td>
                                {m.cells.map((c) => (
                                    <td key={c.kontragent} className={td}>
                                        {c.owner === false && !c.given ? (
                                            <span className="text-muted-foreground">—</span>
                                        ) : (
                                        <div className="flex flex-col items-end gap-1">
                                            <span className="font-semibold">{amountText(c.amount)}</span>
                                            {num(c.late ?? 0) !== 0 && (
                                                <span className="text-xs text-amber-600">
                                                    {t("investor_ledger.late", { defaultValue: "Kech qo'shilgan" })}: {amountText(c.late ?? 0)}
                                                </span>
                                            )}
                                            <span className="text-xs text-muted-foreground">{pct(num(c.share) * 100)}</span>
                                        </div>
                                        )}
                                    </td>
                                ))}
                                <td className={cn(td, tint, "font-semibold")}>${amountText(m.invested ?? 0)}</td>
                                <td className={td}>
                                    <ProfitUsd month={m} />
                                </td>
                            </tr>
                        ))}
                        {!months.length && (
                            <tr>
                                <td colSpan={owners.length + 7} className="p-6 text-center text-sm text-muted-foreground">
                                    {t("investor_shares.empty")}
                                </td>
                            </tr>
                        )}
                    </tbody>
                    <tfoot className="border-t bg-muted/50">
                        <tr>
                            <td className={cn(td, first, tint, "font-semibold")}>{t("investor_hisob.total")}</td>
                            <td className={cn(td, "font-semibold")}>{amountText(months.reduce((s, m) => s + num(m.net), 0))}</td>
                            <td className={cn(td, "font-semibold")}>{amountText(months.reduce((s, m) => s + num(m.rent), 0))}</td>
                            <td className={cn(td, "font-semibold")}>{amountText(months.reduce((s, m) => s + num(m.office), 0))}</td>
                            <td className={cn(td, "font-semibold")}>{amountText(months.reduce((s, m) => s + num(m.profit), 0))}</td>
                            {owners.map((o, i) => (
                                <td key={o.id} className={cn(td, "font-semibold")}>
                                    {amountText(months.reduce((s, m) => s + num(m.cells[i]?.amount), 0))}
                                </td>
                            ))}
                            <td className={td} />
                            <td className={td} />
                        </tr>
                    </tfoot>
                </table>
            </CardContent>
        </Card>
    )
}
