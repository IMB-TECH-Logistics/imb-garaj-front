import i18n from "i18next"
import { todayDate, todayIso } from "@/lib/today-iso"
import { Button } from "@/components/ui/button"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { num } from "@/pages/home/kontragent/api"
import { addDays, format } from "date-fns"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useState } from "react"
import { Compare, Kpi } from "./qarzlar-parts"
import { PartyTable } from "./party-table"
import type { Report } from "./qarzlar-types"

type View = "debitor" | "kreditor" | "compare"

const TABS: { key: View; label: string }[] = [
    { key: "debitor", label: "Debitorlar (bizga qarz)" },
    { key: "kreditor", label: "Kreditorlar (biz qarzmiz)" },
    { key: "compare", label: "Solishtirma" },
]

export default function QarzlarHisobot() {
    const [date, setDate] = useState(todayDate())
    const [view, setView] = useState<View>("debitor")
    const dateStr = format(date, "yyyy-MM-dd")
    const { data, isLoading, isError } = useGet<Report>("kontragent/reports/debts", { params: { date: dateStr } })
    const isToday = dateStr === todayIso()

    const totalDeb = num(data?.debitor.total.total)
    const totalKre = num(data?.kreditor.total.total)
    const net = num(data?.net.total)

    return (
        <div className="space-y-4 p-1">
            <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1">
                    <Button aria-label={i18n.t("actions.prev")} variant="outline" size="icon" onClick={() => setDate((d) => addDays(d, -1))}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="min-w-[110px] text-center text-sm font-medium tabular-nums">
                        {format(date, "dd.MM.yyyy")}
                    </div>
                    <Button aria-label={i18n.t("actions.next")} variant="outline" size="icon" onClick={() => setDate((d) => addDays(d, 1))}>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" disabled={isToday} onClick={() => setDate(todayDate())}>
                        Bugun
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Kpi
                    title="Jami debitor (bizga qarz)"
                    value={totalDeb}
                    tone="green"
                    hint={data ? `${data.debitor.rows.length} ta qator` : undefined}
                />
                <Kpi
                    title="Jami kreditor (biz qarzmiz)"
                    value={totalKre}
                    hint={data ? `${data.kreditor.rows.length} ta qator` : undefined}
                />
                <Kpi title="Sof pozitsiya (debitor − kreditor)" value={net} tone={net < 0 ? "red" : "green"} />
                <Kpi
                    title="90+ kunlik muddati o'tgan qarz"
                    value={num(data?.overdue_90.total)}
                    tone="red"
                    hint="debitor + kreditor"
                />
            </div>

            <div className="inline-flex max-w-full overflow-x-auto rounded-lg bg-muted p-1">
                {TABS.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => setView(t.key)}
                        className={cn(
                            "whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                            view === t.key ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
                        )}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {isLoading && <div className="py-12 text-center text-sm text-muted-foreground">Yuklanmoqda…</div>}
            {isError && !isLoading && (
                <div className="py-12 text-center text-sm text-destructive">Ma'lumotni yuklab bo'lmadi</div>
            )}
            {data && view === "debitor" && <PartyTable key="d" data={data.debitor} />}
            {data && view === "kreditor" && <PartyTable key="k" data={data.kreditor} />}
            {data && view === "compare" && <Compare data={data} />}
        </div>
    )
}
