import {
    ColumnFiltersState,
    RowSelectionState,
    SortingState,
    VisibilityState,
} from "@tanstack/react-table"
import * as React from "react"
import { PAGE_KEY, PAGE_SIZE_KEY } from "@/constants/default"
import { useHasAction } from "@/constants/useUser"
import { useTenantColumns } from "@/components/custom/tenant-column"
import { useNavigate, useSearch } from "@tanstack/react-router"
import type { DataTableProps } from "./datatable-types"
import { type UrlSearch } from "@/lib/router-search"

type BaseProps<TData> = Pick<
    DataTableProps<TData>,
    "data" | "columns" | "manualSorting" | "actionPermissions" | "controlledRowSelection" | "paginationProps"
>

/** DataTable holati: sahifalash parametrlari, state'lar, URL qidiruv va asosiy ustunlar (hook tartibi saqlangan). */
export function useDataTableBase<TData>({
    data,
    columns,
    manualSorting = false,
    actionPermissions,
    controlledRowSelection,
    paginationProps,
}: BaseProps<TData>) {
    const {
        paramName = PAGE_KEY,
        pageSizeParamName = PAGE_SIZE_KEY,
        totalPages,
        PageSize,
    } = paginationProps || {}
    const [sorting, setSorting] = React.useState<SortingState>([])
    const [rowSelection, setRowSelection] = React.useState<RowSelectionState>(
        controlledRowSelection ?? {},
    )

    const hasActionPermission = useHasAction(actionPermissions ?? [])
    const canUseActions = !actionPermissions || hasActionPermission

    const [columnFilters, setColumnFilters] =
        React.useState<ColumnFiltersState>([])
    const [columnVisibility, setColumnVisibility] =
        React.useState<VisibilityState>({})
    const search = useSearch({ from: "/_main" }) as UrlSearch
    const navigate = useNavigate()
    const urlSorting: SortingState =
        manualSorting && search.ordering ?
            [
                {
                    id: String(search.ordering).replace(/^-/, ""),
                    desc: String(search.ordering).startsWith("-"),
                },
            ]
        :   []

    const baseColumns = useTenantColumns(columns, data)

    return {
        paramName,
        pageSizeParamName,
        totalPages,
        PageSize,
        sorting,
        setSorting,
        rowSelection,
        setRowSelection,
        canUseActions,
        columnFilters,
        setColumnFilters,
        columnVisibility,
        setColumnVisibility,
        search,
        navigate,
        urlSorting,
        baseColumns,
    }
}
