import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { num } from "@/pages/home/kontragent/api"
import { useNavigate } from "@tanstack/react-router"
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react"
import { useMemo, useState } from "react"
import { sumMoneyBy } from "@/lib/money-math"
import { AgingBar, Amt, KindBadge } from "./qarzlar-parts"
import { BUCKET_KEYS, KIND_LABEL, fmtDate, sortVal, type Kind, type Row, type SideData, type SortKey } from "./qarzlar-types"

export const PartyTable = ({ data }: { data: SideData }) => {
    const navigate = useNavigate()
    const [q, setQ] = useState("")
    const [kind, setKind] = useState<Kind | "all">("all")
    const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "total", dir: -1 })
    const rows = data.rows

    const kinds = useMemo(() => Array.from(new Set(rows.map((r) => r.type))), [rows])
    const list = useMemo(() => {
        const f = rows.filter(
            (r) => (kind === "all" || r.type === kind) && r.name.toLowerCase().includes(q.trim().toLowerCase()),
        )
        return f.sort((a, b) => {
            const x = sortVal(a, sort.key)
            const y = sortVal(b, sort.key)
            return (typeof x === "string" ? x.localeCompare(y as string) : x - (y as number)) * sort.dir
        })
    }, [rows, q, kind, sort])

    // Filtrsiz holatda jami/aging — backend qiymati; filtr bo'lsa faqat ko'rinadigan qatorlar yig'iladi (GARAJ-02-BIZ-86)
    const unfiltered = kind === "all" && !q.trim()
    const tot =
        unfiltered ?
            {
                bank: num(data.total.bank),
                naqd: num(data.total.naqd),
                total: num(data.total.total),
                aging: BUCKET_KEYS.map((k) => num(data.aging[k])),
            }
        :   {
                bank: sumMoneyBy(list, (r) => num(r.bank)),
                naqd: sumMoneyBy(list, (r) => num(r.naqd)),
                total: sumMoneyBy(list, (r) => num(r.total)),
                aging: BUCKET_KEYS.map((k) => sumMoneyBy(list, (r) => (r.aging ? num(r.aging[k]) : 0))),
            }

    const th = (k: SortKey, label: string, right?: boolean) => (
        <th className={cn("px-3 py-2 font-medium", right ? "text-right" : "text-left")}>
            <button
                type="button"
                className={cn(
                    "inline-flex items-center gap-1 whitespace-nowrap hover:text-foreground",
                    right && "flex-row-reverse",
                )}
                onClick={() =>
                    setSort((s) => (s.key === k ? { key: k, dir: (s.dir * -1) as 1 | -1 } : { key: k, dir: -1 }))
                }
            >
                {label}
                {sort.key === k ? (
                    sort.dir === 1 ? (
                        <ArrowUp className="h-3 w-3" />
                    ) : (
                        <ArrowDown className="h-3 w-3" />
                    )
                ) : (
                    <ArrowUpDown className="h-3 w-3 opacity-40" />
                )}
            </button>
        </th>
    )

    const canOpen = (r: Row) => r.link?.kind === "kontragent" && r.link.id != null
    const open = (r: Row) => {
        if (canOpen(r)) navigate({ to: "/kontragentlar/$id", params: { id: String(r.link!.id) } })
    }

    return (
        <div className="space-y-4">
            <AgingBar aging={data.aging} />
            <Card>
                <CardContent className="space-y-3 p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <div className="relative sm:w-72">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                className="pl-8"
                                placeholder="Kontragent qidirish…"
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                            />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {(["all", ...kinds] as (Kind | "all")[]).map((k) => (
                                <Button
                                    key={k}
                                    size="sm"
                                    variant={kind === k ? "default" : "outline"}
                                    onClick={() => setKind(k)}
                                >
                                    {k === "all" ? "Hammasi" : KIND_LABEL[k]}
                                </Button>
                            ))}
                        </div>
                    </div>
                    <div className="overflow-x-auto rounded-md border">
                        <table className="w-full min-w-[1150px] text-sm">
                            <thead className="bg-muted/50 text-xs text-muted-foreground">
                                <tr>
                                    {th("name", "Kontragent")}
                                    {th("type", "Turi")}
                                    {th("bank", "Bank", true)}
                                    {th("naqd", "Naqd", true)}
                                    {th("total", "Jami", true)}
                                    {th("b0", "0–30", true)}
                                    {th("b1", "31–60", true)}
                                    {th("b2", "61–90", true)}
                                    {th("b3", "90+", true)}
                                    {th("last", "Oxirgi harakat", true)}
                                </tr>
                            </thead>
                            <tbody>
                                {list.length === 0 && (
                                    <tr>
                                        <td colSpan={10} className="py-8 text-center text-muted-foreground">
                                            Ma'lumot topilmadi
                                        </td>
                                    </tr>
                                )}
                                {list.map((r) => (
                                    <tr
                                        key={r.key}
                                        className={cn("border-t hover:bg-muted/40", canOpen(r) && "cursor-pointer")}
                                        onClick={() => open(r)}
                                    >
                                        <td className="px-3 py-2">
                                            <div className="font-medium">{r.name}</div>
                                            {!canOpen(r) && (
                                                <div className="text-xs text-muted-foreground">{r.source_label}</div>
                                            )}
                                        </td>
                                        <td className="px-3 py-2">
                                            <KindBadge kind={r.type} />
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <Amt v={r.bank} />
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <Amt v={r.naqd} />
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <Amt v={r.total} className="font-semibold" />
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <Amt v={r.aging?.d0_30} />
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <Amt v={r.aging?.d31_60} />
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <Amt v={r.aging?.d61_90} className="text-amber-600" />
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <Amt v={r.aging?.d90p} className="font-semibold text-destructive" />
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                                            {fmtDate(r.last_activity) ?? <span className="text-muted-foreground">—</span>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="border-t-2 bg-muted/50 font-semibold">
                                    <td className="px-3 py-2">Jami ({list.length})</td>
                                    <td />
                                    <td className="px-3 py-2 text-right">
                                        <Amt v={tot.bank} />
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                        <Amt v={tot.naqd} />
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                        <Amt v={tot.total} />
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                        <Amt v={tot.aging[0]} />
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                        <Amt v={tot.aging[1]} />
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                        <Amt v={tot.aging[2]} className="text-amber-600" />
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                        <Amt v={tot.aging[3]} className="text-destructive" />
                                    </td>
                                    <td />
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
