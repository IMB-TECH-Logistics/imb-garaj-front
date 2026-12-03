import { useGet } from "@/hooks/useGet"
import { num } from "@/pages/home/kontragent/api"
import { useNavigate } from "@tanstack/react-router"
import { addMonths, format } from "date-fns"
import { useState } from "react"
import { EquityData, TOLERANCE, DEFAULT_BANK_TO_CASH, thisMonth, Waterfall } from "./kapital-parts"
import { KapitalHeader } from "./kapital-header"
import { KapitalSummary } from "./kapital-summary"
import { KapitalBridgeTable } from "./kapital-bridge-table"
import { KapitalSourcesTable } from "./kapital-sources-table"

export default function KapitalPage() {
    const navigate = useNavigate()
    const [month, setMonth] = useState(thisMonth)
    const [open, setOpen] = useState<Record<string, boolean>>({})
    const ym = format(month, "yyyy-MM")
    const { data, isLoading, isError } = useGet<EquityData>("kontragent/reports/equity", { params: { month: ym } })
    const shift = (n: number) => setMonth((m) => addMonths(m, n))
    const monthLabel = format(month, "MM.yyyy")
    const toggle = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }))

    const startK = data?.start.kapital
    const endK = data?.end.kapital
    const change = data ? num(data.change.total) : 0
    const diff = data ? num(data.unexplained.total) : 0
    const balanced = Math.abs(diff) <= TOLERANCE
    const rateLabel = `×${data?.bank_to_cash ?? DEFAULT_BANK_TO_CASH}`

    return (
        <div className="flex flex-col gap-4">
            <KapitalHeader monthLabel={monthLabel} shift={shift} setMonth={setMonth} />

            {isLoading && <div className="py-10 text-center text-sm text-muted-foreground">Yuklanmoqda...</div>}
            {isError && <div className="py-10 text-center text-sm text-destructive">Ma'lumotni yuklab bo'lmadi.</div>}
            {!isLoading && !isError && !data && (
                <div className="py-10 text-center text-sm text-muted-foreground">Ma'lumot yo'q.</div>
            )}

            {data && startK && endK && (
                <>
                    <KapitalSummary data={data} startK={startK} endK={endK} change={change} rateLabel={rateLabel} />

                    <KapitalBridgeTable data={data} balanced={balanced} open={open} toggle={toggle} navigate={navigate} />

                    <Waterfall bridge={data.bridge} />

                    <KapitalSourcesTable data={data} open={open} toggle={toggle} />
                    <p className="text-xs text-muted-foreground">
                        Majburiyat oshishi kapitalni kamaytiradi, shuning uchun «Jami» ustuni kapitalga sof ta'sirni ko'rsatadi. Manbalar yig'indisi = kapital o'zgarishi.
                    </p>
                </>
            )}
        </div>
    )
}
