import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"
import type { TruckStatusFilter } from "./types"
import { TRUCK_STATUS_FILTERS } from "./types"

export const TRUCK_STATUS_LABELS: Record<TruckStatusFilter, string> = {
    all: "page.truck_status_all",
    loaded: "page.truck_status_loaded",
    empty: "page.truck_status_empty",
    jobless: "page.truck_status_jobless",
    garage: "page.truck_status_garage",
    repair: "page.truck_status_repair",
}

export const TRUCK_STATUS_DOTS: Record<TruckStatusFilter, string | null> = {
    all: null,
    loaded: "bg-emerald-500",
    empty: "bg-sky-500",
    jobless: "bg-rose-500",
    garage: "bg-violet-500",
    repair: "bg-orange-500",
}

export function TruckStatusFilterBar({
    value,
    onChange,
    counts,
    className,
    extra,
}: {
    value: TruckStatusFilter
    onChange: (next: TruckStatusFilter) => void
    counts: Record<TruckStatusFilter, number>
    className?: string | undefined
    extra?: ReactNode | undefined
}) {
    const { t } = useTranslation()
    return (
        <div
            role="tablist"
            aria-label={t("page.truck_status_all")}
            className={cn(
                "flex items-center gap-0.5 rounded-lg border bg-background/90 p-0.5 shadow-md backdrop-blur",
                className,
            )}
        >
            {TRUCK_STATUS_FILTERS.map((key) => {
                const active = value === key
                const dot = TRUCK_STATUS_DOTS[key]
                return (
                    <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChange(key)}
                        className={cn(
                            "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition",
                            active
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "text-muted-foreground hover:bg-accent hover:text-foreground",
                        )}
                    >
                        {dot && <span aria-hidden className={cn("h-2 w-2 rounded-full", dot)} />}
                        <span>{t(TRUCK_STATUS_LABELS[key])}</span>
                        <span
                            className={cn(
                                "rounded px-1.5 font-mono text-xs font-semibold tabular-nums",
                                active ? "bg-primary-foreground/20" : "bg-muted",
                            )}
                        >
                            {counts[key]}
                        </span>
                    </button>
                )
            })}
            {extra && (
                <>
                    <span aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-border" />
                    {extra}
                </>
            )}
        </div>
    )
}

export type ConnectionFilter = "all" | "online" | "offline"

export const CONNECTION_FILTERS: ConnectionFilter[] = ["offline"]

export const CONNECTION_LABELS: Record<ConnectionFilter, string> = {
    all: "page.truck_status_all",
    online: "status.online",
    offline: "status.offline",
}

export const CONNECTION_DOTS: Record<ConnectionFilter, string | null> = {
    all: null,
    online: "bg-emerald-500",
    offline: "bg-muted-foreground/60",
}

export function NoGpsFilterButton({
    active,
    count,
    onToggle,
}: {
    active: boolean
    count: number
    onToggle: () => void
}) {
    const { t } = useTranslation()
    return (
        <button
            type="button"
            role="tab"
            aria-selected={active}
            onClick={onToggle}
            className={cn(
                "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition",
                active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
        >
            <span aria-hidden className="h-2 w-2 rounded-full border border-dashed border-current" />
            <span>{t("mon.gps_list.no_gps")}</span>
            <span
                className={cn(
                    "rounded px-1.5 font-mono text-xs font-semibold tabular-nums",
                    active ? "bg-primary-foreground/20" : "bg-muted",
                )}
            >
                {count}
            </span>
        </button>
    )
}

export function ConnectionFilterBar({
    value,
    onChange,
    counts,
    className,
    bare = false,
}: {
    value: ConnectionFilter
    onChange: (next: ConnectionFilter) => void
    counts: Record<ConnectionFilter, number>
    className?: string | undefined
    bare?: boolean | undefined
}) {
    const { t } = useTranslation()
    return (
        <div
            role="tablist"
            aria-label={t("status.online")}
            className={cn(
                bare
                    ? "flex items-center gap-0.5"
                    : "flex items-center gap-0.5 rounded-lg border bg-background/90 p-0.5 shadow-md backdrop-blur",
                className,
            )}
        >
            {CONNECTION_FILTERS.map((key) => {
                const active = value === key
                const dot = CONNECTION_DOTS[key]
                return (
                    <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChange(active ? "all" : key)}
                        className={cn(
                            "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition",
                            active
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "text-muted-foreground hover:bg-accent hover:text-foreground",
                        )}
                    >
                        {dot && <span aria-hidden className={cn("h-2 w-2 rounded-full", dot)} />}
                        <span>{t(CONNECTION_LABELS[key])}</span>
                        <span
                            className={cn(
                                "rounded px-1.5 font-mono text-xs font-semibold tabular-nums",
                                active ? "bg-primary-foreground/20" : "bg-muted",
                            )}
                        >
                            {counts[key]}
                        </span>
                    </button>
                )
            })}
        </div>
    )
}
