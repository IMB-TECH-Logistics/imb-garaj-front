import { Card, CardContent } from "@/components/ui/card"
import { num } from "@/pages/home/kontragent/api"
import { useTranslation } from "react-i18next"
import { MonthlyReport } from "./api"
import { Money } from "./index"

/** G-98: tasdiqlangan oylar reysiga keyin kiritilgan xarajat — shu oy reys xarajati jamiga kirgan qatorlar (oy, mashina, summa). */
export const LateExpensesCard = ({ report }: { report: MonthlyReport }) => {
    const { t } = useTranslation()
    const rows = report.late_expenses ?? []
    if (!rows.length) return null
    return (
        <Card className="min-w-0">
            <CardContent className="p-0">
                <div className="flex flex-col gap-0.5 px-4 py-3 border-b">
                    <h2 className="text-sm font-semibold">{t("fin_report.late.title")}</h2>
                    <span className="text-xs text-muted-foreground">{t("fin_report.late.hint")}</span>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-4 px-4 py-1.5 text-xs text-muted-foreground border-b bg-muted/10">
                    <span>{t("fin_report.late.month")}</span>
                    <span>{t("fin_report.late.vehicle")}</span>
                    <span className="text-right">{t("fin_report.late.amount")}</span>
                </div>
                {rows.map((row) => (
                    <div
                        key={`${row.month}-${row.vehicle_id}`}
                        className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-4 px-4 py-1.5 text-sm border-b"
                    >
                        <span>{row.month_label || row.month}</span>
                        <span className="truncate">{row.vehicle ?? "—"}</span>
                        <Money value={-num(row.amount)} />
                    </div>
                ))}
                <div className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm font-semibold">
                    <span>{t("fin_report.late.total")}</span>
                    <Money value={-num(report.late_expense ?? "0")} strong />
                </div>
            </CardContent>
        </Card>
    )
}
