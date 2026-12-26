import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useGet } from "@/hooks/useGet"
import { looseSearch } from "@/lib/router-search"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { amountText, num } from "@/pages/home/kontragent/api"
import { Link, useSearch } from "@tanstack/react-router"
import { ArrowLeft } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { INVESTOR_LEDGER, PreJoinDetail, PreJoinPart } from "./api"

type Item = { key: string; date: string; title: string; sub: string; note: string; number: string; driver: string; to?: { id: string; tripId: string }; amount: string }
type Column = { key: string; label: string; head?: string; cell: string; value: (r: Item) => ReactNode }

const PARTS: PreJoinPart[] = ["income", "trip", "vehicle"]
const dmy = (d: string) => d.split("-").reverse().join(".")
const head = "bg-secondary px-4 py-2.5 text-left text-sm font-medium text-muted-foreground whitespace-nowrap dark:bg-muted"
const cell = "px-4 py-3 text-sm align-top"
const text = "[overflow-wrap:anywhere]"
const card = "flex flex-col gap-1 rounded-lg border bg-card p-3 sm:p-4"
const value = "whitespace-nowrap text-base font-semibold tabular-nums sm:text-lg"

const itemsOf = (data: PreJoinDetail, part: PreJoinPart): Item[] =>
    part === "income" ?
        data.income.map((r) => ({
            key: String(r.id),
            date: r.date,
            title: `${r.from || "—"} → ${r.to || "—"}`,
            sub: [r.cargo, r.ttn && `TTN ${r.ttn}`].filter(Boolean).join(" · "),
            note: "",
            number: r.number,
            driver: r.driver,
            to: { id: String(r.trip_driver), tripId: String(r.trip) },
            amount: r.amount,
        }))
    :   data[part].map((r) => ({ key: r.id, date: r.date, title: r.title, sub: r.route, note: r.note, number: "", driver: "", amount: r.amount }))

const Body = ({ data, id, vehicle, month }: { data: PreJoinDetail; id: string; vehicle: string; month: string }) => {
    const { t } = useTranslation()
    const { part: wanted } = useSearch({ strict: false }) as { part?: PreJoinPart }
    const part = wanted && PARTS.includes(wanted) ? wanted : (PARTS.find((p) => data[p].length) ?? "income")
    const items = itemsOf(data, part)
    const names: Record<PreJoinPart, string> = {
        income: t("investor_ledger.pre_income", { defaultValue: "Tushum" }),
        trip: t("investor_ledger.pre_trip_expense", { defaultValue: "Reys xarajati" }),
        vehicle: t("investor_ledger.pre_vehicle_expense", { defaultValue: "Mashina xarajati" }),
    }
    const net = num(data.total.net)
    const byTrip = part === "income"
    const title = (r: Item) =>
        r.to ?
            <Link to="/haydovchilar/$id/aylanma/$tripId" params={r.to} className="hover:text-primary hover:underline">{r.title}</Link>
        :   r.title
    const columns: Column[] = [
        { key: "date", label: t("contragent.fields.date"), head: "w-32", cell: "whitespace-nowrap tabular-nums", value: (r) => dmy(r.date) },
        ...(byTrip ? [{ key: "number", label: t("table.order_id"), cell: "whitespace-nowrap", value: (r: Item) => r.number }] : []),
        {
            key: "title",
            label: byTrip ? t("contragent.settle.route", { defaultValue: "Yo'nalish" }) : t("contragent.fields.kind"),
            cell: cn(text, "font-medium"),
            value: (r) => (
                <>
                    {title(r)}
                    {r.sub && <span className="block text-xs font-normal text-muted-foreground">{r.sub}</span>}
                </>
            ),
        },
        byTrip ?
            { key: "driver", label: t("contragent.settle.driver", { defaultValue: "Haydovchi" }), cell: text, value: (r) => r.driver }
        :   { key: "note", label: t("contragent.fields.comment"), cell: cn(text, "text-muted-foreground"), value: (r) => r.note },
        { key: "amount", label: t("contragent.fields.amount"), head: "text-right", cell: "whitespace-nowrap text-right font-medium tabular-nums", value: (r) => (num(r.amount) ? amountText(r.amount) : "") },
    ]
    return (
        <>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                {PARTS.map((p) => (
                    <Link
                        key={p}
                        to="/investor-royxati/$id/$vehicle/$month"
                        params={{ id, vehicle, month }}
                        search={looseSearch({ part: p })}
                        replace
                        aria-current={p === part ? "true" : undefined}
                        className={cn(card, "transition-colors hover:border-primary/50", p === part && "border-primary bg-primary/10")}
                    >
                        <span className={cn("text-sm text-muted-foreground", p === part && "text-primary")}>{names[p]}</span>
                        <span className={value}>{num(data.total[p]) ? amountText(data.total[p]) : "—"}</span>
                    </Link>
                ))}
                <div className={card}>
                    <span className="text-sm text-muted-foreground">{t("investor_ledger.pre_net", { defaultValue: "Foyda / zarar" })}</span>
                    <span className={cn(value, net < 0 ? "text-destructive" : "text-green-600")}>{net > 0 && "+"}{amountText(data.total.net)}</span>
                </div>
            </div>
            <Card className="min-w-0">
                <CardContent className="p-0">
                    <h2 className="border-b px-4 py-3 font-semibold">{names[part]} <span className="font-normal text-muted-foreground">({items.length})</span></h2>
                    {items.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted-foreground">{t("contragent.settle.empty", { defaultValue: "Bu oyda yozuv yo'q" })}</p>}
                    <ul className="divide-y sm:hidden">
                        {items.map((r) => (
                            <li key={r.key} className="flex flex-col gap-1 px-4 py-3 text-sm">
                                <div className="flex items-start justify-between gap-3">
                                    <span className={cn("min-w-0 font-medium", text)}>{title(r)}</span>
                                    <span className="whitespace-nowrap font-semibold tabular-nums">{num(r.amount) ? amountText(r.amount) : "—"}</span>
                                </div>
                                <span className={cn("text-xs text-muted-foreground", text)}>{[dmy(r.date), r.number, r.driver, r.note].filter(Boolean).join(" · ")}</span>
                                {r.sub && <span className={cn("text-xs text-muted-foreground", text)}>{r.sub}</span>}
                            </li>
                        ))}
                    </ul>
                    {items.length > 0 && (
                        <table key={part} className="hidden w-full sm:table">
                            <thead className="border-b bg-secondary dark:bg-muted">
                                <tr>{columns.map((c) => <th key={c.key} className={cn(head, c.head)}>{c.label}</th>)}</tr>
                            </thead>
                            <tbody className="divide-y">
                                {items.map((r) => (
                                    <tr key={r.key}>{columns.map((c) => <td key={c.key} className={cn(cell, c.cell)}>{c.value(r) || "—"}</td>)}</tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </CardContent>
            </Card>
        </>
    )
}

const PreJoinDetailPage = ({ id, vehicle, month }: { id: string; vehicle: string; month: string }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const { data, isError } = useGet<PreJoinDetail>(`${INVESTOR_LEDGER}/${id}/pre/${vehicle}/${month}`)
    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex items-center gap-2">
                <Link to="/investor-royxati/$id" params={{ id }} className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label={t("actions.back")}>
                    <ArrowLeft className="h-4 w-4" />
                </Link>
                <div className="min-w-0 flex-1">
                    <h1 className="text-xl font-semibold">{data?.plate ?? "—"}</h1>
                    <p className="truncate text-sm text-muted-foreground">{[label(month), data?.name].filter(Boolean).join(" · ")}</p>
                </div>
            </div>
            {data && <Body data={data} id={id} vehicle={vehicle} month={month} />}
            {!data && !isError && (
                <>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                        {[0, 1, 2, 3].map((n) => <div key={n} className="h-[74px] animate-pulse rounded-lg bg-muted/50 sm:h-[86px]" />)}
                    </div>
                    <div className="h-96 animate-pulse rounded-lg bg-muted/50" />
                </>
            )}
            {isError && <p className="py-10 text-center text-sm text-muted-foreground">{t("messages.not_found")}</p>}
        </div>
    )
}

export default PreJoinDetailPage
