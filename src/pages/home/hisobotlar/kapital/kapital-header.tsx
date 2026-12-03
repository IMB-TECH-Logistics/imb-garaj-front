import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { thisMonth } from "./kapital-parts"

type Props = {
    monthLabel: string
    shift: (n: number) => void
    setMonth: (d: Date) => void
}

export const KapitalHeader = ({ monthLabel, shift, setMonth }: Props) => (
    <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-muted-foreground">
            Xususiy kapital to'g'risida hisobot (Shakl №5): davr boshidan oxirigacha kapital nima sababdan o'zgargani.
        </p>
        <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-md border">
                <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => shift(-1)} title="Oldingi oy">
                    <ChevronLeft size={16} />
                </Button>
                <div className="w-24 text-center text-sm tabular-nums">{monthLabel}</div>
                <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => shift(1)} title="Keyingi oy">
                    <ChevronRight size={16} />
                </Button>
            </div>
            <Button size="sm" variant="outline" className="h-9" onClick={() => setMonth(thisMonth())}>
                Shu oy
            </Button>
        </div>
    </div>
)
