import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { formatMoney } from "@/lib/format-money"
import { DollarSign, Fuel, Wallet } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatQuantity } from "./cashflow-cols"
import type { FuelType } from "./cols"

export type PetrolStats = {
    total_balance: number
    total_top_ups: number
    total_outcomes: number
    total_liters: number
    total_gas: number
    station_count: number
}

export const StatCard = ({
    icon,
    tone,
    label,
    value,
    valueClass,
}: {
    icon: React.ReactNode
    tone: string
    label: string
    value: React.ReactNode
    valueClass?: string | undefined
}) => (
    <Card className="h-full">
        <CardContent className="p-4 h-full flex items-center gap-3">
            <div className={cn("w-10 h-10 rounded-full flex items-center justify-center shrink-0", tone)}>
                {icon}
            </div>
            <div className="min-w-0">
                <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
                <div className={cn("text-xl font-semibold tabular-nums truncate", valueClass)}>{value}</div>
            </div>
        </CardContent>
    </Card>
)

export const PetrolStatsGrid = ({ stats, isMixed, fuel }: { stats?: PetrolStats | undefined; isMixed: boolean; fuel: FuelType }) => {
    const { t } = useTranslation()
    return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 my-4">
                <StatCard
                    icon={<Fuel size={20} />}
                    tone="bg-amber-500/10 text-amber-600"
                    label={t("settings.petrol.fuel_received")}
                    value={
                        isMixed ?
                            `${formatQuantity(Number(stats?.total_gas ?? 0), "m3")} · ${formatQuantity(Number(stats?.total_liters ?? 0), "liter")}`
                        : fuel === "diesel" ?
                            formatQuantity(Number(stats?.total_liters ?? 0), "liter")
                        :   formatQuantity(Number(stats?.total_gas ?? 0), "m3")
                    }
                    valueClass="text-amber-600"
                />
                <StatCard
                    icon={<DollarSign size={20} />}
                    tone="bg-amber-500/10 text-amber-600"
                    label={t("form.amount_total")}
                    value={<>{formatMoney(Number(stats?.total_outcomes ?? 0))}</>}
                    valueClass="text-amber-600"
                />
                <StatCard
                    icon={<Wallet size={20} />}
                    tone="bg-primary/10 text-primary"
                    label={t("settings.petrol.station_balance")}
                    value={<>{formatMoney(Number(stats?.total_balance ?? 0))}</>}
                    valueClass={cn(
                        Number(stats?.total_balance ?? 0) < 0 && "text-rose-600",
                        Number(stats?.total_balance ?? 0) > 0 && "text-emerald-600",
                    )}
                />
            </div>
    )
}
