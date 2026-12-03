// Variant C — oylar ustunlarda (umumiy ko'rinish) + qatorlar oylik hisobot tuzilishida (batafsil ochiladi).
import { Card, CardContent } from "@/components/ui/card"
import { num } from "@/pages/home/kontragent/api"
import { MonthlyReport } from "@/pages/home/moliyaviy-hisobot/api"
import { ReactNode } from "react"
import { sumMoneyBy } from "@/lib/money-math"
import { useMatrixData } from "./use-matrix-data"
import { buildLines, renderLine } from "./matrix-lines"
import { MatrixToolbar } from "./matrix-toolbar"
import { MatrixCards } from "./matrix-cards"
import { MatrixHead } from "./matrix-head"

export function PnlMatrix({ onOpen, actions }: { onOpen: (id: number) => void; actions?: ReactNode | undefined }) {
    const { t, list, isLoading, period, setPeriod, showDelta, setShowDelta, group, setGroup, open, setOpen, months, monthCount, scrollRef, investors } = useMatrixData()

    const lines = buildLines(t, investors)

    if (isLoading) return <p className="text-sm text-muted-foreground">{t("fin_report.loading")}</p>
    if (!list.length) return <p className="text-sm text-muted-foreground">Hali oylik hisobot yo'q.</p>

    const sum = (f: (r: MonthlyReport) => number) => sumMoneyBy(months, f)
    const totIncome = sum((r) => num(r.income))
    const totProfit = sum((r) => num(r.profit))
    const totNet = sum((r) => num(r.net))

    const ctx = { months, open, setOpen, showDelta, sum, totIncome }

    return (
        <div className="flex flex-col gap-4">
            <MatrixToolbar {...{ period, setPeriod, group, setGroup, showDelta, setShowDelta, actions }} />

            <MatrixCards {...{ monthCount, totIncome, totProfit, totNet }} />

            <Card>
                <CardContent className="p-0">
                    <div ref={scrollRef} className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <MatrixHead months={months} onOpen={onOpen} />
                        <tbody>{lines.map((l) => renderLine(ctx, l, 0))}</tbody>
                    </table>
                    </div>
                </CardContent>
            </Card>
            <p className="text-xs text-muted-foreground">
                Oy nomini bossangiz — o'sha oyning batafsil sahifasi (tahrirlash, tasdiqlash, foyda taqsimoti) ochiladi. Qatorni bossangiz — ichidagi bo'limlar ochiladi. To'liq bo'lmagan chorak/yil uchun o'zgarish % ko'rsatilmaydi.
            </p>
        </div>
    )
}
