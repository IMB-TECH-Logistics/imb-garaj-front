import i18n from "i18next"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { useQueryClient } from "@tanstack/react-query"
import { Info } from "lucide-react"
import { num } from "./api"
import { formatUsdInt } from "@/lib/number-format"

export const VEHICLE_RENTS = "kontragent/vehicle-rents"
export const RENT_ADD = "vehicle-rent-add"
export const RENT_DELETE = "vehicle-rent-delete"
export const RENT_PRICE = "vehicle-rent-price"


export type VehicleRent = {
    id: number
    vehicle: number
    plate: string
    part: "head" | "trailer"
    kontragent: number
    kontragent_name: string
    monthly_usd: string
    vat_percent: string
    since: string | null
    price_usd: string
    price_rate: string | null
    periods?: RentPeriod[] | undefined
}

export type RentPeriod = {
    id: number
    since: string
    monthly_usd: string
    vat_percent: string
}

export const usd = (v: string | number) =>
    formatUsdInt(num(v))

export const refreshKontragent = (qc: ReturnType<typeof useQueryClient>) =>
    qc.invalidateQueries({
        predicate: (q) => String(q.queryKey[0]).startsWith("kontragent"),
    })

export const dayLabel = (d: string) => d.slice(0, 10).split("-").reverse().join(".")

export const prevDay = (d: string) => {
    const x = new Date(`${d.slice(0, 10)}T12:00:00`)
    x.setDate(x.getDate() - 1)
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`
}

export const InfoHint = ({ text }: { text: string }) => (
    <TooltipProvider delayDuration={100}>
        <Tooltip>
            <TooltipTrigger asChild>
                <button aria-label={i18n.t("actions.info")}
                    type="button"
                    tabIndex={-1}
                    className="text-muted-foreground hover:text-foreground"
                >
                    <Info className="w-3.5 h-3.5" />
                </button>
            </TooltipTrigger>
            <TooltipContent
                side="bottom"
                align="start"
                className="max-w-72 font-normal"
            >
                {text}
            </TooltipContent>
        </Tooltip>
    </TooltipProvider>
)

export type HistoryRow = {
    key: string
    periodId?: number | undefined
    since: string | null
    monthly_usd: string
    vat_percent: string
}

// Ijara tarixi: asosiy summa + «shu oydan» o'zgarishlar, har biri keyingisigacha amal qiladi
export const rentHistory = (rent: VehicleRent): HistoryRow[] => [
    {
        key: "base",
        since: rent.since,
        monthly_usd: rent.monthly_usd,
        vat_percent: rent.vat_percent,
    },
    ...[...(rent.periods ?? [])]
        .sort((a, b) => a.since.localeCompare(b.since))
        .map((p) => ({
            key: `p${p.id}`,
            periodId: p.id,
            since: p.since,
            monthly_usd: p.monthly_usd,
            vat_percent: p.vat_percent,
        })),
]
