import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { amountText } from "@/pages/home/kontragent/api"
import { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { InvestorMonth, totals } from "./rows"

export type InvestmentInfo = { vehicles: string[]; vehicleValue: string; cash: string }

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap first:text-left"
const td = "px-3 py-2.5 text-right text-sm tabular-nums whitespace-nowrap first:text-left"

const Cell = ({ value, strong }: { value: number; strong?: boolean }) => (
    <td className={cn(td, strong && "font-semibold", value < 0 && "text-destructive")}>
        {Math.round(value) === 0 ? "—" : `${value < 0 ? "−" : ""}${amountText(Math.abs(value))}`}
    </td>
)

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="flex flex-wrap items-baseline justify-between gap-2 py-2">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-sm font-medium tabular-nums">{children}</span>
    </div>
)

const MONTH_KEYS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"] as const

export const useMonthLabel = () => {
    const { t } = useTranslation()
    return (m: string) => `${t(`fin.months_full.${MONTH_KEYS[Number(m.slice(5)) - 1]}`)} ${m.slice(0, 4)}`
}

type Props = { name: string; info: InvestmentInfo; rows: InvestorMonth[] }

export const InvestorView = ({ name, info, rows }: Props) => {
    const { t } = useTranslation()
    const sum = totals(rows)
    const label = useMonthLabel()
    return (
        <div className="flex flex-col gap-4">
            <Card>
                <CardContent className="p-4">
                    <h2 className="text-base font-semibold">{t("investor_hisob.investment")}</h2>
                    <div className="divide-y">
                        <Line label={t("investor_hisob.vehicles", { count: info.vehicles.length })}>{info.vehicleValue}</Line>
                        <Line label={t("investor_hisob.cash")}>{info.cash}</Line>
                    </div>
                </CardContent>
            </Card>

            <Card className="min-w-0">
                <CardContent className="p-0 overflow-x-auto">
                    <table className="w-full min-w-[920px]">
                        <thead className="border-b bg-muted/50">
                            <tr>
                                <th className={th}>{t("investor_hisob.month")}</th>
                                <th className={th}>{t("investor_hisob.rent")}</th>
                                <th className={th}>{t("investor_hisob.dividend")}</th>
                                <th className={th}>{t("investor_hisob.income")}</th>
                                <th className={th}>{t("investor_hisob.expense")}</th>
                                <th className={th}>{t("investor_hisob.profit")}</th>
                                <th className={th}>{t("investor_hisob.paid", { name })}</th>
                                <th className={th}>{t("investor_hisob.left")}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {rows.map((r) => (
                                <tr key={r.month} className="h-12">
                                    <td className={td}>
                                        <span className="font-medium">{label(r.month)}</span>
                                    </td>
                                    <Cell value={r.rent} />
                                    <Cell value={r.dividend} />
                                    <Cell value={r.income} />
                                    <Cell value={r.expense} />
                                    <Cell value={r.profit} strong />
                                    <Cell value={r.paid} />
                                    <Cell value={r.left} strong />
                                </tr>
                            ))}
                            {!rows.length && (
                                <tr>
                                    <td colSpan={8} className="p-6 text-center text-sm text-muted-foreground">{t("investor_hisob.empty")}</td>
                                </tr>
                            )}
                        </tbody>
                        {!!rows.length && (
                            <tfoot className="border-t bg-muted/50">
                                <tr>
                                    <td className={cn(td, "font-semibold")}>{t("investor_hisob.total")}</td>
                                    <Cell value={sum.rent} strong />
                                    <Cell value={sum.dividend} strong />
                                    <Cell value={sum.income} strong />
                                    <Cell value={sum.expense} strong />
                                    <Cell value={sum.profit} strong />
                                    <Cell value={sum.paid} strong />
                                    <Cell value={sum.left} strong />
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </CardContent>
            </Card>
        </div>
    )
}
