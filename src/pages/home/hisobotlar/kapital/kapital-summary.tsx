import { Card, CardContent } from "@/components/ui/card"
import { parseDay } from "@/lib/today-iso"
import { format } from "date-fns"
import { M, type EquityData, type Kapital } from "./kapital-parts"

type Props = {
    data: EquityData
    startK: Kapital
    endK: Kapital
    change: number
    rateLabel: string
}

export const KapitalSummary = ({ data, startK, endK, change, rateLabel }: Props) => (
    <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Davr boshidagi kapital ({format(parseDay(data.start.date), "dd.MM.yyyy")})</div>
            <div className="text-lg"><M v={startK.total} strong /></div>
            <div className="text-xs text-muted-foreground">{rateLabel}: <M v={startK.weighted} /></div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
            <div className="text-xs text-muted-foreground">O'zgarish</div>
            <div className="text-lg"><M v={data.change.total} strong className={change > 0 ? "text-green-600" : undefined} /></div>
            <div className="text-xs text-muted-foreground">{rateLabel}: <M v={data.change.weighted} /></div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Davr oxiridagi kapital ({format(parseDay(data.end.date), "dd.MM.yyyy")})</div>
            <div className="text-lg"><M v={endK.total} strong /></div>
            <div className="text-xs text-muted-foreground">{rateLabel}: <M v={endK.weighted} /></div>
        </CardContent></Card>
    </div>
)
