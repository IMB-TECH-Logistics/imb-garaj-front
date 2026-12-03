import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { MONITORING_GPS_DEVICES, MONITORING_GPS_LINK, MONITORING_GPS_LIVE, VEHICLES } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useConfirm } from "@/hooks/useConfirm"
import { usePost } from "@/hooks/usePost"
import { cn } from "@/lib/utils"
import { useQueryClient } from "@tanstack/react-query"
import { format, isToday, parseISO } from "date-fns"
import { Clock, Unlink } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { DimensionEmpty, DimensionListSkeleton } from "./dimension-row"
import { orderStatusMeta } from "./order-card"
import type { GpsLiveVehicle, VehicleOrderBadge } from "./types"
import { LinkDeviceModal, LinkGpsIconButton } from "./link-device-modal"

export { TruckStatusFilterBar, NoGpsFilterButton, ConnectionFilterBar } from "./gps-list-filters"
export type { ConnectionFilter } from "./gps-list-filters"
type Props = {
    items: GpsLiveVehicle[]
    orders?: Record<number, VehicleOrderBadge> | undefined
    loading?: boolean | undefined
    unavailable?: boolean | undefined
    activeImei?: string | null | undefined
    onSelect?: ((item: GpsLiveVehicle) => void) | undefined
    unlinked?: UnlinkedVehicle[] | undefined
}

export type UnlinkedVehicle = { id: number; truck_number: string; driver_name: string | null }

export function UnlinkedVehicles({ items }: { items: UnlinkedVehicle[] }) {
    const { t } = useTranslation()
    if (items.length === 0) return null
    return (
        <div className="mt-3 flex flex-col gap-1.5">
            <LinkDeviceModal />
            <div className="flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("mon.gps_list.no_gps")}
                <span className="rounded bg-muted px-1.5 font-mono text-[11px] tabular-nums">{items.length}</span>
            </div>
            <ul className="flex flex-col gap-1">
                {items.map((v) => (
                    <li
                        key={v.id}
                        className="relative flex items-center justify-between gap-2 overflow-hidden rounded-md border border-dashed border-border/70 py-1.5 pl-3 pr-1"
                    >
                        <span aria-hidden className="absolute inset-y-0 left-0 w-[3px]" style={{ backgroundColor: "hsl(var(--muted-foreground) / 0.4)" }} />
                        <span className="flex min-w-0 flex-col items-start opacity-70">
                            <span className="shrink-0 font-mono text-sm font-bold tracking-wide">{v.truck_number}</span>
                            {v.driver_name && (
                                <span className="w-full min-w-0 truncate text-xs text-muted-foreground">{v.driver_name}</span>
                            )}
                        </span>
                        <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-muted-foreground">
                            {t("mon.gps_list.no_gps")}
                            <LinkGpsIconButton vehicle={v} />
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    )
}

export default function GpsList({ items, orders, loading, unavailable, activeImei, onSelect, unlinked = [] }: Props) {
    const { t } = useTranslation()
    const confirm = useConfirm()
    const queryClient = useQueryClient()
    const { mutate, isPending } = usePost()
    const hasControl = useHasAction("monitoring_control")

    const unlink = async (item: GpsLiveVehicle) => {
        const ok = await confirm({
            title: t("messages.confirm_unlink_device", {
                vehicle: item.vehicle_number,
            }),
        })
        if (!ok) return
        mutate(
            MONITORING_GPS_LINK,
            { vehicle: item.vehicle, imei: "" },
            {
                onSuccess: () => {
                    toast.success(t("toast.device_unlinked"))
                    queryClient.invalidateQueries({ queryKey: [VEHICLES] })
                    queryClient.invalidateQueries({
                        queryKey: [MONITORING_GPS_DEVICES],
                    })
                    queryClient.invalidateQueries({
                        queryKey: [MONITORING_GPS_LIVE],
                    })
                },
            },
        )
    }

    if (loading && items.length === 0) {
        return <DimensionListSkeleton />
    }
    if (unavailable && items.length === 0) {
        return (
            <DimensionEmpty
                title={t("mon.link.gps_unavailable")}
                hint={t("mon.gps_list.unavailable_hint")}
            />
        )
    }
    if (!loading && items.length === 0) {
        return (
            <DimensionEmpty
                title={t("mon.gps_list.empty_title")}
                hint={t("mon.gps_list.empty_hint")}
            />
        )
    }

    return (
        <>
        {unavailable && (
            <p className="mb-2 rounded-md border border-orange-500/40 bg-orange-500/10 px-3 py-2 text-xs text-orange-600 dark:text-orange-400">
                {t("mon.gps_list.unavailable_banner")}
            </p>
        )}
        <TooltipProvider delayDuration={150}>
        <ul className="flex flex-col gap-1.5">
            {items.map((item, i) => {
                const order = item.vehicle != null ? orders?.[item.vehicle] : undefined
                const meta = order ? orderStatusMeta(order.garage_status) : null
                const color = meta?.color ?? "hsl(var(--muted-foreground) / 0.4)"
                const active = item.imei === activeImei
                const stale = item.last_update && !isToday(parseISO(item.last_update))
                return (
                    <li
                        key={item.imei}
                        style={{ animationDelay: `${i * 35}ms` }}
                        className="relative min-w-0 opacity-0 animate-[slide-in_320ms_cubic-bezier(.2,.7,.2,1)_forwards]"
                    >
                        <button
                            type="button"
                            onClick={() => onSelect?.(item)}
                            className={cn(
                                "relative grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5 overflow-hidden rounded-md border bg-card py-1.5 pl-3 pr-2 text-left transition",
                                "hover:border-primary/40 hover:bg-accent/40",
                                active ? "border-primary/60 ring-1 ring-primary/20" : "border-border/70",
                            )}
                        >
                            <span aria-hidden className="absolute inset-y-0 left-0 w-[3px]" style={{ backgroundColor: color }} />

                            <span className={cn("flex min-w-0 items-center gap-2", item.vehicle && hasControl && "pr-6")}>
                                <span className="shrink-0 whitespace-nowrap font-mono text-[13px] font-bold leading-5">
                                    {item.vehicle_number || item.tracker_name || item.imei}
                                </span>
                                <span className="ml-2 min-w-0 flex-1 truncate text-left text-[11px] text-muted-foreground tabular-nums">
                                    {order ? (
                                        <>
                                            <span className="font-medium text-foreground">
                                                {order.from && order.to ? `${order.from} → ${order.to}` : t("monitoring_stats.unknown_route")}
                                            </span>
                                        </>
                                    ) : (
                                        t("mon.gps_list.no_order")
                                    )}
                                </span>
                                {meta && (
                                    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold" style={{ color: meta.color }}>
                                        <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                                        {meta.labelKey ? t(meta.labelKey) : "—"}
                                    </span>
                                )}
                            </span>

                            <span className="flex min-w-0 items-center gap-2 text-[11px] leading-4 text-muted-foreground tabular-nums">
                                <span className="min-w-0 truncate text-xs">{item.driver_name || "—"}</span>
                                <span className={cn("ml-auto inline-flex shrink-0 items-center gap-1", stale && "text-destructive")}>
                                    <Clock className="h-3 w-3 shrink-0" />
                                    {item.last_update ? format(parseISO(item.last_update), "dd/MM HH:mm") : "—"}
                                </span>
                            </span>
                        </button>
                        {item.vehicle && hasControl ? (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        disabled={isPending}
                                        aria-label={t("actions.unlink_gps")}
                                        onClick={() => unlink(item)}
                                        className="absolute right-1 top-1 z-10 h-6 w-6 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                    >
                                        <Unlink className="h-3.5 w-3.5" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="left">{t("actions.unlink_gps")}</TooltipContent>
                            </Tooltip>
                        ) : null}
                    </li>
                )
            })}
        </ul>
        <UnlinkedVehicles items={unlinked} />
        </TooltipProvider>
        </>
    )
}
