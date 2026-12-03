import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { TFunction } from "i18next"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

export function formatStaleness(seconds: number | null, t: TFunction): string {
    if (seconds == null) return "—"
    if (seconds < 60) return t("mon.staleness.seconds", { s: seconds })
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return t("mon.staleness.minutes", { m: minutes })
    const hours = Math.floor(minutes / 60)
    return t("mon.staleness.hours_minutes", { h: hours, m: minutes % 60 })
}

export const STALE_THRESHOLD_SECONDS = 5 * 60

type DimensionRowProps = {
    primary: ReactNode
    secondary?: ReactNode | undefined
    metaRight?: ReactNode | undefined
    secondsSince: number | null
    active?: boolean | undefined
    onClick?: (() => void) | undefined
    index?: number | undefined
    badge?: ReactNode | undefined
    action?: ReactNode | undefined
}

export function DimensionRow({
    primary,
    secondary,
    metaRight,
    secondsSince,
    active,
    onClick,
    index = 0,
    badge,
    action,
}: DimensionRowProps) {
    const { t } = useTranslation()
    const stale =
        secondsSince == null || secondsSince > STALE_THRESHOLD_SECONDS

    return (
        <li
            style={{ animationDelay: `${index * 35}ms` }}
            className="flex items-stretch gap-1 opacity-0 animate-[slide-in_320ms_cubic-bezier(.2,.7,.2,1)_forwards]"
        >
            <button
                type="button"
                onClick={onClick}
                className={cn(
                    "group relative flex w-full min-w-0 flex-col gap-0.5 overflow-hidden rounded-lg border bg-card py-2 pl-3.5 pr-3 text-left transition",
                    "hover:border-primary/40 hover:bg-accent/40",
                    active
                        ? "border-primary/60 ring-1 ring-primary/20"
                        : "border-border/70",
                )}
            >
                <span
                    aria-hidden
                    className={cn(
                        "absolute inset-y-0 left-0 w-[3px]",
                        stale ? "bg-slate-400/70" : "bg-emerald-500",
                    )}
                />

                <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-sm font-semibold tracking-tight">
                            {primary}
                        </span>
                        {badge}
                    </span>
                    <span
                        className={cn(
                            "shrink-0 font-mono text-[10px] uppercase tracking-wider tabular-nums",
                            stale
                                ? "text-muted-foreground"
                                : "text-emerald-600 dark:text-emerald-400",
                        )}
                    >
                        {formatStaleness(secondsSince, t)}
                    </span>
                </div>

                {(secondary || metaRight) && (
                    <div className="flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
                        <span className="flex min-w-0 items-center gap-3">
                            {secondary}
                        </span>
                        {metaRight && (
                            <span className="shrink-0">{metaRight}</span>
                        )}
                    </div>
                )}
            </button>
            {action}
        </li>
    )
}

export function DimensionListSkeleton({ rows = 5 }: { rows?: number | undefined }) {
    return (
        <div className="flex flex-col gap-2">
            {Array.from({ length: rows }).map((_, i) => (
                <Skeleton key={i} className="h-[52px] w-full rounded-lg" />
            ))}
        </div>
    )
}

export function DimensionEmpty({
    title,
    hint,
}: {
    title: string
    hint?: string | undefined
}) {
    return (
        <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-muted/60">
                <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
            </div>
            <p className="text-sm text-muted-foreground">{title}</p>
            {hint && (
                <p className="text-[11px] text-muted-foreground">{hint}</p>
            )}
        </div>
    )
}
