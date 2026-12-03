import { format } from "date-fns"
import { formatMoney } from "@/lib/format-money"
import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { type PendingProposal, ProposalBadge } from "./proposal"

export type SelectableItem = { id: number; name: string }

export type DirectionPrice = {
    id: number
    price: string | number
    valid_from: string
    created?: string | undefined
    changed_by?: number | null | undefined
    changed_by_name?: string | null | undefined
}

export type DirectionRow = {
    id: number
    distributor_id?: number | null | undefined
    distributor_name?: string | null | undefined
    distributor_code?: string | null | undefined
    distributor_district?: string | null | undefined
    owner?: number | undefined
    owner_name: string
    owner_code: string
    load?: number | undefined
    load_name: string
    unload?: number | undefined
    unload_name: string
    load_place?: string | null | undefined
    unload_place?: string | null | undefined
    load_city_name?: string | null | undefined
    unload_city_name?: string | null | undefined
    load_place_display?: string | null | undefined
    unload_place_display?: string | null | undefined
    cargo_type?: number | undefined
    cargo_type_name: string
    payment_type?: number | undefined
    payment_type_name: string
    current_price: DirectionPrice | null
    no_price?: boolean | undefined
    pending_proposal?: PendingProposal | null | undefined
    pending_proposals?: PendingProposal[] | undefined
    prices?: DirectionPrice[] | undefined
    driver_salary_amount?: string | null | undefined
    driver_salary_valid_from?: string | null | undefined
    driver_salary_history?: DriverSalaryHistoryItem[] | undefined
}

export type DriverSalaryHistoryItem = {
    id: number
    amount: string
    valid_from: string
    created?: string | undefined
    changed_by_full_name?: string | null | undefined
}

export const formatDate = (s?: string | null) => {
    if (!s) return "—"
    const d = new Date(s)
    if (isNaN(d.getTime())) return s
    return format(d, "dd/MM/yyyy")
}


export const useDirectionColumns = () => {
    const { t } = useTranslation()
    return useMemo<ColumnDef<DirectionRow>[]>(
        () => [
            { accessorKey: "owner_code", header: t("form.company_code"), enableSorting: true, size: 100 },
            { accessorKey: "load_city_name", header: t("form.load_region"), enableSorting: true, cell: ({ row }) => row.original.load_city_name || row.original.load_name || "—" },
            { id: "load_place_sort", accessorKey: "load_place_display", header: t("form.load_place"), enableSorting: true, cell: ({ row }) => row.original.load_place_display ? <div className="max-w-[240px] truncate" title={row.original.load_place_display}>{row.original.load_place_display}</div> : "—" },
            { accessorKey: "unload_city_name", header: t("form.unload_region"), enableSorting: true, cell: ({ row }) => row.original.unload_city_name || row.original.unload_name || "—" },
            { id: "unload_place_sort", accessorKey: "unload_place_display", header: t("form.unload_place"), enableSorting: true, cell: ({ row }) => row.original.unload_place_display ? <div className="max-w-[240px] truncate" title={row.original.unload_place_display}>{row.original.unload_place_display}</div> : "—" },
            {
                accessorKey: "distributor_name",
                header: t("form.distributor"),
                enableSorting: true,
                cell: ({ row }) => row.original.distributor_name ? (
                    <div className="min-w-[160px] max-w-[240px] truncate" title={row.original.distributor_name}>{row.original.distributor_name}</div>
                ) : "—",
            },
            { accessorKey: "owner_name", header: t("form.cargo_owner"), enableSorting: true },
            { accessorKey: "cargo_type_name", header: t("form.cargo_type"), enableSorting: true, cell: ({ row }) => <span className="whitespace-nowrap">{row.original.cargo_type_name || "—"}</span> },
            { accessorKey: "payment_type_name", header: t("form.payment_type"), enableSorting: true },
            {
                id: "price_amount",
                accessorKey: "current_price",
                header: t("form.amount"),
                enableSorting: true,
                cell: ({ row }) => (
                    <div className="flex items-center justify-between gap-3">
                        {row.original.no_price ||
                        row.original.current_price?.price == null ? (
                            <span className="whitespace-nowrap font-medium text-destructive">
                                {t("form.no_price")}
                            </span>
                        ) : (
                            <span className="whitespace-nowrap">
                                {formatMoney(
                                    Number(row.original.current_price.price),
                                )}
                            </span>
                        )}
                        {row.original.pending_proposal && (
                            <ProposalBadge
                                directionId={row.original.id}
                                proposal={row.original.pending_proposal}
                                count={row.original.pending_proposals?.length ?? 1}
                                currentPrice={row.original.no_price ? null : row.original.current_price?.price}
                            />
                        )}
                    </div>
                ),
            },
        ],
        [t],
    )
}
