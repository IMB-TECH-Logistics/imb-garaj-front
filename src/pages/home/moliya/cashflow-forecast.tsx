import { useMemo } from "react"
import {
    Area,
    AreaChart,
    XAxis,
    YAxis,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    ReferenceLine,
} from "recharts"
import { useTranslation } from "react-i18next"
import { useGet } from "@/hooks/useGet"
import { FINANCE_FORECAST } from "@/constants/api-endpoints"
import { todayIso } from "@/lib/today-iso"
import { formatCompact, formatIntUz, MK_TIERS } from "@/lib/number-format"

type ForecastPoint = {
    month: string
    income: string | number
    expense: string | number
    balance: string | number
    net: string | number
}

const fmt = (v: number) => formatCompact(v, { abs: true, fallback: "string", tiers: MK_TIERS })

const fmtFull = (v: number, unit: string) => formatIntUz(v) + " " + unit

// Server faqat oy nomini beradi (bugundan keyingi 1..N oy) — yilni Toshkent sanasidan hisoblaymiz
const forecastYear = (index: number) => {
    const [year, month] = todayIso().split("-").map(Number)
    return year! + Math.floor((month! - 1 + index + 1) / 12)
}

type TooltipArgs = {
    active?: boolean | undefined
    label?: string | undefined
    payload?: { dataKey: string; name: string; value: number; color?: string | undefined; stroke?: string | undefined; payload?: { year?: number | undefined } | undefined }[] | undefined
}

function ForecastTooltip({ active, payload, label }: TooltipArgs) {
    const { t } = useTranslation()
    if (!active || !payload?.length) return null
    return (
        <div className="bg-popover/95 backdrop-blur-sm border rounded-lg px-3 py-2 shadow-xl text-xs space-y-1">
            <p className="font-semibold text-foreground">{label} {payload[0]?.payload?.year}</p>
            {payload.map((entry) => (
                <div key={entry.dataKey} className="flex items-center gap-2">
                    <span className="size-2 rounded-full shrink-0" style={{ background: entry.stroke || entry.color }} />
                    <span className="text-muted-foreground">{entry.name}:</span>
                    <span className="font-medium text-foreground">{fmtFull(entry.value, t("page.som"))}</span>
                </div>
            ))}
        </div>
    )
}

export default function CashflowForecast() {
    const { t } = useTranslation()
    const { data: raw, isError, isLoading } = useGet<ForecastPoint[]>(FINANCE_FORECAST)

    const data = useMemo(
        () =>
            (raw ?? []).map((d, i) => ({
                month: d.month,
                year: forecastYear(i),
                income: Number(d.income),
                expense: Number(d.expense),
                balance: Number(d.balance),
                net: Number(d.net),
            })),
        [raw],
    )

    // Ma'lumot yo'q/xato/yuklanayotganda "Cash gap" ogohlantirishi chiqmaydi (soxta signal)
    const minBalance = data.length ? Math.min(...data.map((d) => d.balance)) : null
    const hasCashGap = !isError && minBalance !== null && minBalance < 5_000_000

    return (
        <div className="bg-card border rounded-xl overflow-hidden h-full flex flex-col">
            <div className="pl-4 pr-12 pt-3 pb-2 shrink-0 flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-semibold">{t("fin.forecast.title")}</h3>
                    <p className="text-[10px] text-muted-foreground">{t("fin.forecast.next_6_months")}</p>
                </div>
                {hasCashGap && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500">
                        {t("fin.forecast.cash_gap_risk")}
                    </span>
                )}
            </div>
            <div className="flex-1 min-h-0 px-2 pb-2">
                {isError || (!isLoading && !data.length) ? (
                    <p className="h-full flex items-center justify-center text-xs text-muted-foreground" role="status">
                        {isError ? t("messages.not_loaded") : t("messages.not_found")}
                    </p>
                ) : (
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data}>
                        <defs>
                            <linearGradient id="forecastIncome" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#26a69a" stopOpacity={0.2} />
                                <stop offset="100%" stopColor="#26a69a" stopOpacity={0.02} />
                            </linearGradient>
                            <linearGradient id="forecastExpense" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#ef5350" stopOpacity={0.2} />
                                <stop offset="100%" stopColor="#ef5350" stopOpacity={0.02} />
                            </linearGradient>
                            <linearGradient id="forecastBalance" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.25} />
                                <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.02} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis
                            dataKey="month"
                            tickLine={false}
                            axisLine={false}
                            fontSize={10}
                            tick={{ fill: "hsl(var(--muted-foreground))" }}
                        />
                        <YAxis
                            tickLine={false}
                            axisLine={false}
                            fontSize={9}
                            tickFormatter={fmt}
                            tick={{ fill: "hsl(var(--muted-foreground))" }}
                            width={50}
                        />
                        <Tooltip content={<ForecastTooltip />} />
                        {/* Cash gap danger zone */}
                        <ReferenceLine
                            y={5_000_000}
                            stroke="#f59e0b"
                            strokeDasharray="4 4"
                            strokeWidth={1}
                            label={{ value: t("fin.forecast.min_balance"), position: "right", fontSize: 9, fill: "#f59e0b" }}
                        />
                        <Area
                            type="monotone"
                            dataKey="income"
                            name={t("form.income")}
                            stroke="#26a69a"
                            strokeWidth={2}
                            fill="url(#forecastIncome)"
                            dot={{ r: 3, fill: "#26a69a", stroke: "#26a69a", strokeWidth: 1 }}
                        />
                        <Area
                            type="monotone"
                            dataKey="expense"
                            name={t("form.expense")}
                            stroke="#ef5350"
                            strokeWidth={2}
                            fill="url(#forecastExpense)"
                            dot={{ r: 3, fill: "#ef5350", stroke: "#ef5350", strokeWidth: 1 }}
                        />
                        <Area
                            type="monotone"
                            dataKey="balance"
                            name={t("form.balance")}
                            stroke="#3b82f6"
                            strokeWidth={2.5}
                            fill="url(#forecastBalance)"
                            dot={{ r: 3, fill: "#3b82f6", stroke: "#3b82f6", strokeWidth: 1 }}
                            strokeDasharray="6 3"
                        />
                    </AreaChart>
                </ResponsiveContainer>
                )}
            </div>
        </div>
    )
}
