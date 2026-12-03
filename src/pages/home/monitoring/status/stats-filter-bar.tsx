import { Skeleton } from "@/components/ui/skeleton"
import Spinner from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { format, parseISO } from "date-fns"
import type { TFunction } from "i18next"

type Props = {
    t: TFunction
    selected: number[]
    trucks: { id: number; truck_number: string }[]
    isLoading: boolean
    ordersCount: number
    syncedAt: string | null | undefined
    onToggle: (id: number) => void
    onClear: () => void
}

export function StatsFilterBar({ t, selected, trucks, isLoading, ordersCount, syncedAt, onToggle, onClear }: Props) {
    return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("monitoring_stats.vehicle")}>
        <span className="mr-1 text-xs text-muted-foreground">{t("monitoring_stats.vehicle")}:</span>
        <button
            type="button"
            onClick={() => onClear()}
            className={cn(
                "h-8 rounded-full border px-3 text-xs font-semibold transition",
                !selected.length ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
            )}
        >
            {t("monitoring_stats.all")}
        </button>
        {isLoading &&
            Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-8 w-24 rounded-full" />)}
        {trucks.map((v) => (
            <button
                key={v.id}
                type="button"
                aria-pressed={selected.includes(v.id)}
                onClick={() => onToggle(v.id)}
                className={cn(
                    "h-8 rounded-full border px-3 font-mono text-xs font-bold tracking-wider transition",
                    selected.includes(v.id) ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
                )}
            >
                {v.truck_number}
            </button>
        ))}
        {isLoading ? (
            <span className="ml-auto inline-flex items-center gap-2 text-[11px] text-muted-foreground">
                <Spinner size="sm" />
                {t("monitoring_stats.loading")}
            </span>
        ) : (
            <span className="ml-auto text-[11px] text-muted-foreground">{t("monitoring_stats.orders_count", { count: ordersCount })}</span>
        )}
        {syncedAt && (
            <span className="text-[11px] text-muted-foreground">
                {t("monitoring_stats.synced", { time: format(parseISO(syncedAt), "dd/MM HH:mm") })}
            </span>
        )}
    </div>
    )
}
