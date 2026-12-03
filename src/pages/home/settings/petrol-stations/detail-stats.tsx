import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { formatMoney } from "@/lib/format-money"
import { DollarSign, Fuel, Wallet } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatQuantity } from "./cashflow-cols"

export type StationStats = {
    balance: number
    total_top_ups: number
    total_outcomes: number
    total_liters: number
    total_gas: number
    top_up_count: number
    expense_count: number
}

export const StationStatsCards = ({ stats }: { stats?: StationStats | undefined }) => {
    const { t } = useTranslation()
    return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <Card className="h-full">
                    <CardContent className="p-4 h-full flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                            <Fuel size={20} />
                        </div>
                        <div className="min-w-0">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">
                                {t("settings.petrol.fuel_received")}
                            </div>
                            <div className="text-xl font-semibold tabular-nums truncate text-amber-600">
                                {formatQuantity(Number(stats?.total_liters ?? 0), "liter")}
                                {" · "}
                                {formatQuantity(Number(stats?.total_gas ?? 0), "m3")}
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="h-full">
                    <CardContent className="p-4 h-full flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                            <DollarSign size={20} />
                        </div>
                        <div className="min-w-0">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">
                                {t("form.amount_total")}
                            </div>
                            <div className="text-xl font-semibold tabular-nums truncate text-amber-600">
                                {formatMoney(
                                    Number(stats?.total_outcomes ?? 0),
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="h-full">
                    <CardContent className="p-4 h-full flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <Wallet size={20} />
                        </div>
                        <div className="min-w-0">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">
                                {t("settings.petrol.station_balance")}
                            </div>
                            <div
                                className={cn(
                                    "text-xl font-semibold tabular-nums truncate",
                                    Number(stats?.balance ?? 0) < 0 && "text-rose-600",
                                    Number(stats?.balance ?? 0) > 0 && "text-emerald-600",
                                )}
                            >
                                {formatMoney(Number(stats?.balance ?? 0))}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
    )
}
