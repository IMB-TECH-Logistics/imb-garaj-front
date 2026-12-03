import { ImageIcon, TriangleAlert } from "lucide-react"
import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { PaymentType } from "./payment-fields"
import { useGet } from "@/hooks/useGet"
import { SETTINTS_PAYMENT_TYPE } from "@/constants/api-endpoints"
import { OrderPointButton, type PointSide } from "./order-point"
import type { ListResponse } from '@/types/others'
import type { ManagerOrders } from '@/types/managers'
import { formatDay, formatDuration, formatMinutes, formatMoment, isEmptyRow, isGarajOrTamirActivity, parkingOf, startOf } from "./cols-helpers"
import { activityCell, distanceCell, externalIdCell, extraPayCell, fuelCell, gpsCell, paymentTypeCell, statusCell, type ColumnsOpts } from "./cols-cells"


export const useColumnsManagersOrders = (opts?: ColumnsOpts) => {
    const { t } = useTranslation()
    const canEditPoints = !!opts?.canEditPoints
    const placeCell = (order: ManagerOrders, side: PointSide, name: string | null, located?: boolean | null) => {
        const r = order
        const editable = canEditPoints && !r.__leg && !r.__idle && order.activity === 1
        if (!editable && located !== false) return <div>{name || "-"}</div>
        return (
            <div className="flex items-center gap-1.5">
                <span>{name || "-"}</span>
                {editable ? (
                    <OrderPointButton
                        orderId={order.id}
                        side={side}
                        lat={side === "load" ? order.load_lat : order.unload_lat}
                        lng={side === "load" ? order.load_lng : order.unload_lng}
                        located={located !== false}
                    />
                ) : (
                    <span title={t("trips.reys_cols.no_location")}>
                        <TriangleAlert size={14} className="shrink-0 text-red-600" />
                    </span>
                )}
            </div>
        )
    }
    const { data: paymentTypesData } = useGet<ListResponse<PaymentType>>(
        SETTINTS_PAYMENT_TYPE,
        { params: { page_size: 1000000 } },
    )
    return useMemo<ColumnDef<ManagerOrders>[]>(
        () => {
            const paymentTypeNames = new Map(
                (paymentTypesData?.results ?? []).map((p) => [p.id, p.name]),
            )
            return [
            {
                accessorKey: "date",
                header: t("table.created_at"),
                enableSorting: true,
                cell: ({ row }) => <span className="whitespace-nowrap">{formatDay(row.original.ordered_at ?? row.original.loading_time ?? row.original.date)}</span>,
            },
            {
                accessorKey: "activity_display",
                header: t("form.trip_type"),
                enableSorting: false,
                cell: ({ row }) => activityCell(row.original, t),
            },
            {
                accessorKey: "loading_name",
                header: t("form.loading_location"),
                enableSorting: true,
                cell: ({ row }) => {
                    if (isGarajOrTamirActivity(row.original?.activity)) {
                        return <span className="text-muted-foreground">—</span>
                    }
                    return placeCell(row.original, "load", row.original.loading_name, row.original.loading_located)
                },
            },
            {
                accessorKey: "unloading_name",
                header: t("form.unloading_location"),
                enableSorting: true,
                cell: ({ row }) => {
                    if (isGarajOrTamirActivity(row.original?.activity)) {
                        return <span className="text-muted-foreground">—</span>
                    }
                    return placeCell(row.original, "unload", row.original.unloading_name, row.original.unloading_located)
                },
            },
            {
                accessorKey: "status",
                header: t("trips.reys_cols.trip_status"),
                enableSorting: true,
                cell: ({ row }) => statusCell(row.original, t),
            },
            {
                id: "payment_type",
                header: t("form.payment_type"),
                size: 130,
                cell: ({ row }) => paymentTypeCell(row.original, t, paymentTypeNames),
            },
            {
                accessorKey: "external_id",
                header: t("table.cargo_id"),
                size: 120,
                cell: ({ row }) => externalIdCell(row.original, t),
            },
            {
                accessorKey: "logistics_distributor_code",
                header: t("form.company_code"),
                size: 110,
                cell: ({ row }) => row.original.logistics_distributor_code || <span className="text-muted-foreground">—</span>,
            },
            {
                accessorKey: "cargo_type_name",
                header: t("trips.reys_cols.product_type"),
                enableSorting: true,
                cell: ({ row }) => {
                    const isEmptyRun = !!row.original.__leg || row.original.type === 2
                    return (
                        <span className="whitespace-nowrap">
                            {isEmptyRun ? t("trips.managers.no_cargo") : row.original.cargo_type_name || "—"}
                        </span>
                    )
                },
            },
            {
                accessorKey: "pending_time",
                header: t("table.start_time"),
                size: 150,
                cell: ({ row }) => <span className="whitespace-nowrap">{formatMoment(startOf(row.original))}</span>,
            },
            {
                accessorKey: "completed_time",
                header: t("table.end_time"),
                size: 150,
                cell: ({ row }) => <span className="whitespace-nowrap">{formatMoment(row.original.completed_time)}</span>,
            },
            {
                id: "duration",
                header: t("table.duration"),
                size: 130,
                cell: ({ row }) => (
                    <span className="whitespace-nowrap">
                        {formatDuration(startOf(row.original), row.original.completed_time)}
                    </span>
                ),
            },
            {
                id: "distance",
                header: t("form.distance"),
                size: 90,
                cell: ({ row }) => distanceCell(row.original, t),
            },
            {
                id: "fuel",
                header: t("trips.reys_cols.fuel"),
                size: 100,
                cell: ({ row }) => fuelCell(row.original, t),
            },
            {
                accessorKey: "loading_time",
                header: t("trips.reys_cols.to_loading"),
                size: 120,
                cell: ({ row }) =>
                    isEmptyRow(row.original) ? "-" : <span className="whitespace-nowrap">{formatDuration(row.original.loading_time, row.original.in_transit_time)}</span>,
            },
            {
                accessorKey: "in_transit_time",
                header: t("trips.reys_cols.to_road"),
                size: 120,
                cell: ({ row }) =>
                    isEmptyRow(row.original) ? (
                        <span className="whitespace-nowrap">
                            {formatDuration(startOf(row.original), row.original.completed_time, parkingOf(row.original))}
                        </span>
                    ) : (
                        <span className="whitespace-nowrap">{formatDuration(row.original.in_transit_time, row.original.unloading_time, row.original.parking_minutes ?? 0)}</span>
                    ),
            },
            {
                accessorKey: "parking_minutes",
                header: t("trips.reys_cols.parking"),
                size: 120,
                cell: ({ row }) => {
                    const minutes = parkingOf(row.original)
                    return <span className="whitespace-nowrap">{minutes ? formatMinutes(minutes) : "-"}</span>
                },
            },
            {
                accessorKey: "unloading_time",
                header: t("trips.reys_cols.to_unloading"),
                size: 120,
                cell: ({ row }) =>
                    isEmptyRow(row.original) ? "-" : <span className="whitespace-nowrap">{formatDuration(row.original.unloading_time, row.original.completed_time)}</span>,
            },
            {
                id: "empty_leg_pay",
                header: t("trips.reys_cols.extra_pay"),
                size: 150,
                cell: ({ row }) => extraPayCell(row.original, t, opts),
            },
            {
                id: "images",
                header: t("table.image_col"),
                size: 60,
                cell: ({ row }) => {
                    const images = row.original?.images
                    if (!images?.length) return <span className="text-muted-foreground">—</span>
                    return (
                        <button
                            type="button"
                            className="flex items-center gap-1 text-primary hover:text-primary/80 transition-colors"
                            onClick={(e) => {
                                e.stopPropagation()
                                opts?.onImageClick?.(images)
                            }}
                        >
                            <ImageIcon size={16} />
                            <span className="text-xs">{images.length}</span>
                        </button>
                    )
                },
            },
            {
                id: "gps",
                header: "GPS",
                size: 60,
                cell: ({ row }) => gpsCell(row.original, t, opts),
            },
            ]
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps -- opts har renderda yangi obyekt; ishlatiladigan maydonlari alohida sanab o'tilgan, placeCell faqat canEditPoints/t ga bog'liq (ikkalasi bor)
        [opts?.onImageClick, opts?.onLegPay, opts?.onExtraPay, opts?.locked, opts?.vehicleId, canEditPoints, t, paymentTypesData],
    )
}
