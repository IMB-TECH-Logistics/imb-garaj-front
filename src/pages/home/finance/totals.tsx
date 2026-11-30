import { TableCell, TableRow } from "@/components/ui/table"
import { Table, TableBody, TableHead, TableHeader } from "@/components/ui/table"
import { formatMoney, formatMoneyText, formatNumber } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"
import { OwnerStatistic } from "./cols"

const toNum = (v: string | number | null | undefined): number => Number(v ?? 0) || 0
const r3 = (v: number) => Math.round(v * 1000) / 1000
const unitOf = (fuel: string | null | undefined) => ((fuel ?? "").toLowerCase() === "methane" ? "m³" : "l")

export type Totals = ReturnType<typeof computeTotals>

/** Jadvaldagi har bir ustunning jami — mashinalar yig'indisi (yoqilg'i birlik bo'yicha alohida). */
export function computeTotals(rows: OwnerStatistic[]) {
    const fuelByUnit: Record<string, number> = {}
    const kmByUnit: Record<string, number> = {}
    let trips = 0, unpriced = 0, km = 0, income = 0, expense = 0, vehicle = 0, investor = 0
    for (const r of rows) {
        trips += toNum(r.order_count_busy)
        unpriced += toNum(r.unpriced_count)
        km += toNum(r.total_mileage)
        income += toNum(r.income)
        expense += toNum(r.expense)
        vehicle += toNum(r.vehicle_expense) - toNum(r.investor_expense)
        investor += toNum(r.investor_expense)
        if (r.fuel_consume != null) {
            const u = unitOf(r.fuel)
            fuelByUnit[u] = (fuelByUnit[u] ?? 0) + toNum(r.fuel_consume)
            kmByUnit[u] = (kmByUnit[u] ?? 0) + toNum(r.total_mileage)
        }
    }
    const profit = income - expense
    return {
        trips, unpriced, km: r3(km), income: r3(income), expense: r3(expense), profit: r3(profit),
        vehicle: r3(vehicle), net: r3(profit - vehicle), investor: r3(investor), fuelByUnit, kmByUnit,
        anyEstimated: rows.some((r) => r.fuel_estimated || r.mileage_gps),
    }
}

const fuelText = (t: Totals) =>
    Object.entries(t.fuelByUnit).map(([u, v]) => `${formatMoneyText(r3(v))} ${u}`).join(" · ") || "—"

const per100Text = (t: Totals) =>
    Object.entries(t.fuelByUnit)
        .map(([u, v]) => (t.kmByUnit[u] ? `${Number(((v / t.kmByUnit[u]) * 100).toFixed(1))} ${u}` : null))
        .filter(Boolean).join(" · ") || "—"

/** Jadval oxiridagi «Jami» qatori — ustunlar tartibi cols.tsx bilan bir xil. */
export function TotalsFooterRow({ totals, onClick }: { totals: Totals; onClick: () => void }) {
    const { t } = useTranslation()
    const money = (v: number, cls: string) => <span className={cn("font-semibold", cls)}>{v ? formatMoney(v) : "—"}</span>
    const cells: React.ReactNode[] = [
        <span className="font-bold">{t("fin.totals.row", { defaultValue: "JAMI" })}</span>,
        <span className="text-xs text-muted-foreground">{t("fin.totals.click", { defaultValue: "bosing — summalar qayerdan" })}</span>,
        <span className="font-semibold">{totals.trips}</span>,
        totals.unpriced ? <span className="font-semibold text-amber-700">{totals.unpriced}</span> : <span>—</span>,
        <span className="font-semibold whitespace-nowrap">{totals.anyEstimated ? "≈ " : ""}{formatNumber(totals.km)}</span>,
        <span className="font-semibold whitespace-nowrap">{totals.anyEstimated ? "≈ " : ""}{fuelText(totals)}</span>,
        <span className="font-semibold whitespace-nowrap">{per100Text(totals)}</span>,
        money(totals.income, "text-green-600"),
        money(totals.expense, "text-red-600"),
        money(totals.profit, totals.profit >= 0 ? "text-blue-600" : "text-red-600"),
        money(totals.vehicle, "text-red-600"),
        money(totals.net, totals.net >= 0 ? "text-blue-600" : "text-red-600"),
        money(totals.investor, "text-orange-600"),
    ]
    return (
        <TableRow
            onClick={onClick}
            title={t("fin.totals.click_hint", { defaultValue: "Har bir summa qaysi mashinadan va qayerdan kelganini ko'rish" })}
            className="cursor-pointer bg-primary/10 hover:bg-primary/20 border-t-2 border-primary/40"
        >
            <TableCell />
            {cells.map((c, i) => (
                <TableCell key={i} className="border-r dark:border-secondary/50 border-secondary last:border-none">{c}</TableCell>
            ))}
        </TableRow>
    )
}

type Col = {
    key: string
    title: string
    formula: string
    source: string
    value: (r: OwnerStatistic) => number
    total: (t: Totals) => number
    tone?: string
}

/** «Jami»ni bosganda: har ustun — formula, manba va mashinama-mashina summa. */
export function TotalsBreakdown({ rows, totals, onTruck }: { rows: OwnerStatistic[]; totals: Totals; onTruck: (r: OwnerStatistic) => void }) {
    const { t } = useTranslation()
    const d = (key: string, v: string) => t(`fin.totals.${key}`, { defaultValue: v })
    const cols: Col[] = [
        {
            key: "income", title: d("income", "Reys tushumi"), tone: "text-green-600",
            formula: d("income_f", "Davrdagi reyslar narxi yig'indisi"),
            source: d("income_s", "Buyurtmalar → har bir reysning narxi (reys kassasi: tushum). Narxi kiritilmagan reyslar 0 bo'lib turadi — «Narxsiz reyslar» ustuniga qarang."),
            value: (r) => toNum(r.income), total: (x) => x.income,
        },
        {
            key: "expense", title: d("expense", "Reys xarajati"), tone: "text-red-600",
            formula: d("expense_f", "Yoqilg'i + haydovchi oyligi + yo'l va boshqa reys xarajatlari"),
            source: d("expense_s", "Reysga va aylanmaga yozilgan xarajatlar: zapravka yoqilg'isi, haydovchi naqd xarajatlari, oylik, bo'sh yurish to'lovi."),
            value: (r) => toNum(r.expense), total: (x) => x.expense,
        },
        {
            key: "profit", title: d("profit", "Reys foydasi"), tone: "text-blue-600",
            formula: d("profit_f", "Reys tushumi − Reys xarajati"), source: d("profit_s", "Hisoblanadi (yuqoridagi ikki ustundan)."),
            value: (r) => toNum(r.income) - toNum(r.expense), total: (x) => x.profit,
        },
        {
            key: "vehicle", title: d("vehicle", "Mashina xarajati"), tone: "text-red-600",
            formula: d("vehicle_f", "Mashinaga yozilgan xarajat − investor hisobidan to'langani"),
            source: d("vehicle_s", "Texnik ko'rik, ta'mir, ombordan ishlatilgan ehtiyot qismlar va mashinaga biriktirilgan kassa xarajatlari."),
            value: (r) => toNum(r.vehicle_expense) - toNum(r.investor_expense), total: (x) => x.vehicle,
        },
        {
            key: "net", title: d("net", "Sof foyda"), tone: "text-blue-600",
            formula: d("net_f", "Reys foydasi − Mashina xarajati"), source: d("net_s", "Hisoblanadi. Ijara, soliq va boshqaruv haqi bu yerda yo'q — ular «Moliyaviy hisobot»da."),
            value: (r) => toNum(r.income) - toNum(r.expense) - (toNum(r.vehicle_expense) - toNum(r.investor_expense)), total: (x) => x.net,
        },
        {
            key: "investor", title: d("investor", "Investor xarajati"), tone: "text-orange-600",
            formula: d("investor_f", "Mashina xarajatining investor to'laydigan qismi"),
            source: d("investor_s", "Investorga bog'langan mashina xarajatlari (firma foydasiga kirmaydi)."),
            value: (r) => toNum(r.investor_expense), total: (x) => x.investor,
        },
    ]
    const sorted = [...rows].sort((a, b) => toNum(b.income) - toNum(a.income))
    return (
        <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {cols.map((c) => (
                    <div key={c.key} className="rounded-lg border p-3 text-sm">
                        <div className="flex items-baseline justify-between gap-2">
                            <span className="font-medium">{c.title}</span>
                            <span className={cn("font-bold tabular-nums", c.tone)}>{formatMoney(c.total(totals))}</span>
                        </div>
                        <div className="mt-1 text-xs">= {c.formula}</div>
                        <div className="mt-1 text-xs text-muted-foreground">{c.source}</div>
                    </div>
                ))}
                <div className="rounded-lg border p-3 text-sm">
                    <div className="font-medium">{d("other", "Reys, probeg, yoqilg'i")}</div>
                    <div className="mt-1 text-xs">{d("trips", "Reyslar")}: {totals.trips} · {d("km", "Probeg")}: {formatNumber(totals.km)} km · {fuelText(totals)}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                        {d("other_s", "Probeg: GPS (≈) yoki odometr rasmi. Yoqilg'i: reyslardagi sarf; ≈ — me'yor bo'yicha taxmin. 100 km ga: jami sarf ÷ jami probeg.")}
                    </div>
                </div>
            </div>
            <div className="overflow-x-auto rounded-lg border">
                <Table className="min-w-[900px] text-sm">
                    <TableHeader>
                        <TableRow>
                            <TableHead>{d("truck", "Mashina")}</TableHead>
                            <TableHead className="text-right">{d("trips", "Reyslar")}</TableHead>
                            {cols.map((c) => <TableHead key={c.key} className="text-right">{c.title}</TableHead>)}
                            <TableHead className="text-right">{d("share", "Tushumdagi ulushi")}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sorted.map((r) => (
                            <TableRow key={r.id} className="cursor-pointer hover:bg-secondary" onClick={() => onTruck(r)}
                                title={d("open_truck", "Mashina sahifasi: har bir reys va xarajat")}>
                                <TableCell className="font-medium whitespace-nowrap">{r.truck_number}</TableCell>
                                <TableCell className="text-right">{r.order_count_busy}</TableCell>
                                {cols.map((c) => (
                                    <TableCell key={c.key} className={cn("text-right tabular-nums", c.tone)}>{formatMoney(r3(c.value(r)))}</TableCell>
                                ))}
                                <TableCell className="text-right tabular-nums">
                                    {totals.income ? `${((toNum(r.income) / totals.income) * 100).toFixed(1)}%` : "—"}
                                </TableCell>
                            </TableRow>
                        ))}
                        <TableRow className="bg-primary/10 font-bold">
                            <TableCell>{d("row", "JAMI")}</TableCell>
                            <TableCell className="text-right">{totals.trips}</TableCell>
                            {cols.map((c) => (
                                <TableCell key={c.key} className={cn("text-right tabular-nums", c.tone)}>{formatMoney(c.total(totals))}</TableCell>
                            ))}
                            <TableCell className="text-right">100%</TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </div>
            <p className="text-xs text-muted-foreground">{d("hint", "Mashina qatorini bossangiz — o'sha mashinaning har bir reysi va xarajati ochiladi.")}</p>
        </div>
    )
}
