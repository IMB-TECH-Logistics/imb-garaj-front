import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { amountText, num } from "@/pages/home/kontragent/api"
import { CheckCircle2, TriangleAlert } from "lucide-react"
import { addMoney, sumMoney } from "@/lib/money-math"
import { BUCKETS, BUCKET_BG, BUCKET_KEYS, KIND_LABEL, KIND_STYLE, type AgingApi, type Kind, type Money, type Report } from "./qarzlar-types"

export const Amt = ({ v, className }: { v: Money | null | undefined; className?: string | undefined }) => {
    const n = num(v)
    if (v === null || v === undefined || n === 0) return <span className="text-muted-foreground">—</span>
    return (
        <span className={cn("tabular-nums whitespace-nowrap", n < 0 && "text-destructive", className)}>
            {n < 0 ? "-" : ""}
            {amountText(Math.abs(n))}
        </span>
    )
}

export const KindBadge = ({ kind }: { kind: Kind }) => (
    <Badge variant="outline" className={cn("whitespace-nowrap font-medium", KIND_STYLE[kind])}>
        {KIND_LABEL[kind]}
    </Badge>
)

export const Kpi = ({ title, value, tone, hint }: { title: string; value: number; tone?: "red" | "green" | undefined; hint?: string | undefined }) => (
    <Card>
        <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">{title}</div>
            <div
                className={cn(
                    "mt-1 text-xl font-semibold tabular-nums",
                    tone === "red" && "text-destructive",
                    tone === "green" && "text-emerald-600",
                )}
            >
                {value < 0 ? "-" : ""}
                {amountText(Math.abs(value))} <span className="text-xs font-normal text-muted-foreground">so'm</span>
            </div>
            {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
        </CardContent>
    </Card>
)

export const AgingBar = ({ aging }: { aging: AgingApi }) => {
    const vals = BUCKET_KEYS.map((k) => num(aging[k]))
    const unknown = num(aging.unknown)
    const sum = addMoney(sumMoney(vals), unknown) || 1
    return (
        <Card>
            <CardContent className="space-y-3 p-4">
                <div className="text-sm font-medium">Muddat bo'yicha taqsimot (aging)</div>
                <div className="flex h-4 w-full overflow-hidden rounded-full bg-muted">
                    {vals.map((v, i) => (
                        <div key={i} className={BUCKET_BG[i]} style={{ width: `${(v / sum) * 100}%` }} title={BUCKETS[i]} />
                    ))}
                    {unknown > 0 && (
                        <div className="bg-slate-300" style={{ width: `${(unknown / sum) * 100}%` }} title="Muddati noma'lum" />
                    )}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {vals.map((v, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs">
                            <span className={cn("mt-1 h-2.5 w-2.5 shrink-0 rounded-sm", BUCKET_BG[i])} />
                            <div>
                                <div className="text-muted-foreground">{BUCKETS[i]}</div>
                                <div className="font-medium tabular-nums">
                                    {amountText(v)}{" "}
                                    <span className="text-muted-foreground">({Math.round((v / sum) * 100)}%)</span>
                                </div>
                            </div>
                        </div>
                    ))}
                    {unknown > 0 && (
                        <div className="flex items-start gap-2 text-xs">
                            <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm bg-slate-300" />
                            <div>
                                <div className="text-muted-foreground">Muddati noma'lum</div>
                                <div className="font-medium tabular-nums">
                                    {amountText(unknown)}{" "}
                                    <span className="text-muted-foreground">({Math.round((unknown / sum) * 100)}%)</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}

const Check = ({ label, balance, report }: { label: string; balance: Money; report: Money }) => {
    const a = num(balance)
    const b = num(report)
    const ok = Math.abs(a - b) < 0.005 // tiyin aniqligi (GARAJ-02-BIZ-86)
    const diff = b - a
    return (
        <div
            className={cn(
                "flex items-start gap-3 rounded-md border p-3",
                ok ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50",
            )}
        >
            {ok ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
            ) : (
                <TriangleAlert className="mt-0.5 h-5 w-5 text-amber-600" />
            )}
            <div className="text-sm">
                <div className="font-medium">
                    {label} {ok ? "✓" : ""}
                </div>
                <div className="tabular-nums text-muted-foreground">
                    Balansda {amountText(a)} so'm, hisobot jami {amountText(b)} so'm
                    {!ok && (
                        <span className="font-medium text-amber-700">
                            {" "}
                            — farq {diff < 0 ? "-" : "+"}
                            {amountText(Math.abs(diff))} so'm
                        </span>
                    )}
                </div>
            </div>
        </div>
    )
}

export const Compare = ({ data }: { data: Report }) => (
    <Card>
        <CardContent className="space-y-3 p-4">
            <div className="text-sm font-medium">Balans bilan solishtirish</div>
            <Check
                label="Balansdagi debitor = hisobot jami"
                balance={data.check.debitor_balance}
                report={data.check.debitor_report}
            />
            <Check
                label="Balansdagi kreditor = hisobot jami"
                balance={data.check.kreditor_balance}
                report={data.check.kreditor_report}
            />
        </CardContent>
    </Card>
)
