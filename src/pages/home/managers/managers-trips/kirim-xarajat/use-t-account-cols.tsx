import { Badge } from "@/components/ui/badge"
import { MANAGERS_TRIPS, SETTINGS_PETROL_STATIONS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { formatDateTime } from "@/lib/format-date"
import { cn } from "@/lib/utils"
import { useGlobalStore } from "@/store/global-store"
import { formatQuantity } from "@/pages/home/settings/petrol-stations/cashflow-cols"
import type { ListResponse } from "@/types/others"
import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import MoveItemButton from "../move-item-button"
import { ADVANCE_ACTION, RowMarks } from "../row-extras"
import { ReceiptCell } from "./columns"
import { ClosePreview } from "./use-close-preview"
import { FinanceRow, formatAmount } from "./types"

export function useTAccountCols({ isKassaV2, tripId, closePreview, locked }: { isKassaV2: boolean; tripId?: number | undefined; closePreview: ClosePreview | undefined; locked: boolean }) {
    const { t } = useTranslation()
    const moliyaTrip = useGlobalStore.getState().getData(`${MANAGERS_TRIPS}-moliya`) as { fuel_type?: string | undefined; vehicle_fuel?: string | undefined; driver?: number | undefined } | undefined
    const fuelKind = String(moliyaTrip?.fuel_type ?? moliyaTrip?.vehicle_fuel ?? "").toLowerCase()
    const fuelUnit = fuelKind.includes("methane") || fuelKind.includes("metan") ? "m³" : t("trips.units.liter")
    const { data: stationsData } = useGet<ListResponse<{ id: number; fuel_type?: string | null | undefined }>>(
        SETTINGS_PETROL_STATIONS,
        { params: { page_size: 10000 } },
    )
    const stationUnit = useMemo(() => {
        const m = new Map<number, string>()
        for (const st of stationsData?.results ?? []) {
            if (st.fuel_type === "methane") m.set(st.id, "m³")
            else if (st.fuel_type === "diesel") m.set(st.id, t("trips.units.liter"))
        }
        return m
    }, [stationsData, t])
    const mixedCols = useMemo<ColumnDef<FinanceRow>[]>(
        () => [
            {
                header: t("form.amount_total"),
                accessorKey: "amount",
                cell: ({ row }) => {
                    const out = row.original.action === -1
                    return (
                        <span className={cn("font-medium whitespace-nowrap", out ? "text-red-500" : "text-green-600")}>
                            {out ? "- " : "+ "}{formatAmount(row.original)}
                        </span>
                    )
                },
            },
            {
                header: t("trips.kclose.what_for"),
                accessorKey: "category_name",
                cell: ({ row }) => {
                    const r = row.original
                    const name = r.category_name || (r.action === ADVANCE_ACTION ? (r.comment?.toLowerCase().includes("qo'shimcha") ? t("trips.kirim.extra_money") : t("trips.kclose.advance")) : "—")
                    // Yoqilg'ida miqdor ham ko'rinsin: «Yoqilg'i (211 m³)»
                    if (r.category_code === "fuel" && r.quantity && Number(r.quantity) > 0) {
                        const unit = (r.petrol_station != null && stationUnit.get(r.petrol_station)) || fuelUnit
                        return `${name} (${formatQuantity(r.quantity, unit)})`
                    }
                    return name
                },
            },
            {
                header: t("trips.kclose.trip"),
                id: "route",
                cell: ({ row }) => row.original.order ? `${row.original.loading_name ?? ""} → ${row.original.unloading_name ?? ""}` : "—",
            },
            { header: t("form.comment"), accessorKey: "comment", cell: ({ row }) => <span className="text-muted-foreground">{row.original.comment || "—"}</span> },
            { header: t("form.payment_type"), accessorKey: "payment_type_name", cell: ({ row }) => row.original.payment_type_name || (row.original.category_code === "salary" ? t("trips.kirim.cash") : "—") },
            {
                header: t("trips.kirim.receipt"),
                id: "receipt",
                cell: ({ row }) => <ReceiptCell row={row.original} />,
            },
            {
                header: t("form.date"),
                accessorKey: "created",
                cell: ({ row }) => (
                    <div className="flex items-center gap-2 whitespace-nowrap">
                        {formatDateTime(row.original.created)}
                        {row.original.return_id ?
                            <Badge variant={row.original.return_status === 20 ? "default" : row.original.return_status === -10 ? "destructive" : "orange"} className="w-fit whitespace-nowrap">
                                {row.original.return_status === 20 ? t("trips.row.returned") : row.original.return_status === -10 ? t("trips.row.rejected") : t("trips.row.awaiting_cashier")}
                            </Badge>
                        :   <RowMarks row={row.original} />}
                        {isKassaV2 && !row.original.return_id && <MoveItemButton tripId={tripId} kind="cashflow" id={row.original.id} locked={!closePreview || locked} />}
                    </div>
                ),
            },
        ],
        [t, isKassaV2, tripId, closePreview, locked, stationUnit, fuelUnit],
    )
    const zapravkaCols = useMemo<ColumnDef<FinanceRow>[]>(
        () => [
            mixedCols[0]!,
            {
                header: t("settings.petrol.station"),
                accessorKey: "petrol_station_name",
                cell: ({ row }) => row.original.petrol_station_name || "—",
            },
            {
                header: t("form.quantity"),
                accessorKey: "quantity",
                cell: ({ row }) =>
                    row.original.quantity ?
                        <span className="font-medium whitespace-nowrap tabular-nums">
                            {formatQuantity(row.original.quantity, (row.original.petrol_station != null && stationUnit.get(row.original.petrol_station)) || fuelUnit)}
                        </span>
                    :   "—",
            },
            ...mixedCols.slice(1),
        ],
        [mixedCols, fuelUnit, stationUnit, t],
    )
    return { moliyaTrip, fuelUnit, mixedCols, zapravkaCols }
}
