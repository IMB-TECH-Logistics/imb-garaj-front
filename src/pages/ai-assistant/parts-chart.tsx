import { MessageCircleQuestion } from "lucide-react"
import { useMemo } from "react"
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts"
import type { ChartPart } from "./types"

/* ---------- grafik (AI javobidagi) ---------- */
const CHART_COLORS = [1, 2, 3, 4, 5].map((i) => `hsl(var(--chart-${i}))`)

const fmtNum = (v: number | null | undefined) => {
    if (v === null || v === undefined || Number.isNaN(v)) return "—"
    const a = Math.abs(v)
    if (a >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1).replace(/\.0$/, "")} mlrd`
    if (a >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")} mln`
    if (a >= 10_000) return `${Math.round(v / 1000)} ming`
    return v.toLocaleString("ru-RU").replace(/,/g, " ")
}

export const Chart = ({ chart }: { chart: ChartPart }) => {
    const data = useMemo(
        () =>
            chart.labels.map((label, i) => {
                const row: Record<string, string | number | null> = { label }
                chart.series.forEach((s, k) => (row[`s${k}`] = s.values[i] ?? null))
                return row
            }),
        [chart],
    )
    const unit = chart.unit ? ` ${chart.unit}` : ""
    const tip = (v: unknown) => `${fmtNum(typeof v === "number" ? v : Number(v))}${unit}`
    const many = chart.labels.length > 6
    const axis = { fontSize: 12, fill: "hsl(var(--muted-foreground))" }
    return (
        <div className="rounded-xl border border-border bg-card p-3">
            {chart.title && (
                <div className="mb-2 text-sm font-medium">
                    {chart.title}
                    {chart.unit && <span className="ml-1 font-normal text-muted-foreground">({chart.unit})</span>}
                </div>
            )}
            <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    {chart.kind === "pie" ?
                        <PieChart>
                            <Pie
                                data={data}
                                dataKey="s0"
                                nameKey="label"
                                outerRadius="75%"
                                label={(e: { label?: string; value?: number }) => `${e.label}: ${fmtNum(e.value)}`}
                                isAnimationActive={false}
                            >
                                {data.map((_, i) => (
                                    <Cell key={i} fill={`hsl(var(--chart-${(i % 10) + 1}))`} />
                                ))}
                            </Pie>
                            <Tooltip formatter={tip} />
                        </PieChart>
                    : chart.kind === "line" ?
                        <LineChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: many ? 40 : 8 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="label" tick={axis} angle={many ? -35 : 0} textAnchor={many ? "end" : "middle"} interval={0} />
                            <YAxis tick={axis} tickFormatter={(v) => fmtNum(v)} width={64} />
                            <Tooltip formatter={tip} />
                            {chart.series.length > 1 && <Legend />}
                            {chart.series.map((s, k) => (
                                <Line
                                    key={k}
                                    type="monotone"
                                    dataKey={`s${k}`}
                                    name={s.name}
                                    stroke={CHART_COLORS[k % 5]}
                                    strokeWidth={2}
                                    dot={{ r: 3 }}
                                    connectNulls
                                    isAnimationActive={false}
                                />
                            ))}
                        </LineChart>
                    :   <BarChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: many ? 40 : 8 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="label" tick={axis} angle={many ? -35 : 0} textAnchor={many ? "end" : "middle"} interval={0} />
                            <YAxis tick={axis} tickFormatter={(v) => fmtNum(v)} width={64} />
                            <Tooltip formatter={tip} cursor={{ fill: "hsl(var(--muted))" }} />
                            {chart.series.length > 1 && <Legend />}
                            {chart.series.map((s, k) => (
                                <Bar key={k} dataKey={`s${k}`} name={s.name} fill={CHART_COLORS[k % 5]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                            ))}
                        </BarChart>
                    }
                </ResponsiveContainer>
            </div>
        </div>
    )
}

/* ---------- tayyor keyingi savollar (javob ostida) ---------- */
export const SuggestionChips = ({
    items,
    onPick,
    disabled,
}: {
    items: string[]
    onPick: (text: string) => void
    disabled?: boolean
}) => (
    <div className="flex flex-col items-start gap-1.5">
        {items.map((q) => (
            <button
                key={q}
                type="button"
                disabled={disabled}
                onClick={() => onPick(q)}
                className="flex max-w-full items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-left text-sm transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:pointer-events-none disabled:opacity-50"
            >
                <MessageCircleQuestion className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate">{q}</span>
            </button>
        ))}
    </div>
)
