import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { amountText, num } from "@/pages/home/kontragent/api"
import { useTranslation } from "react-i18next"
import { Asset } from "./api"

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-3 py-1.5 text-right text-sm tabular-nums whitespace-nowrap"
const left = "text-left"
const field = "h-9 rounded-md border border-transparent bg-transparent px-2 text-sm hover:border-input focus:border-input focus:outline-none focus:ring-2 focus:ring-ring"

type Props = {
    title: string
    rows: Asset[]
    owners: { id: number; name: string }[]
    editable: boolean
    onChange: (id: number, patch: Partial<Pick<Asset, "km" | "value_usd" | "kontragent">>) => void
}

export const AssetsTable = ({ title, rows, owners, editable, onChange }: Props) => {
    const { t } = useTranslation()
    const withKm = rows.some((r) => r.km !== null)
    const numberInput = (r: Asset, key: "km" | "value_usd", label: string) => (
        <input
            key={`${r.id}-${key}-${r[key]}`}
            disabled={!editable}
            aria-label={`${r.plate} ${label}`}
            inputMode="numeric"
            className={cn(field, "w-28 text-right tabular-nums")}
            defaultValue={amountText(r[key] ?? 0)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            onBlur={(e) => {
                const value = num(e.target.value.replace(/\D/g, ""))
                if (value !== num(r[key] ?? 0)) onChange(r.id, key === "km" ? { km: value } : { value_usd: String(value) })
                e.target.value = amountText(value)
            }}
        />
    )
    return (
        <Card className="min-w-0">
            <CardContent className="overflow-x-auto p-0">
                <h2 className="px-3 pb-2 pt-3 text-base font-semibold">
                    {title} ({rows.length})
                </h2>
                <table className="w-full min-w-[760px]">
                    <thead className="border-y bg-muted/50">
                        <tr>
                            <th className={cn(th, left)}>№</th>
                            <th className={cn(th, left)}>{t("investor_shares.model")}</th>
                            <th className={th}>{t("investor_shares.year")}</th>
                            <th className={cn(th, left)}>{t("investor_shares.plate")}</th>
                            {withKm && <th className={th}>{t("investor_shares.km")}</th>}
                            <th className={th}>{t("investor_shares.value")}</th>
                            <th className={cn(th, left)}>{t("investor_shares.owner")}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {rows.map((r, i) => (
                            <tr key={r.id}>
                                <td className={cn(td, left, "text-muted-foreground")}>{i + 1}</td>
                                <td className={cn(td, left)}>{r.model}</td>
                                <td className={td}>{r.year ?? "—"}</td>
                                <td className={cn(td, left, "font-medium")}>{r.plate}</td>
                                {withKm && <td className={td}>{numberInput(r, "km", t("investor_shares.km"))}</td>}
                                <td className={td}>{numberInput(r, "value_usd", t("investor_shares.value"))}</td>
                                <td className={cn(td, left)}>
                                    <select
                                        aria-label={`${r.plate} ${t("investor_shares.owner")}`}
                                        className={cn(field, "w-56 bg-background")}
                                        disabled={!editable}
                                        value={r.kontragent}
                                        onChange={(e) => onChange(r.id, { kontragent: Number(e.target.value) })}
                                    >
                                        {owners.map((o) => (
                                            <option key={o.id} value={o.id}>
                                                {o.name}
                                            </option>
                                        ))}
                                    </select>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot className="border-t bg-muted/50">
                        <tr>
                            <td className={cn(td, left, "py-2.5 font-semibold")} colSpan={withKm ? 5 : 4}>
                                {t("investor_hisob.total")}
                            </td>
                            <td className={cn(td, "py-2.5 pr-5 font-semibold")}>{amountText(rows.reduce((s, r) => s + num(r.value_usd), 0))}</td>
                            <td />
                        </tr>
                    </tfoot>
                </table>
            </CardContent>
        </Card>
    )
}
