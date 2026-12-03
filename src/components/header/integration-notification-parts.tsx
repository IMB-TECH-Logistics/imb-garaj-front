import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { WhLowStock } from "@/pages/home/ombor/types"
import type { ManagerOrders } from "@/types/managers"
import { useNavigate } from "@tanstack/react-router"
import { format } from "date-fns"
import { ArrowRight, Boxes, Check, Package, TriangleAlert } from "lucide-react"
import { useTranslation } from "react-i18next"

type OrderRowProps = {
    order: ManagerOrders
    isApproving: boolean
    canApprove: boolean
    onApprove: (id: number) => void
}

export function IntegrationOrderRow({ order, isApproving, canApprove, onApprove }: OrderRowProps) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const isDraft = order.trip_confirmed === false
    return (
                <div
                    key={order.id}
                    className={`flex items-start gap-1 pr-2 transition-colors ${isApproving ? "opacity-40" : "hover:bg-muted/50"}`}
                >
                    <button
                        type="button"
                        className="flex-1 text-left px-4 py-3 flex items-start justify-between gap-2 min-w-0"
                        onClick={() => {
                            if (order.trip == null) return
                            navigate({
                                to: "/manager-trips/manager-reys/$id",
                                params: { id: String(order.trip) },
                            })
                        }}
                    >
                        <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                                {order.loading_name} → {order.unloading_name}
                            </p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                                {isDraft ? (
                                    <Badge variant="outline" className="text-[10px] py-0 px-1.5 border-orange-300 text-orange-600">
                                        {t("ui.integration.unconfirmed")}
                                    </Badge>
                                ) : (
                                    <Badge variant="outline" className="text-[10px] py-0 px-1.5 border-green-300 text-green-600">
                                        {t("ui.integration.confirmed")}
                                    </Badge>
                                )}
                                {order.truck_number && (
                                    <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                                        {order.truck_number}
                                    </Badge>
                                )}
                                {order.logistics_distributor_code && (
                                    <span className="text-xs text-muted-foreground">
                                        {order.logistics_distributor_code}
                                    </span>
                                )}
                                {order.pending_time && (
                                    <span className="text-xs text-muted-foreground">
                                        {format(new Date(order.pending_time), "dd/MM HH:mm")}
                                    </span>
                                )}
                            </div>
                        </div>
                        <ArrowRight size={14} className="mt-0.5 text-muted-foreground shrink-0" />
                    </button>
                    {isDraft ? (
                        canApprove && (
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={isApproving}
                            className="mt-2 h-7 px-2 text-xs text-green-600 hover:bg-green-100 hover:text-green-700 shrink-0"
                            onClick={(e) => {
                                e.stopPropagation()
                                if (!isApproving) onApprove(order.id)
                            }}
                        >
                            {t("actions.confirm")}
                        </Button>
                        )
                    ) : (
                        <span className="mt-3 p-1 text-green-500 shrink-0" title={t("ui.integration.confirmed")}>
                            <Check size={15} />
                        </span>
                    )}
                </div>
    )
}

type LowStockProps = {
    lowItems: WhLowStock[]
    hasControl: boolean
    onClose: () => void
}

export function LowStockSection({ lowItems, hasControl, onClose }: LowStockProps) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    return (
    <div className="border-t border-border">
        <div className="px-4 pt-3 pb-1 text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <Boxes size={14} className="text-primary" />
            {t("wh.low_stock.title")}
        </div>
        <div className="max-h-64 overflow-y-auto p-1">
            {lowItems.length === 0 ?
                <p className="text-sm text-muted-foreground text-center py-6">
                    {t("wh.low_stock.ok")}
                </p>
            :   lowItems.map((item) => {
                    const left = Number(item.qty_left)
                    return (
                        <div
                            key={item.id}
                            className="flex items-center gap-3 rounded-sm px-2 py-2 hover:bg-muted/50"
                        >
                            <div
                                className={`size-8 rounded-md grid place-items-center shrink-0 ${left > 0 ? "bg-red-500/10 text-red-500" : "bg-secondary text-muted-foreground"}`}
                            >
                                {left > 0 ?
                                    <TriangleAlert size={16} />
                                :   <Package size={16} />}
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="text-sm font-medium truncate">
                                    {item.name}
                                </div>
                                <div
                                    className={`text-xs tabular-nums ${left > 0 ? "text-red-600" : "text-muted-foreground"}`}
                                >
                                    {t("wh.low_stock.row", {
                                        left,
                                        min: Number(item.min_quantity),
                                        unit: item.unit_name,
                                    })}
                                    {left > 0 ? "" : ` · ${t("wh.low_stock.empty")}`}
                                </div>
                            </div>
                            {hasControl && (
                                <button
                                    type="button"
                                    className="text-xs font-medium text-primary hover:underline whitespace-nowrap"
                                    onClick={() => {
                                        onClose()
                                        navigate({
                                            to: "/ombor",
                                            search: { receipt: 1 },
                                        })
                                    }}
                                >
                                    {t("wh.low_stock.receipt")}
                                </button>
                            )}
                        </div>
                    )
                })
            }
        </div>
    </div>
    )
}
