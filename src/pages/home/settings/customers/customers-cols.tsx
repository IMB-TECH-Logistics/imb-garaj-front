import CoordinatesCell from "@/components/custom/coordinates-cell"
import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import type { CustomersType } from '@/types/settings'

export const useColumnsCustomersTable = () => {
    const { t } = useTranslation()
    return useMemo<ColumnDef<CustomersType>[]>(
        () => [
            {
                accessorKey: "code",
                header: t("form.company_code"),
                size: 80,
                enableSorting: true,
                cell: ({ row }) => (
                    <span>{row.original.code || "—"}</span>
                ),
            },
            {
                accessorKey: "name",
                header: t("form.company_name"),
                enableSorting: true,
                cell: ({ row }) => (
                    <div className="min-w-[180px] w-[220px] truncate">
                        {row.original.name || "-"}
                    </div>
                ),
            },
            {
                accessorKey: "percent",
                header: t("form.client_percent"),
                size: 80,
                enableSorting: false,
                cell: ({ row }) => (
                    <span>
                        {row.original.percent != null && row.original.percent !== ""
                            ? `${Number(row.original.percent)}%`
                            : "—"}
                    </span>
                ),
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
