import { todayDate } from "@/lib/today-iso"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { amountText, num } from "@/pages/home/kontragent/api"
import { startOfMonth } from "date-fns"
import { useMemo } from "react"
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

export type Money = string | number | null | undefined
export type Triple = { bank: Money; naqd: Money; total: Money }
export type Kapital = { bank: Money; naqd: Money; total: Money; weighted: Money }
export type BridgeDetail = { label: string; bank: Money; naqd: Money; total: Money }
export type BridgeRow = {
    key: string
    label: string
    sign: string
    bank: Money
    naqd: Money
    total: Money
    note: string
    source: string
    details: BridgeDetail[]
}
export type SourceDetail = { id: number | null; label: string; effect: Triple }
export type Source = {
    key: string
    label: string
    section: "aktiv" | "majburiyat"
    source: string
    effect: Triple
    start: Triple
    end: Triple
    details: SourceDetail[]
}
export type EquityData = {
    month: string
    start: { date: string; kapital: Kapital }
    end: { date: string; kapital: Kapital }
    change: { bank: Money; naqd: Money; total: Money; weighted: Money }
    bridge: BridgeRow[]
    unexplained: { total: Money; note: string }
    sources: Source[]
    report: { id: number; status: string; net: Money; dividends: Money } | null
    bank_to_cash?: Money | undefined
}

export const MLN = 1_000_000
// Backend jami butun so'mga yaxlitlanadi — 1 so'mgacha farq yaxlitlash, undan ko'pi tushuntirilmagan (GARAJ-03-BIZ-88)
export const TOLERANCE = 1
export const DEFAULT_BANK_TO_CASH = "0.88"

// ---------- small UI ----------
export const M = ({ v, strong, className }: { v: Money; strong?: boolean | undefined; className?: string | undefined }) => {
    if (v === null || v === undefined) return <span className="text-muted-foreground">—</span>
    const n = num(v)
    return (
        <span className={cn("tabular-nums whitespace-nowrap", strong && "font-semibold", n < 0 && "text-destructive", className)}>
            {n < 0 ? "-" : ""}
            {amountText(Math.abs(n))}
        </span>
    )
}

export const thisMonth = () => startOfMonth(todayDate())

// ---------- waterfall ----------
export type Bar_ = { name: string; base: number; value: number; delta: number; kind: "total" | "up" | "down" }

export const SHORT: Record<string, string> = {
    open: "Boshida",
    profit: "Foyda",
    dividend: "Dividend",
    unexplained: "Farq",
    close: "Oxirida",
}

export const Waterfall = ({ bridge }: { bridge: BridgeRow[] }) => {
    const data = useMemo(() => {
        const out: Bar_[] = []
        let run = 0
        bridge.forEach((s) => {
            const v = num(s.total)
            const name = SHORT[s.key] ?? s.label
            if (s.key === "open" || s.key === "close") {
                out.push({ name, base: 0, value: v, delta: v, kind: "total" })
                run = v
            } else {
                const next = run + v
                out.push({ name, base: Math.min(run, next), value: Math.abs(v), delta: v, kind: v >= 0 ? "up" : "down" })
                run = next
            }
        })
        return out
    }, [bridge])
    const color = { total: "#64748b", up: "#16a34a", down: "#dc2626" }
    return (
        <Card>
            <CardContent className="p-4">
                <div className="mb-2 text-sm font-medium">Kapital o'zgarishi — ko'prik diagrammasi</div>
                <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} />
                            <YAxis tick={{ fontSize: 11 }} width={52} tickFormatter={(v: number) => `${Math.round(v / MLN)}`} />
                            <Tooltip
                                cursor={{ fill: "hsl(var(--muted))", opacity: 0.5 }}
                                contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--popover-foreground))", fontSize: 12 }}
                                labelStyle={{ color: "hsl(var(--popover-foreground))", fontWeight: 600, marginBottom: 4 }}
                                formatter={(_v, _n, p) => [`${p.payload.delta < 0 ? "-" : ""}${amountText(Math.abs(p.payload.delta))} so'm`, "Summa"]}
                            />
                            <Bar dataKey="base" stackId="a" fill="transparent" isAnimationActive={false} />
                            <Bar dataKey="value" stackId="a" isAnimationActive={false}>
                                {data.map((x, i) => (
                                    <Cell key={i} fill={color[x.kind]} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">Summalar mln so'mda (nominal kapital).</div>
            </CardContent>
        </Card>
    )
}

// ---------- page ----------
