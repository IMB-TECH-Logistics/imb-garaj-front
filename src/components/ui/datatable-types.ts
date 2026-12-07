import type * as React from "react"
import type { ColumnDef, Row, RowSelectionState } from "@tanstack/react-table"
import type { PaginationProps } from "@/types/others"

export interface DataTableProps<TData> {
    data: TData[] | undefined
    columns: ColumnDef<TData>[]
    loading?: boolean | undefined
    className?: string | undefined
    deleteSelecteds?: ((val: number[]) => void) | undefined
    onRightClick?: ((val: TData) => void) | undefined
    selecteds_count?: boolean | undefined
    selecteds_row?: boolean | undefined
    onRowClick?: ((data: TData) => void) | undefined
    disabled?: boolean | undefined
    rowColor?: ((data: TData) => string) | undefined
    isRowLocked?: ((data: TData) => boolean) | undefined
    actionsDisabled?: boolean | undefined
    actionsDisabledTitle?: string | undefined
    rowEditDisabledTitle?: ((data: TData) => string | undefined) | undefined
    paginationProps?: PaginationProps | undefined
    cursorPagination?: {
        next: string | null | undefined
        previous: string | null | undefined
        disabed?: boolean | undefined
        changePageSize?: boolean | undefined
        pageSizeParamName?: string | undefined
        paramName?: string | undefined
    } | undefined
    limitOffsetPagination?: {
        next: string | null | undefined
        previous: string | null | undefined
        disabed?: boolean | undefined
        changePageSize?: boolean | undefined
        pageSizeParamName?: string | undefined
        paramName?: string | undefined
    } | undefined
    viewAll?: boolean | undefined
    head?: React.ReactNode | undefined
    viewCount?: number | boolean | undefined
    sortable?: boolean | undefined
    manualSorting?: boolean | undefined
    stickyHeader?: boolean | undefined
    stickyActions?: boolean | undefined
    stickyFirstColumn?: boolean | undefined
    numeration?: boolean | undefined
    wrapperClassName?: string | undefined
    actionMenuMode?: boolean | undefined
    onEdit?: ((data: Row<TData>) => void) | undefined
    onDelete?: ((data: Row<TData>) => void) | undefined
    onUndo?: ((data: Row<TData>) => void) | undefined
    onView?: ((data: Row<TData>) => void) | undefined
    onRedo?: ((data: Row<TData>) => void) | undefined
    onFinished?: ((data: Row<TData>) => void) | undefined
    rowAction?: ((data: TData) => React.ReactNode) | undefined
    tableWrapperClassName?: string | undefined
    skeletonRowCount?: number | undefined
    onSelectedRowsChange?: ((rows: TData[]) => void) | undefined
    actionPermissions?: string[] | undefined
    height?: string | undefined
    clearSelectionTrigger?: unknown
    controlledRowSelection?: RowSelectionState | undefined
    onAllSelectedChange?: ((allSelected: boolean) => void) | undefined
    /** Jadval oxiridagi qo'shimcha qator(lar), masalan «Jami» — TableRow'lar */
    footer?: React.ReactNode | undefined
}
