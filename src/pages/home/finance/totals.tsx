import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { OWNER_TRIP_DAILY_STATISTIC } from "@/constants/api-endpoints"
import { getRequest } from "@/hooks/useGet"
import { formatMoney, formatMoneyText } from "@/lib/format-money"
import { useTenantRequest, withReadTenant } from "@/lib/tenant-scope"
import { cn } from "@/lib/utils"
import { useQueries } from "@tanstack/react-query"
import { useSearch } from "@tanstack/react-router"
import { useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { type UrlSearch } from "@/lib/router-search"
import { OwnerStatistic } from "./cols"
import { VehicleExpenses } from "./investor-report"

const ACTIVITY_REYS = 1
const toNum = (v: string | number | null | undefined): number => Number(v ?? 0) || 0
const r3 = (v: number) => Math.round(v * 1000) / 1000
const unitOf = (fuel: string | null | undefined) => ((fuel ?? "").toLowerCase() === "methane" ? "m³" : "l")
const vehExp = (r: OwnerStatistic) => toNum(r.vehicle_expense) - toNum(r.investor_expense)

export type Totals = ReturnType<typeof computeTotals>
export type TotalKey =
    | "trips" | "unpriced" | "km" | "fuel" | "per100" | "income" | "expense" | "profit" | "vehicle" | "net" | "investor"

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
        vehicle += vehExp(r)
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

/** Jadval oxiridagi «Jami» qatori — har bir katak alohida bosiladi (ustunlar tartibi cols.tsx bilan bir xil). */
export function TotalsFooterRow({ totals, onCell }: { totals: Totals; onCell: (key: TotalKey) => void }) {
    const { t } = useTranslation()
    const money = (v: number, cls: string) => <span className={cn("font-semibold", cls)}>{v ? formatMoney(v) : "—"}</span>
    const cells: [TotalKey | null, React.ReactNode][] = [
        [null, <span className="font-bold">{t("fin.totals.row", { defaultValue: "JAMI" })}</span>],
        [null, null],
        ["trips", <span className="font-semibold">{totals.trips}</span>],
        ["unpriced", totals.unpriced ? <span className="font-semibold text-amber-700">{totals.unpriced}</span> : <span>—</span>],
        ["km", <span className="font-semibold whitespace-nowrap">{totals.anyEstimated ? "≈ " : ""}{formatMoneyText(totals.km)}</span>],
        ["fuel", <span className="font-semibold whitespace-nowrap">{totals.anyEstimated ? "≈ " : ""}{fuelText(totals)}</span>],
        ["per100", <span className="font-semibold whitespace-nowrap">{per100Text(totals)}</span>],
        ["income", money(totals.income, "text-green-600")],
        ["expense", money(totals.expense, "text-red-600")],
        ["profit", money(totals.profit, totals.profit >= 0 ? "text-blue-600" : "text-red-600")],
        ["vehicle", money(totals.vehicle, "text-red-600")],
        ["net", money(totals.net, totals.net >= 0 ? "text-blue-600" : "text-red-600")],
        ["investor", money(totals.investor, "text-orange-600")],
    ]
    return (
        <TableRow className="bg-primary/10 border-t-2 border-primary/40 hover:bg-primary/10">
            <TableCell />
            {cells.map(([key, c], i) => (
                <TableCell
                    key={i}
                    onClick={key ? () => onCell(key) : undefined}
                    title={key ? t("fin.totals.cell_hint", { defaultValue: "Bosing — bu summa qaysi yozuvlardan iborat" }) : undefined}
                    className={cn(
                        "border-r dark:border-secondary/50 border-secondary last:border-none",
                        key && "cursor-pointer underline decoration-dotted underline-offset-4 hover:bg-primary/20",
                    )}
                >
                    {c}
                </TableCell>
            ))}
        </TableRow>
    )
}

type Line = { truck: string; date: string; what: string; note?: string; amount: number; tone?: string }

function LinesTable({ lines, unit = "money", total, totalLabel }: { lines: Line[]; unit?: "money" | "count"; total?: number; totalLabel?: string }) {
    const { t } = useTranslation()
    const sum = lines.reduce((s, l) => s + l.amount, 0)
    return (
        <div className="overflow-x-auto rounded-lg border max-h-[65vh]">
            <Table className="min-w-[760px] text-sm">
                <TableHeader className="sticky top-0 bg-card z-10">
                    <TableRow>
                        <TableHead className="w-10">№</TableHead>
                        <TableHead>{t("fin.totals.truck", { defaultValue: "Mashina" })}</TableHead>
                        <TableHead>{t("form.date")}</TableHead>
                        <TableHead>{t("fin.totals.what", { defaultValue: "Nima" })}</TableHead>
                        <TableHead>{t("fin.totals.note", { defaultValue: "Izoh" })}</TableHead>
                        <TableHead className="text-right">{unit === "money" ? t("form.amount") : t("fin.totals.count", { defaultValue: "Soni" })}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {lines.map((l, i) => (
                        <TableRow key={i}>
                            <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                            <TableCell className="whitespace-nowrap font-medium">{l.truck}</TableCell>
                            <TableCell className="whitespace-nowrap">{l.date}</TableCell>
                            <TableCell>{l.what}</TableCell>
                            <TableCell className="text-muted-foreground">{l.note || ""}</TableCell>
                            <TableCell className={cn("text-right tabular-nums whitespace-nowrap", l.tone)}>
                                {unit === "money" ? formatMoney(r3(l.amount)) : formatMoneyText(l.amount)}
                            </TableCell>
                        </TableRow>
                    ))}
                    <TableRow className="bg-primary/10 font-bold sticky bottom-0">
                        <TableCell colSpan={5}>
                            {t("fin.totals.row", { defaultValue: "JAMI" })} ({lines.length})
                            {total != null && Math.abs(total - sum) >= 1 && (
                                <span className="ml-2 text-xs font-normal text-amber-700">
                                    {totalLabel}: {formatMoneyText(total)} · {t("fin.totals.diff", { defaultValue: "farq" })} {formatMoneyText(total - sum)}
                                </span>
                            )}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{unit === "money" ? formatMoney(r3(sum)) : formatMoneyText(sum)}</TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </div>
    )
}

type TripStat = {
    id: number
    start: string | null
    end: string | null
    other_income?: number | string | null
    other_expense?: number | string | null
    other_salary?: number | string | null // G-104: null — oylik ko'rish ruxsati yo'q
    hidden_expense?: number | string | null // G-104: ruxsatsizga reysga bog'lanmagan oylik + bo'sh yurish to'lovi (ajratilmagan)
    other_fuel?: number | string | null
    other_items?: { id: number; at: string; amount: number; category: string | null; comment: string }[]
    empty_legs?: { id: number; date: string; payment: number | null; idle_payment: number | null; from_place: string | null; to_place: string | null }[]
    orders_trip: {
        date: string; expense: number | string | null; salary_expense?: number | string | null; fuel_expense?: number | string | null
        loading_name: string; unloading_name: string; client_name: string | null; income: number; type: number
        activity?: number | null
    }[]
}

/** Har bir mashinaning reyslari (mashina sahifasidagi API) — reys tushumi/xarajati ro'yxati uchun. */
function useAllTrips(rows: OwnerStatistic[], enabled: boolean) {
    const search = useSearch({ strict: false }) as UrlSearch
    const { scope } = useTenantRequest(OWNER_TRIP_DAILY_STATISTIC)
    const results = useQueries({
        queries: rows.map((r) => {
            const params = { vehicle_id: r.id, from_date: search?.from_date, to_date: search?.to_date }
            return {
                queryKey: [OWNER_TRIP_DAILY_STATISTIC, params, scope],
                queryFn: () => getRequest(OWNER_TRIP_DAILY_STATISTIC, { ...withReadTenant(scope, undefined), params }) as Promise<TripStat[]>,
                enabled,
                staleTime: 5 * 60 * 1000,
            }
        }),
    })
    const loading = results.some((q) => q.isLoading)
    const data = rows.map((r, i) => ({ row: r, trips: (results[i]?.data as TripStat[] | undefined) || [] }))
    return { loading, data }
}

const route = (o: { loading_name: string; unloading_name: string }) => `${o.loading_name || "?"} → ${o.unloading_name || "?"}`

export function TotalDetail({ col, rows, totals, onTruck }: {
    col: TotalKey; rows: OwnerStatistic[]; totals: Totals; onTruck: (r: OwnerStatistic) => void
}) {
    const { t } = useTranslation()
    const d = useCallback((key: string, v: string) => t(`fin.totals.${key}`, { defaultValue: v }), [t])
    const needTrips = ["trips", "unpriced", "income", "expense"].includes(col)
    const { loading, data } = useAllTrips(rows, needTrips)

    const lines = useMemo<Line[]>(() => {
        if (!needTrips) return []
        const out: Line[] = []
        for (const { row, trips } of data) {
            for (const tr of trips) {
                for (const o of tr.orders_trip || []) {
                    const busy = o.type !== 2 && (o.activity == null || o.activity === ACTIVITY_REYS)
                    if (col === "trips" && busy) out.push({ truck: row.truck_number, date: o.date, what: route(o), note: o.client_name || "", amount: 1 })
                    if (col === "unpriced" && busy && !(toNum(o.income) > 0)) out.push({ truck: row.truck_number, date: o.date, what: route(o), note: o.client_name || "", amount: 1 })
                    if (col === "income" && toNum(o.income)) out.push({ truck: row.truck_number, date: o.date, what: route(o), note: o.client_name || "", amount: toNum(o.income), tone: "text-green-600" })
                    if (col === "expense" && toNum(o.expense)) {
                        const salaryHidden = tr.hidden_expense !== undefined && tr.hidden_expense !== null // G-104: oylik va «boshqa» ajratilmaydi
                        const parts = [
                            toNum(o.fuel_expense) ? `${d("fuel_w", "yoqilg'i")} ${formatMoneyText(toNum(o.fuel_expense))}` : "",
                            toNum(o.salary_expense) ? `${d("salary_w", "oylik")} ${formatMoneyText(toNum(o.salary_expense))}` : "",
                            !salaryHidden && toNum(o.expense) - toNum(o.fuel_expense) - toNum(o.salary_expense) >= 1
                                ? `${d("other_w", "boshqa")} ${formatMoneyText(toNum(o.expense) - toNum(o.fuel_expense) - toNum(o.salary_expense))}` : "",
                        ].filter(Boolean).join(" · ")
                        out.push({ truck: row.truck_number, date: o.date, what: `${d("reys", "Reys")}: ${route(o)}`, note: parts, amount: toNum(o.expense), tone: "text-red-600" })
                    }
                }
                const period = `${tr.start ?? ""} — ${tr.end ?? d("open", "ochiq")}`
                if (col === "income" && toNum(tr.other_income)) {
                    out.push({ truck: row.truck_number, date: tr.start ?? "", what: d("trip_income", "Aylanma: boshqa tushum"), note: period, amount: toNum(tr.other_income), tone: "text-green-600" })
                }
                if (col === "expense") {
                    for (const it of tr.other_items || []) {
                        out.push({ truck: row.truck_number, date: (it.at || "").slice(0, 10), what: `${d("ayl", "Aylanma")}: ${it.category || "—"}`, note: it.comment || "", amount: toNum(it.amount), tone: "text-red-600" })
                    }
                    const itemsSum = (tr.other_items || []).reduce((s, it) => s + toNum(it.amount), 0)
                    const legs = (tr.empty_legs || []).reduce((s, l) => s + toNum(l.payment) + toNum(l.idle_payment), 0)
                    if (legs) out.push({ truck: row.truck_number, date: tr.start ?? "", what: d("legs", "Bo'sh yurish / kutish to'lovi"), note: period, amount: legs, tone: "text-red-600" })
                    // G-104: oylik yashirin bo'lsa oylik qismlari (hidden_expense) boshqa xarajat bilan bitta qatorda — jami to'liq
                    const hiddenPart = toNum(tr.hidden_expense)
                    const rest = toNum(tr.other_expense) - itemsSum + hiddenPart
                    if (Math.abs(rest) >= 1) {
                        const what = hiddenPart
                            ? d("ayl_mixed", "Aylanma: boshqa xarajat va oylik qismlari")
                            : toNum(tr.other_salary) ? d("ayl_salary", "Aylanma: oylik / bonus (reysga bog'lanmagan)") : d("ayl_rest", "Aylanma: boshqa xarajat")
                        out.push({ truck: row.truck_number, date: tr.start ?? "", what, note: period, amount: rest, tone: "text-red-600" })
                    }
                }
            }
        }
        out.sort((a, b) => (a.date || "").localeCompare(b.date || "") || a.truck.localeCompare(b.truck))
        return out
    }, [data, col, needTrips, d])

    const perTruck = (title: string, value: (r: OwnerStatistic) => number | string, tone?: string, isMoney = true) => (
        <div className="overflow-x-auto rounded-lg border">
            <Table className="text-sm">
                <TableHeader>
                    <TableRow>
                        <TableHead>{d("truck", "Mashina")}</TableHead>
                        <TableHead className="text-right">{title}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {rows.map((r) => (
                        <TableRow key={r.id} className="cursor-pointer hover:bg-secondary" onClick={() => onTruck(r)}>
                            <TableCell className="font-medium">{r.truck_number}</TableCell>
                            <TableCell className={cn("text-right tabular-nums", tone)}>
                                {isMoney ? formatMoney(r3(Number(value(r)))) : value(r)}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )

    const head: Record<TotalKey, [string, string]> = {
        trips: [d("trips_t", "Reyslar"), d("trips_s", "Davrdagi yuk bilan reyslar (Buyurtmalar).")],
        unpriced: [d("unpriced_t", "Narxsiz reyslar"), d("unpriced_s", "Narxi hali kiritilmagan reyslar — tushumga 0 bo'lib kirgan.")],
        km: [d("km_t", "Probeg"), d("km_s", "GPS (≈) yoki odometr rasmi bo'yicha, mashinama-mashina.")],
        fuel: [d("fuel_t", "Yoqilg'i sarfi"), d("fuel_s", "Reyslardagi sarf; ≈ — me'yor bo'yicha taxmin.")],
        per100: [d("per100_t", "100 km ga sarf"), d("per100_s", "Jami sarf ÷ jami probeg × 100.")],
        income: [d("income_t", "Reys tushumi"), d("income_s", "Har bir reysning narxi + aylanmadagi boshqa tushum.")],
        expense: [d("expense_t", "Reys xarajati"), d("expense_s", "Reysga yozilgan xarajat (yoqilg'i, oylik, boshqa) + aylanmaga yozilgan xarajatlar + bo'sh yurish to'lovi.")],
        profit: [d("profit_t", "Reys foydasi"), d("profit_s", "Reys tushumi − Reys xarajati, mashinama-mashina.")],
        vehicle: [d("vehicle_t", "Mashina xarajati"), d("vehicle_s", "Texnik ko'rik, ta'mir, ombor ehtiyot qismlari va mashinaga biriktirilgan kassa xarajatlari.")],
        net: [d("net_t", "Sof foyda"), d("net_s", "Reys foydasi − Mashina xarajati, mashinama-mashina.")],
        investor: [d("investor_t", "Investor xarajati"), d("investor_s", "Mashina xarajatining investor to'laydigan qismi.")],
    }
    const [title, source] = head[col]
    const tableTotal: Partial<Record<TotalKey, number>> = { income: totals.income, expense: totals.expense, trips: totals.trips, unpriced: totals.unpriced }

    return (
        <div className="space-y-3">
            <div className="rounded-lg border p-3 text-sm">
                <div className="font-medium">{title}</div>
                <div className="mt-1 text-xs text-muted-foreground">{source}</div>
            </div>
            {needTrips ? (
                loading ? <div className="p-6 text-center text-muted-foreground">{t("ui.loading", { defaultValue: "Yuklanmoqda…" })}</div> : (
                    <LinesTable
                        lines={lines}
                        unit={col === "trips" || col === "unpriced" ? "count" : "money"}
                        {...(tableTotal[col] != null ? { total: tableTotal[col] } : {})}
                        totalLabel={d("table_total", "Jadvaldagi jami")}
                    />
                )
            ) : col === "vehicle" || col === "investor" ? (
                <VehicleExpenses />
            ) : col === "km" ? perTruck(title, (r) => `${r.mileage_gps ? "≈ " : ""}${formatMoneyText(toNum(r.total_mileage))} km`, undefined, false)
            : col === "fuel" ? perTruck(title, (r) => r.fuel_consume == null ? "—" : `${r.fuel_estimated ? "≈ " : ""}${formatMoneyText(toNum(r.fuel_consume))} ${unitOf(r.fuel)}`, undefined, false)
            : col === "per100" ? perTruck(title, (r) => r.fuel_per_km == null ? "—" : `${Number((toNum(r.fuel_per_km) * 100).toFixed(1))} ${unitOf(r.fuel)}`, undefined, false)
            : col === "profit" ? perTruck(title, (r) => toNum(r.income) - toNum(r.expense), "text-blue-600")
            : perTruck(title, (r) => toNum(r.income) - toNum(r.expense) - vehExp(r), "text-blue-600")}
        </div>
    )
}
