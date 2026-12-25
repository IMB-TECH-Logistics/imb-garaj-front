import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useGet } from "@/hooks/useGet"
import { looseSearch } from "@/lib/router-search"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { Link, useSearch } from "@tanstack/react-router"
import { ArrowLeft, Search } from "lucide-react"
import { useState } from "react"
import type { TFunction } from "i18next"
import { useTranslation } from "react-i18next"
import { amountText, Kontragent, kontragentUrl, num, som, usd } from "./api"
import { Part, SettlementMonth, shownParts, useParts, useSettlement, useSettlementMonth } from "./settlement"

type Item = {
    key: string
    date: string
    title: string
    nameless?: boolean
    note: string
    number?: string
    driver?: string
    cargo?: string
    to?: { id: string; tripId: string }
    sub?: string | undefined
    auto?: boolean | undefined
    amount: string
}

const PAGE = 50

const dmy = (d: string) => d.split("-").reverse().join(".")
const head = "bg-secondary px-4 py-2.5 text-left text-sm font-medium text-muted-foreground whitespace-nowrap dark:bg-muted"
const cell = "px-4 py-3 text-sm align-top"
const text = "[overflow-wrap:anywhere]"
const sum = "text-right tabular-nums whitespace-nowrap"

const haystack = (r: Item) => {
    const s = [r.title, r.note, r.number, r.driver, r.cargo, r.date && dmy(r.date), r.amount].join(" ").toLowerCase()
    return `${s} ${s.replace(/\s/g, "")}`
}

const itemsOf = (data: SettlementMonth | undefined, part: Part, t: TFunction): Item[] => {
    if (!data) return []
    const clean = (s: string) => s.replace(/( · |^)Kimdan: .*$/, "").trim()
    if (part === "leasing")
        return data.leasing.map((r) => ({
            key: `${r.contract}-${r.date}-${r.auto}-${r.amount}`,
            date: r.date,
            title: r.vehicles.join(", ") || r.number || "—",
            note: r.investor,
            sub: r.rate ? `${usd(r.original)} × ${amountText(r.rate)}` : undefined,
            auto: r.auto,
            amount: r.amount,
        }))
    const trips = part === "should" ? data.trips : []
    return [
        ...trips.map((r) => ({
            key: `trip-${r.id}-${r.cash}`,
            date: r.date,
            title: `${r.from || "—"} → ${r.to || "—"}`,
            note: r.vehicle,
            number: r.number,
            driver: r.driver,
            cargo: [r.cash && t("contragent.settle.cash", { defaultValue: "naqd" }), r.cargo, r.ttn && `TTN ${r.ttn}`].filter(Boolean).join(" · "),
            to: { id: String(r.trip_driver), tripId: String(r.trip) },
            amount: r.amount,
        })),
        ...data.payments
            .filter((p) => p.part === part)
            .map((p) => {
                const who = p.driver || p.station
                return { key: String(p.id), date: p.date, title: who || clean(p.comment) || "—", nameless: !who && part !== "other", note: who ? clean(p.comment) : "", amount: p.amount }
            }),
    ]
}

const SettlementMonthPage = ({ id, month }: { id: number; month: string }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const names = useParts()
    const { part: wanted } = useSearch({ strict: false }) as { part?: Part }
    const { data: row } = useGet<Kontragent>(kontragentUrl(id))
    const { data: settlement } = useSettlement(id)
    const { data, isLoading } = useSettlementMonth(id, month)
    const rows = settlement?.rows ?? []
    const current = rows.find((r) => r.month === month)
    const parts = settlement?.total ? shownParts(settlement.total) : []
    const part = wanted && parts.includes(wanted) ? wanted : (parts.find((p) => current && num(current[p])) ?? parts[0] ?? "should")
    const all = itemsOf(data, part, t)
    const [view, setView] = useState({ part, q: "", shown: PAGE })
    const { q, shown } = view.part === part ? view : { q: "", shown: PAGE }
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    const items = words.length ? all.filter((r) => { const s = haystack(r); return words.every((w) => s.includes(w)) }) : all
    const byTrip = part === "should"
    const total = items.reduce((s, r) => s + num(r.amount), 0)
    const dated = items.some((r) => r.date)
    const titles: Record<Part, string> = {
        should: t("contragent.settle.route", { defaultValue: "Yo'nalish" }),
        paid: t("contragent.settle.driver", { defaultValue: "Haydovchi" }),
        leasing: t("contragent.settle.vehicle", { defaultValue: "Mashina" }),
        fuel: t("contragent.settle.station", { defaultValue: "Zapravka" }),
        other: t("contragent.fields.comment"),
    }
    const auto = (r: Item) => r.auto && <Badge variant="outline" className="font-normal text-muted-foreground">{t("contragent.settle.auto", { defaultValue: "avtomatik" })}</Badge>
    const left = num(current?.left ?? 0)
    const card = "flex flex-col gap-1 rounded-lg border bg-card p-3 sm:p-4"
    const title = (r: Item) =>
        r.to ?
            <Link to="/haydovchilar/$id/aylanma/$tripId" params={r.to} className="hover:text-primary hover:underline">{r.title}</Link>
        :   r.title

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex items-center gap-2">
                <Link to="/kontragentlar/$id" params={{ id: String(id) }} className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label={t("actions.back")}>
                    <ArrowLeft className="h-4 w-4" />
                </Link>
                <div className="min-w-0 flex-1">
                    <h1 className="text-xl font-semibold">{label(month)}</h1>
                    <p className="truncate text-sm text-muted-foreground" title={row?.name}>{row?.name}</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
                {parts.map((p) => (
                    <Link
                        key={p}
                        to="/kontragentlar/$id/$month"
                        params={{ id: String(id), month }}
                        search={looseSearch({ part: p })}
                        replace
                        aria-current={p === part ? "true" : undefined}
                        className={cn(card, "transition-colors hover:border-primary/50", p === part && "border-primary bg-primary/10")}
                    >
                        <span className={cn("text-sm text-muted-foreground", p === part && "text-primary")}>{names[p]}</span>
                        <span className="whitespace-nowrap text-base font-semibold tabular-nums sm:text-lg">{current && num(current[p]) ? amountText(current[p]) : "—"}</span>
                    </Link>
                ))}
                {current && (
                    <div className={cn(card, parts.length % 2 === 0 && "col-span-2 lg:col-span-1")}>
                        <span className="text-sm text-muted-foreground">{t("contragent.settle.left_end", { defaultValue: "Oy oxirida qoldiq" })}</span>
                        <span className={cn("whitespace-nowrap text-base font-semibold tabular-nums sm:text-lg", left < 0 ? "text-destructive" : "text-green-600")}>
                            {left ? amountText(left) : t("contragent.settle.closed", { defaultValue: "Yopildi" })}
                        </span>
                    </div>
                )}
            </div>

            <Card className="min-w-0">
                <CardContent className="p-0">
                    <div className="flex items-baseline justify-between gap-3 border-b px-4 py-3">
                        <h2 className="font-semibold">{names[part]} <span className="font-normal text-muted-foreground">({items.length})</span></h2>
                        <span className="whitespace-nowrap font-semibold tabular-nums">{som(total)}</span>
                    </div>
                    {all.length > 10 && (
                        <div className="border-b px-4 py-3">
                            <Input
                                fullWidth
                                className="sm:max-w-sm"
                                value={q}
                                onChange={(e) => setView({ part, q: e.target.value, shown: PAGE })}
                                prefixIcon={<Search className="h-4 w-4 text-muted-foreground" />}
                                placeholder={byTrip ? t("contragent.settle.search_trip", { defaultValue: "Buyurtma ID, mashina, haydovchi" }) : t("contragent.settle.search", { defaultValue: "Qidirish" })}
                            />
                        </div>
                    )}
                    {isLoading && <div className="m-4 h-40 animate-pulse rounded-md bg-muted/50" />}
                    {!isLoading && items.length === 0 && (
                        <p className="px-4 py-10 text-center text-sm text-muted-foreground">{q ? t("contragent.settle.not_found", { defaultValue: "Hech narsa topilmadi" }) : t("contragent.settle.empty", { defaultValue: "Bu oyda yozuv yo'q" })}</p>
                    )}
                    <ul className="divide-y sm:hidden">
                        {items.slice(0, shown).map((r) => (
                            <li key={r.key} className="flex flex-col gap-1 px-4 py-3 text-sm">
                                <div className="flex items-start justify-between gap-3">
                                    <span className={cn("min-w-0 font-medium", text)}>{title(r)}</span>
                                    <span className="whitespace-nowrap font-semibold tabular-nums">{amountText(r.amount)}</span>
                                </div>
                                <div className="flex items-start justify-between gap-3 text-xs text-muted-foreground">
                                    <span className={cn("min-w-0", text)}>{[r.date && dmy(r.date), r.number, r.note, r.driver].filter(Boolean).join(" · ")}</span>
                                    {r.sub && <span className="whitespace-nowrap tabular-nums">{r.sub}</span>}
                                </div>
                                {r.cargo && <span className={cn("text-xs text-muted-foreground", text)}>{r.cargo}</span>}
                                {auto(r) && <span>{auto(r)}</span>}
                            </li>
                        ))}
                    </ul>
                    {items.length > 0 && (
                        <table className="hidden w-full sm:table">
                            <thead className="border-b">
                                <tr>
                                    {dated && <th className={cn(head, "w-32")}>{t("contragent.fields.date")}</th>}
                                    {byTrip && <th className={head}>{t("table.order_id")}</th>}
                                    <th className={head}>{titles[part]}</th>
                                    <th className={head}>
                                        {part === "leasing" ? t("contragent.type.investor") : byTrip ? t("contragent.settle.vehicle", { defaultValue: "Mashina" }) : t("contragent.fields.comment")}
                                    </th>
                                    {byTrip && <th className={head}>{t("contragent.settle.driver", { defaultValue: "Haydovchi" })}</th>}
                                    <th className={cn(head, "text-right")}>{t("contragent.fields.amount")}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {items.slice(0, shown).map((r) => (
                                    <tr key={r.key}>
                                        {dated && <td className={cn(cell, "whitespace-nowrap tabular-nums")}>{r.date ? dmy(r.date) : "—"}</td>}
                                        {byTrip && <td className={cn(cell, "whitespace-nowrap")}>{r.number || "—"}</td>}
                                        <td className={cn(cell, text, "font-medium")}>
                                            {r.nameless ? "—" : title(r)} {auto(r)}
                                            {r.cargo && <span className="block text-xs font-normal text-muted-foreground">{r.cargo}</span>}
                                        </td>
                                        <td className={cn(cell, text, byTrip ? "whitespace-nowrap" : "text-muted-foreground")}>{(r.nameless ? r.title : r.note) || "—"}</td>
                                        {byTrip && <td className={cn(cell, text)}>{r.driver || "—"}</td>}
                                        <td className={cn(cell, sum, "font-medium")}>
                                            {amountText(r.amount)}
                                            {r.sub && <span className="block text-xs font-normal text-muted-foreground">{r.sub}</span>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                    {items.length > shown && (
                        <div className="border-t p-3 text-center">
                            <Button type="button" variant="outline" onClick={() => setView({ part, q, shown: shown + PAGE })}>
                                {t("contragent.settle.more", { defaultValue: "Yana ko'rsatish ({{n}})", n: items.length - shown })}
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}

export default SettlementMonthPage
