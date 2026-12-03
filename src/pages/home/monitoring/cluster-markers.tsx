import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"
import type { MarkerCluster } from "./marker-clusters"
import type { LiveMarker } from "./route-map"

export const CLUSTER_TONE_COLORS = {
    loaded: "#10b981",
    empty: "#0ea5e9",
    jobless: "#f43f5e",
    garage: "#8b5cf6",
    repair: "#f97316",
} as const

export function clusterRing(members: LiveMarker[]) {
    const counts = { loaded: 0, empty: 0, jobless: 0, garage: 0, repair: 0 }
    members.forEach((m) => {
        counts[m.tone ?? "loaded"] += 1
    })
    let from = 0
    const stops = (Object.keys(counts) as (keyof typeof counts)[])
        .filter((k) => counts[k] > 0)
        .map((k) => {
            const to = from + (counts[k] / members.length) * 360
            const stop = `${CLUSTER_TONE_COLORS[k]} ${from}deg ${to}deg`
            from = to
            return stop
        })
    return `conic-gradient(${stops.join(", ")})`
}

export function ClusterBubble({ cluster, onClick }: { cluster: MarkerCluster; onClick?: (() => void) | undefined }) {
    const count = cluster.members.length
    const size = count >= 50 ? 32 : count >= 10 ? 28 : 24
    const offline = cluster.members.every((m) => m.stale)
    const { t } = useTranslation()
    return (
        <button
            type="button"
            onClick={onClick}
            title={t("mon.markers.vehicles_count", { count })}
            className={cn(
                "grid place-items-center rounded-full p-[3px] shadow-md shadow-slate-900/30 transition will-change-transform hover:scale-110",
                offline && "opacity-70",
            )}
            style={{ width: size, height: size, background: clusterRing(cluster.members) }}
        >
            <span className="grid h-full w-full place-items-center rounded-full bg-white text-[11px] font-bold tabular-nums text-slate-900 dark:bg-slate-900 dark:text-white">
                {count}
            </span>
        </button>
    )
}

export function ClusterMarker({
    cluster,
    spread,
    onZoom,
}: {
    cluster: MarkerCluster
    spread: boolean
    onZoom: () => void
}) {
    const { t } = useTranslation()
    if (spread) return <ClusterBubble cluster={cluster} onClick={onZoom} />
    return (
        <Popover>
            <PopoverTrigger asChild>
                <div>
                    <ClusterBubble cluster={cluster} />
                </div>
            </PopoverTrigger>
            <PopoverContent side="top" className="w-64 p-1">
                <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                    {t("mon.markers.vehicles_here", { count: cluster.members.length })}
                </div>
                <div className="max-h-72 overflow-y-auto">
                    {cluster.members.map((m) => (
                        <button
                            key={m.id}
                            type="button"
                            onClick={m.onClick}
                            className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                        >
                            <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ background: CLUSTER_TONE_COLORS[m.tone ?? "loaded"] }}
                            />
                            <span className="truncate font-medium">{m.label}</span>
                            {m.sub && m.sub !== m.label && (
                                <span className="ml-auto truncate font-mono text-xs text-muted-foreground">{m.sub}</span>
                            )}
                            {m.stale && <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-slate-400" />}
                        </button>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    )
}
