import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { amountText } from "@/pages/home/kontragent/api"
import { useTranslation } from "react-i18next"
import { marja } from "./matrix-lines"

type Props = { monthCount: number; totIncome: number; totProfit: number; totNet: number }

export function MatrixCards({ monthCount, totIncome, totProfit, totNet }: Props) {
    const { t } = useTranslation()
    return (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            {[
                { l: `Tushum (${monthCount} oy)`, v: totIncome },
                { l: t("fin_report.lines.profit"), v: totProfit, m: marja(totProfit, totIncome) },
                { l: "Jami xarajat", v: -(totIncome - totNet) },
                { l: t("fin_report.lines.net"), v: totNet, m: marja(totNet, totIncome) },
            ].map((c) => (
                <Card key={c.l}>
                    <CardContent className="p-4 flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground">{c.l}</span>
                        <span className={cn("text-xl font-semibold tabular-nums", c.v < 0 && "text-destructive")}>
                            {c.v < 0 ? "-" : ""}
                            {amountText(Math.abs(c.v))} <span className="text-xs font-normal text-muted-foreground">so'm</span>
                        </span>
                        <span className="text-xs text-muted-foreground">{c.m ? `marja ${c.m}` : `o'rtacha oyiga ${amountText(Math.abs(c.v) / Math.max(monthCount, 1))}`}</span>
                    </CardContent>
                </Card>
            ))}
        </div>
    )
}
