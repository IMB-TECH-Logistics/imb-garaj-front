import CoordinatesCell from "@/components/custom/coordinates-cell"
import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import type { DistributorType } from '@/types/settings'

export const useColumnsDistributorsTable = () => {
    const { t } = useTranslation()
    return useMemo<ColumnDef<DistributorType>[]>(
        () => [
            {
                accessorKey: "name",
                header: t("form.name"),
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="min-w-[200px]">{row.original.name || "-"}</div>
                ),
            },
            {
                accessorKey: "district_name",
                header: t("form.district"),
                enableSorting: false,
                cell: ({ row }) => row.original.district_name || "-",
            },
            {
                accessorKey: "code",
                header: t("form.code"),
                enableSorting: false,
                cell: ({ row }) => row.original.code || "-",
            },
            {
                id: "coordinates",
                header: t("coordinates.title"),
                enableSorting: false,
                cell: ({ row }) => (
                    <CoordinatesCell lat={row.original.lat} lng={row.original.lng} radius={row.original.radius_m} />
                ),
            },
        ],
        [t],
    )
}
