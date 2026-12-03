import type { DataTableProps } from "./datatable-types"
import { useDataTableBase } from "./datatable-state"
import { useOrderedColumns } from "./datatable-columns"
import { useDataTableInstance } from "./datatable-instance"

/** Holat + ustunlar + react-table nusxasi (hook chaqiruv tartibi asl DataTable bilan bir xil). */
export function useDataTable<TData>(props: DataTableProps<TData>) {
    const base = useDataTableBase<TData>(props)
    const { paramName, totalPages, canUseActions, search, baseColumns } = base
    const orderedColumns = useOrderedColumns(baseColumns, canUseActions, props)
    const table = useDataTableInstance<TData>(props, base, orderedColumns)

    return { table, search, paramName, totalPages }
}
