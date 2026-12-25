import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { ChevronRight } from "lucide-react"
import { ReactNode, useState } from "react"
import { useTranslation } from "react-i18next"
import { amountText, kontragentUrl, num, som, usd } from "./api"

type Part = "should" | "paid" | "leasing" | "fuel" | "other"
type Sums = Record<Part | "left", string | number> & { trips: number }
type Row = Sums & { month: string; start: string | number }
export type Settlement = { enabled: boolean; rows: Row[]; total: Sums | null }
type Payment = { id: number; date: string; part: Part; amount: string; comment: string; driver: string; station: string }
type Lease = { contract: number; number: string; investor: string; date: string; vehicles: string[]; currency: string; original: string; rate: string | null; amount: string }
type Detail = {
    month: string
    trips: { from: string; to: string; count: number; amount: string }[]
    payments: Payment[]
    leasing: Lease[]
}
type Picked = { month: string; part: Part }

const PARTS: Part[] = ["should", "paid", "leasing", "fuel", "other"]
const head = "px-4 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap"
const cell = "px-4 py-3 text-right text-sm tabular-nums whitespace-nowrap"
const first = "text-left"
const dmy = (d: string) => d.split("-").reverse().join(".")

export const useSettlement = (id: number) => useGet<Settlement>(kontragentUrl(id, "settlement"))

const useParts = () => {
    const { t } = useTranslation()
    return {
        should: t("contragent.settle.should", { defaultValue: "To'lashi kerak" }),
        paid: t("contragent.settle.paid", { defaultValue: "To'ladi" }),
        leasing: t("contragent.settle.leasing", { defaultValue: "Lizing" }),
        fuel: t("contragent.settle.fuel", { defaultValue: "Zapravka" }),
        other: t("contragent.settle.other", { defaultValue: "Boshqa" }),
    } satisfies Record<Part, string>
}

const Left = ({ v, big }: { v: string | number; big?: boolean }) => {
    const { t } = useTranslation()
    const n = num(v)
    if (!n) return <span className="text-muted-foreground">{big ? t("contragent.settled") : "—"}</span>
    return <span className={n > 0 ? "text-green-600" : "text-destructive"}>{big ? som(Math.abs(n)) : amountText(n)}</span>
}

const Table = ({ heads, children, total }: { heads: string[]; children: ReactNode; total: string | number }) => {
    const { t } = useTranslation()
    return (
        <div className="overflow-x-auto rounded-md border">
            <table className="w-full">
                <thead className="border-b bg-muted/50">
                    <tr>
                        {heads.map((h, i) => (
                            <th key={h} className={cn(head, i < heads.length - 1 && first)}>{h}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y">{children}</tbody>
                <tfoot className="border-t bg-muted/50">
                    <tr>
                        <td className={cn(cell, first, "font-semibold")} colSpan={heads.length - 1}>{t("investor_hisob.total")}</td>
                        <td className={cn(cell, "font-semibold")}>{amountText(total)}</td>
                    </tr>
                </tfoot>
            </table>
        </div>
    )
}

const text = cn(cell, first, "min-w-40 whitespace-normal [overflow-wrap:anywhere]")

const MonthDialog = ({ id, picked, onClose }: { id: number; picked: Picked; onClose: () => void }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const parts = useParts()
    const { data, isLoading } = useGet<Detail>(kontragentUrl(id, `settlement/${picked.month}`))
    const rows = (data?.payments ?? []).filter((p) => p.part === picked.part)
    const lease = data?.leasing ?? []
    const trips = data?.trips ?? []
    const sum = (list: { amount: string }[]) => list.reduce((s, r) => s + num(r.amount), 0)
    const amount = t("contragent.fields.amount")
    const date = t("contragent.fields.date")
    return (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {parts[picked.part]} · {label(picked.month)}
                    </DialogTitle>
                </DialogHeader>
                {isLoading && <div className="h-40 animate-pulse rounded-md bg-muted/50" />}
                {!isLoading && picked.part === "should" && trips.length > 0 && (
                    <Table heads={[t("contragent.settle.route", { defaultValue: "Yo'nalish" }), t("contragent.settle.trips", { defaultValue: "Reys" }), amount]} total={sum(trips)}>
                        {trips.map((r) => (
                            <tr key={`${r.from}-${r.to}`}>
                                <td className={text}>{r.from || "—"} → {r.to || "—"}</td>
                                <td className={cn(cell, first)}>{r.count}</td>
                                <td className={cn(cell, "font-medium")}>{amountText(r.amount)}</td>
                            </tr>
                        ))}
                    </Table>
                )}
                {!isLoading && picked.part === "leasing" && (
                    <Table heads={[date, t("contragent.settle.vehicle", { defaultValue: "Mashina" }), t("contragent.type.investor"), amount]} total={sum(lease)}>
                        {lease.map((r) => (
                            <tr key={`${r.contract}-${r.date}`}>
                                <td className={cn(cell, first)}>{dmy(r.date)}</td>
                                <td className={cn(cell, first, "font-medium")}>{r.vehicles.join(", ") || r.number}</td>
                                <td className={text}>{r.investor}</td>
                                <td className={cn(cell, "font-medium")}>
                                    {amountText(r.amount)}
                                    {r.rate && <span className="block text-xs font-normal text-muted-foreground">{usd(r.original)} × {amountText(r.rate)}</span>}
                                </td>
                            </tr>
                        ))}
                    </Table>
                )}
                {!isLoading && picked.part !== "leasing" && rows.length > 0 && (
                    <Table
                        heads={[
                            date,
                            picked.part === "fuel" ? t("contragent.settle.station", { defaultValue: "Zapravka" }) : t("contragent.settle.driver", { defaultValue: "Haydovchi" }),
                            t("contragent.fields.comment"),
                            amount,
                        ]}
                        total={sum(rows)}
                    >
                        {rows.map((r) => (
                            <tr key={r.id}>
                                <td className={cn(cell, first)}>{dmy(r.date)}</td>
                                <td className={cn(text, "font-medium")}>{(picked.part === "fuel" ? r.station : r.driver) || "—"}</td>
                                <td className={cn(text, "text-muted-foreground")}>{r.comment || "—"}</td>
                                <td className={cn(cell, "font-medium")}>{amountText(r.amount)}</td>
                            </tr>
                        ))}
                    </Table>
                )}
            </DialogContent>
        </Dialog>
    )
}

export const SettlementCard = ({ id, data }: { id: number; data: Settlement }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const parts = useParts()
    const [picked, setPicked] = useState<Picked | null>(null)
    const { rows, total } = data
    if (!total) return null
    const closed = num(total.paid) + num(total.leasing) + num(total.fuel) + num(total.other)
    const shown = PARTS.filter((p) => num(total[p]) !== 0 || (num(total.should) !== 0 && p !== "other"))
    const left = num(total.left)
    const stats: { name: string; value: ReactNode }[] = [
        { name: parts.should, value: som(total.should) },
        { name: t("contragent.settle.closed", { defaultValue: "Yopib berdi" }), value: som(closed) },
        { name: left < 0 ? t("contragent.we_owe") : t("contragent.they_owe"), value: <Left v={left} big /> },
    ]
    return (
        <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {stats.map((s) => (
                    <Card key={s.name}>
                        <CardContent className="flex flex-col gap-1 p-4">
                            <span className="text-sm text-muted-foreground">{s.name}</span>
                            <span className="text-2xl font-semibold tabular-nums">{s.value}</span>
                        </CardContent>
                    </Card>
                ))}
            </div>
            <Card className="min-w-0">
                <CardContent className="overflow-x-auto p-0">
                    <h2 className="px-4 pb-2 pt-3 text-base font-semibold">{t("contragent.settle.title", { defaultValue: "Oyma-oy hisob" })}</h2>
                    <table className="w-full min-w-[820px]">
                        <thead className="border-y bg-muted/50">
                            <tr>
                                <th className={cn(head, first)}>{t("fin_report.month")}</th>
                                <th className={head}>{t("contragent.settle.start", { defaultValue: "Oy boshida" })}</th>
                                {shown.map((p) => <th key={p} className={cn(head, "pr-[34px]")}>{parts[p]}</th>)}
                                <th className={head}>{t("contragent.settle.left", { defaultValue: "Qoldiq" })}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {rows.map((r) => (
                                <tr key={r.month}>
                                    <td className={cn(cell, first, "font-medium")}>{label(r.month)}</td>
                                    <td className={cn(cell, "text-muted-foreground")}>{num(r.start) ? amountText(r.start) : "—"}</td>
                                    {shown.map((p) => (
                                        <td key={p} className={cn(cell, !num(r[p]) && "pr-[34px]")}>
                                            {num(r[p]) ?
                                                <button type="button" title={t("contragent.settle.open", { defaultValue: "Tarkibini ko'rish" })} className="group inline-flex items-center gap-1 hover:text-primary" onClick={() => setPicked({ month: r.month, part: p })}>
                                                    <span>
                                                        {amountText(r[p])}
                                                        {p === "should" && r.trips > 0 && (
                                                            <span className="block text-xs text-muted-foreground">{t("contragent.settle.trip_count", { defaultValue: "{{n}} ta reys", n: r.trips })}</span>
                                                        )}
                                                    </span>
                                                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary" />
                                                </button>
                                            :   "—"}
                                        </td>
                                    ))}
                                    <td className={cn(cell, "font-semibold")}><Left v={r.left} /></td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="border-t bg-muted/50">
                            <tr>
                                <td className={cn(cell, first, "font-semibold")}>{t("investor_hisob.total")}</td>
                                <td />
                                {shown.map((p) => <td key={p} className={cn(cell, "pr-[34px] font-semibold")}>{num(total[p]) ? amountText(total[p]) : "—"}</td>)}
                                <td className={cn(cell, "font-semibold")}><Left v={total.left} /></td>
                            </tr>
                        </tfoot>
                    </table>
                </CardContent>
            </Card>
            {picked && <MonthDialog id={id} picked={picked} onClose={() => setPicked(null)} />}
        </>
    )
}
