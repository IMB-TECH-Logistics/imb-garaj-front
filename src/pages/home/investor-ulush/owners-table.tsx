import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { pct } from "@/pages/home/investors"
import { amountText, num } from "@/pages/home/kontragent/api"
import { useTranslation } from "react-i18next"
import { Owner } from "./api"

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap first:text-left"
const td = "px-3 py-2.5 text-right text-sm tabular-nums whitespace-nowrap first:text-left"

export const OwnersTable = ({ owners }: { owners: Owner[] }) => {
    const { t } = useTranslation()
    const all = (k: "trucks" | "trailers" | "value") => amountText(owners.reduce((s, o) => s + num(o[k]), 0))
    return (
        <Card className="min-w-0">
            <CardContent className="overflow-x-auto p-0">
                <h2 className="px-3 pb-2 pt-3 text-base font-semibold">{t("investor_shares.owners")}</h2>
                <table className="w-full min-w-[640px]">
                    <thead className="border-y bg-muted/50">
                        <tr>
                            {["owner", "trucks", "trailers", "sum", "share"].map((k) => (
                                <th key={k} className={th}>
                                    {t(`investor_shares.${k}`)}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {owners.map((o) => (
                            <tr key={o.id}>
                                <td className={cn(td, "font-medium")}>{o.name}</td>
                                <td className={td}>{amountText(o.trucks)}</td>
                                <td className={td}>{amountText(o.trailers)}</td>
                                <td className={cn(td, "font-semibold")}>{amountText(o.value)}</td>
                                <td className={cn(td, "font-semibold")}>{pct(num(o.share) * 100)}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot className="border-t bg-muted/50">
                        <tr>
                            <td className={cn(td, "font-semibold")}>{t("investor_hisob.total")}</td>
                            <td className={cn(td, "font-semibold")}>{all("trucks")}</td>
                            <td className={cn(td, "font-semibold")}>{all("trailers")}</td>
                            <td className={cn(td, "font-semibold")}>{all("value")}</td>
                            <td className={cn(td, "font-semibold")}>100%</td>
                        </tr>
                    </tfoot>
                </table>
            </CardContent>
        </Card>
    )
}
