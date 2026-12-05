import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { pct } from "@/pages/home/investors"
import { amountText, num } from "@/pages/home/kontragent/api"
import { useTranslation } from "react-i18next"
import { Owner, ShareMonth } from "./api"

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap first:text-left"
const td = "px-3 py-2.5 text-right text-sm tabular-nums whitespace-nowrap first:text-left align-top"
const first = "sticky left-0 z-10 bg-card shadow-[inset_-1px_0_0_hsl(var(--border))]"
const tint = "[background-image:linear-gradient(hsl(var(--muted)/0.5),hsl(var(--muted)/0.5))]"
const hoverTint = "group-hover:[background-image:linear-gradient(hsl(var(--muted)/0.5),hsl(var(--muted)/0.5))]"

type Props = {
    owners: Owner[]
    months: ShareMonth[]
    editable: boolean
    onToggle: (month: string, kontragent: number, given: boolean) => void
    onMonth?: (month: string) => void
}

export const SharesTable = ({ owners, months, editable, onToggle, onMonth }: Props) => {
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
                                <td className={cn(td, first, "font-medium", hoverTint)}>{label(m.month)}</td>
                                <td className={td}>{amountText(m.net)}</td>
                                <td className={cn(td, "text-muted-foreground")} title={m.rent_rate ? `1$ = ${amountText(m.rent_rate)}` : undefined}>
                                    {num(m.rent) ? amountText(m.rent ?? 0) : "—"}
                                </td>
                                <td className={cn(td, "text-muted-foreground")}>{amountText(m.office)}</td>
                                <td className={cn(td, "font-semibold")}>{amountText(m.profit)}</td>
                                {m.cells.map((c) => (
                                    <td key={c.kontragent} className={td}>
                                        {c.owner === false && !c.given ? (
                                            <span className="text-muted-foreground">—</span>
                                        ) : (
                                        <div className="flex flex-col items-end gap-1">
                                            <span className="font-semibold">{amountText(c.amount)}</span>
                                            <span className="text-xs text-muted-foreground">{pct(num(c.share) * 100)}</span>
                                            <button
                                                type="button"
                                                aria-pressed={c.given}
                                                disabled={!editable || (!m.finished && !c.given)}
                                                title={m.finished ? undefined : t("investor_shares.not_finished")}
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    onToggle(m.month, c.kontragent, !c.given)
                                                }}
                                            >
                                                <Badge
                                                    variant="outline"
                                                    className={c.given ? "border-green-600/40 text-green-600" : "border-destructive/40 text-destructive"}
                                                >
                                                    {t(c.given ? "investor_shares.given" : "investor_shares.not_given")}
                                                </Badge>
                                            </button>
                                        </div>
                                        )}
                                    </td>
                                ))}
                            </tr>
                        ))}
                        {!months.length && (
                            <tr>
                                <td colSpan={owners.length + 5} className="p-6 text-center text-sm text-muted-foreground">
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
                                    {amountText(months.reduce((s, m) => s + num(m.cells[i].amount), 0))}
                                </td>
                            ))}
                        </tr>
                    </tfoot>
                </table>
            </CardContent>
        </Card>
    )
}
