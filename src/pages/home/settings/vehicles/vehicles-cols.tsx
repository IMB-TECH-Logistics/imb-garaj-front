import { NoteButton } from "@/components/custom/note-button"
import { Badge } from "@/components/ui/badge"
import { VEHICLES } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { formatDate } from "@/lib/format-date"
import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import type { VehicleDetailType } from '@/types/vehicle'

const FUEL_KEYS: Record<string, string> = {
    methane: "settings.vehicles.fuel_methane",
    diesel: "settings.vehicles.fuel_diesel",
}

const STATUS_COLORS: Record<number, string> = {
    1: "bg-green-500/10 text-green-700 border-transparent",
    2: "bg-gray-500/10 text-gray-600 border-transparent",
    3: "bg-orange-500/10 text-orange-700 border-transparent",
}

const DriverCell = ({ name }: { name: string | null }) => (
    <span className="block truncate whitespace-nowrap" title={name || undefined}>
        {name || "-"}
    </span>
)

const StatusCell = ({ status }: { status: number }) => {
    const { t } = useTranslation()
    const labels: Record<number, string> = {
        1: t("table.status_loaded"),
        2: t("table.status_empty"),
        3: t("table.status_repair"),
    }
    return (
        <Badge variant="outline" className={STATUS_COLORS[status] || ""}>
            {labels[status] || "-"}
        </Badge>
    )
}

export const useColumnsVehiclesTable = () => {
    const { t } = useTranslation()
    const canEdit = useHasAction("settings_vehicles_control")
    return useMemo<ColumnDef<VehicleDetailType>[]>(
        () => [
            {
                accessorKey: "truck_number",
                header: t("form.vehicle_number"),
                enableSorting: true,
            },
            {
                accessorKey: "truck_model_name",
                header: t("form.truck_model"),
                enableSorting: true,
                cell: ({ row }) => row.original.truck_model_name || "-",
            },
            {
                accessorKey: "truck_type_name",
                header: t("form.vehicle_type"),
                enableSorting: true,
                cell: ({ row }) => row.original.truck_type_name || "-",
            },
            {
                accessorKey: "driver_name",
                header: t("form.driver"),
                enableSorting: true,
                size: 200,
                cell: ({ row }) => <DriverCell name={row.original.driver_name} />,
            },
            {
                accessorKey: "fuel",
                header: t("form.fuel_type"),
                enableSorting: true,
                cell: ({ row }) =>
                    FUEL_KEYS[row.original.fuel] ?
                        t(FUEL_KEYS[row.original.fuel]!)
                    :   "-",
            },
            {
                accessorKey: "status",
                header: t("table.status"),
                enableSorting: true,
                cell: ({ row }) => <StatusCell status={row.original.status} />,
            },
            {
                accessorKey: "year",
                header: t("form.year"),
                enableSorting: true,
                cell: ({ row }) => row.original.year || "-",
            },
            {
                accessorKey: "consumption",
                header: `${t("table.fuel_consumption_col")} (${t("settings.vehicles.per_100km")})`,
                enableSorting: true,
                cell: ({ row }) => {
                    const value = row.original.consumption
                    if (value === null || value === undefined) return "-"
                    const unit =
                        row.original.fuel === "diesel" ?
                            t("settings.vehicles.unit_l")
                        :   t("settings.petrol.unit_m3")
                    return `${Number(value)} ${unit}`
                },
            },
            {
                accessorKey: "owner_name",
                header: t("form.owner"),
                enableSorting: true,
            },
            {
                accessorKey: "registered_date",
                header: t("form.registration_date"),
                enableSorting: true,
                cell: ({ row }) =>
                    row.original.registered_date ?
                        formatDate(row.original.registered_date)
                    :   "-",
            },
            {
                id: "note",
                header: t("note.column"),
                enableSorting: false,
                size: 60,
                cell: ({ row }) => (
                    <NoteButton
                        value={row.original.note}
                        url={`${VEHICLES}/${row.original.id}`}
                        payload={(note) => ({ note })}
                        refetchPrefix={VEHICLES}
                        canEdit={canEdit}
                        title={`${t("note.truck")} · ${row.original.truck_number}`}
                    />
                ),
            },
        ],
        [t, canEdit],
    )
}

export const useColumnsTrailersTable = () => {
    const { t } = useTranslation()
    const canEdit = useHasAction("settings_vehicles_control")
    return useMemo<ColumnDef<VehicleDetailType>[]>(
        () => [
            {
                accessorKey: "trailer_number",
                header: t("form.trailer_number"),
                enableSorting: true,
            },
            {
                accessorKey: "trailer_type_name",
                header: t("form.trailer_type"),
                enableSorting: true,
                cell: ({ row }) => row.original.trailer_type_name || "-",
            },
            {
                accessorKey: "trailer_capacity_tons",
                header: t("form.trailer_capacity_tons"),
                enableSorting: false,
                cell: ({ row }) =>
                    row.original.trailer_capacity_tons != null ?
                        `${Number(row.original.trailer_capacity_tons)} t`
                    :   "-",
            },
            {
                accessorKey: "driver_name",
                header: t("form.driver"),
                enableSorting: true,
                size: 200,
                cell: ({ row }) => <DriverCell name={row.original.driver_name} />,
            },
            {
                accessorKey: "status",
                header: t("table.status"),
                enableSorting: true,
                cell: ({ row }) => <StatusCell status={row.original.status} />,
            },
            {
                accessorKey: "owner_name",
                header: t("form.owner"),
                enableSorting: true,
            },
            {
                accessorKey: "registered_date",
                header: t("form.registration_date"),
                enableSorting: true,
                cell: ({ row }) =>
                    row.original.registered_date ?
                        formatDate(row.original.registered_date)
                    :   "-",
            },
            {
                id: "trailer_note",
                header: t("note.column"),
                enableSorting: false,
                size: 60,
                cell: ({ row }) => (
                    <NoteButton
                        value={row.original.trailer_note}
                        url={`${VEHICLES}/${row.original.id}`}
                        payload={(trailer_note) => ({ trailer_note })}
                        refetchPrefix={VEHICLES}
                        canEdit={canEdit}
                        title={`${t("note.trailer")} · ${row.original.trailer_number}`}
                    />
                ),
            },
        ],
        [t, canEdit],
    )
}
