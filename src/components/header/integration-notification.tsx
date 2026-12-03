import { IntegrationOrderRow, LowStockSection } from "./integration-notification-parts"
import { AlertsList } from "@/components/alerts/alerts-list"
import { ResolveAlertDialog } from "@/components/alerts/resolve-alert-dialog"
import type { AlertItem } from "@/components/alerts/types"
import { useAlertCounts } from "@/components/alerts/use-alert-counts"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
    MANAGERS_ORDERS,
    MANAGERS_ORDERS_INTEGRATION_COUNT,
    WAREHOUSE_LOW_STOCK,
} from "@/constants/api-endpoints"
import { useHasAction, useWarehouseOwner } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { usePost } from "@/hooks/usePost"
import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { WhLowStock } from "@/pages/home/ombor/types"
import { Bell } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import type { ListResponse } from '@/types/others'
import type { ManagerOrders } from '@/types/managers'

export function IntegrationNotification() {
    const { t } = useTranslation()
    const canSeeWarehouse = useHasAction(["warehouse_view", "warehouse_control"])
    const isOwner = useWarehouseOwner() && canSeeWarehouse
    const hasControl = useHasAction("warehouse_control")
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const [approvingId, setApprovingId] = useState<number | null>(null)
    const [open, setOpen] = useState(false)
    const canApprove = useHasAction("manager_vehicles_control")
    const canIntegration = useHasAction("manager_vehicles_view")
    const { canSee: canAlerts, total: alertsTotal } = useAlertCounts()
    const [tab, setTab] = useState<"open" | "resolved">("open")
    const [resolving, setResolving] = useState<AlertItem | null>(null)

    const { data: countData, isError } = useGet<{ count: number }>(
        MANAGERS_ORDERS_INTEGRATION_COUNT,
        { enabled: canIntegration, options: { refetchInterval: 30_000, staleTime: 25_000 } },
    )

    const count = countData?.count ?? 0

    const { data: lowStock } = useGet<{ count: number; results: WhLowStock[] }>(
        WAREHOUSE_LOW_STOCK,
        {
            enabled: isOwner,
            options: { refetchInterval: 45_000, staleTime: 40_000 },
        },
    )
    const lowItems = isOwner ? (lowStock?.results ?? []) : []
    const total = count + alertsTotal + lowItems.length

    const { data: ordersData, isLoading, isError: ordersError } = useGet<ListResponse<ManagerOrders>>(
        MANAGERS_ORDERS,
        {
            enabled: canIntegration,
            params: { is_integration: "true", trip_confirmed: "false", page_size: 100, ordering: "-id" },
        },
    )

    const { mutate: approve } = usePost({})

    const orders = ordersData?.results ?? []

    const handleOpenChange = (val: boolean) => {
        setOpen(val)
    }

    const handleOpenTrip = (alert: AlertItem) => {
        setOpen(false)
        navigate({
            to: "/manager-trips/$id",
            params: { id: String(alert.vehicle.id) },
            search: {
                name: alert.vehicle.truck_number,
                create_trip: 1,
                ...(alert.driver ? { driver: alert.driver.id } : {}),
            },
        } as never)
    }

    const handleResolve = (alert: AlertItem) => {
        setOpen(false)
        setResolving(alert)
    }

    const handleApprove = (id: number) => {
        setApprovingId(id)
        approve(
            `${MANAGERS_ORDERS}/${id}/approve`,
            {},
            {
                onSuccess: () => {
                    toast.success(t("ui.integration.approved_toast"))
                    queryClient.invalidateQueries({ queryKey: [MANAGERS_ORDERS] })
                    queryClient.invalidateQueries({ queryKey: [MANAGERS_ORDERS_INTEGRATION_COUNT] })
                },
                onError: () => {
                    toast.error(t("ui.integration.approve_error"))
                },
                onSettled: () => {
                    setApprovingId(null)
                },
            },
        )
    }

    if (canIntegration && (isError || ordersError)) {
        return (
            <Button variant="default" size="icon" className="relative size-9 shrink-0" aria-label={t("ui.integration.title")} disabled>
                <Bell size={18} />
                <span className="absolute -top-1 -right-1 bg-orange-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1 leading-none">
                    !
                </span>
            </Button>
        )
    }

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <Button variant="default" size="icon" className="relative size-9 shrink-0" aria-label={t("ui.integration.title")}>
                    <Bell size={18} />
                    {total > 0 && (
                        <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1 leading-none">
                            {total > 99 ? "99+" : total}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-96 max-w-[calc(100vw-1.5rem)] p-0">
                <div className="px-4 py-3 border-b border-border space-y-2">
                    <p className="text-sm font-semibold">{t("alerts.bell_title")}</p>
                    {canAlerts && (
                        <Tabs value={tab} onValueChange={(value) => setTab(value as "open" | "resolved")}>
                            <TabsList className="h-8 w-full">
                                <TabsTrigger value="open" className="flex-1 py-1">
                                    {t("alerts.tab_open")}
                                    {alertsTotal > 0 && ` (${alertsTotal})`}
                                </TabsTrigger>
                                <TabsTrigger value="resolved" className="flex-1 py-1">
                                    {t("alerts.tab_resolved")}
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                    )}
                    {canIntegration && tab === "open" && (
                        <p className="text-xs text-muted-foreground">
                            {t("ui.integration.unconfirmed_count", { count })}
                        </p>
                    )}
                </div>
                <div className="max-h-[65vh] overflow-y-auto">
                    {canAlerts && (
                        <AlertsList status={tab} onOpenTrip={handleOpenTrip} onResolve={handleResolve} />
                    )}
                    {canIntegration && tab === "open" && (
                        <>
                        <div className="divide-y divide-border">
                            {isLoading ? (
                                <p className="text-sm text-muted-foreground text-center py-6">{t("messages.loading")}</p>
                            ) : orders.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-6">{t("ui.integration.no_trips")}</p>
                            ) : orders.map((order) => (
                                <IntegrationOrderRow
                                    key={order.id}
                                    order={order}
                                    isApproving={approvingId === order.id}
                                    canApprove={canApprove}
                                    onApprove={handleApprove}
                                />
                            ))}
                        </div>
                        {orders.length > 0 && (
                            <div className="border-t border-border p-1">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="w-full text-xs text-primary"
                                    onClick={() => {
                                        setOpen(false)
                                        navigate({
                                            to: "/manager-trips/manager-reys/$id",
                                            params: { id: "all" },
                                            search: { is_integration: "true", trip_confirmed: "false" },
                                        } as never)
                                    }}
                                >
                                    {t("reys_bulk.view_all")}
                                </Button>
                            </div>
                        )}
                        </>
                    )}
                </div>
                {isOwner && tab === "open" && (
                    <LowStockSection lowItems={lowItems} hasControl={hasControl} onClose={() => setOpen(false)} />
                )}
            </PopoverContent>
            <ResolveAlertDialog alert={resolving} onClose={() => setResolving(null)} />
        </Popover>
    )
}
