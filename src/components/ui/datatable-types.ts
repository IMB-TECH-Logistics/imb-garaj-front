import type * as React from "react"
import type { ColumnDef, Row, RowSelectionState } from "@tanstack/react-table"
import type { PaginationProps } from "@/types/others"

export interface DataTableProps<TData> {
    data: TData[] | undefined
    columns: ColumnDef<TData>[]
    loading?: boolean
    className?: string
    deleteSelecteds?: (val: number[]) => void
    onRightClick?: (val: TData) => void
    selecteds_count?: boolean
    selecteds_row?: boolean
    onRowClick?: (data: TData) => void
    disabled?: boolean
    rowColor?: (data: TData) => string
    isRowLocked?: (data: TData) => boolean
    actionsDisabled?: boolean
    actionsDisabledTitle?: string
    rowEditDisabledTitle?: (data: TData) => string | undefined
    paginationProps?: PaginationProps
    cursorPagination?: {
        next: string | null | undefined
        previous: string | null | undefined
        disabed?: boolean
        changePageSize?: boolean
        pageSizeParamName?: string
        paramName?: string
    }
    limitOffsetPagination?: {
        next: string | null | undefined
        previous: string | null | undefined
        disabed?: boolean
        changePageSize?: boolean
        pageSizeParamName?: string
        paramName?: string
    }
    viewAll?: boolean
    head?: React.ReactNode
    viewCount?: number | boolean | undefined
    sortable?: boolean
    manualSorting?: boolean
    stickyHeader?: boolean
    stickyActions?: boolean
    stickyFirstColumn?: boolean
    numeration?: boolean
    wrapperClassName?: string
    actionMenuMode?: boolean
    onEdit?: (data: Row<TData>) => void
    onDelete?: (data: Row<TData>) => void
    onUndo?: (data: Row<TData>) => void
    onView?: (data: Row<TData>) => void
    onRedo?: (data: Row<TData>) => void
    onFinished?: (data: Row<TData>) => void
    rowAction?: (data: TData) => React.ReactNode
    tableWrapperClassName?: string
    skeletonRowCount?: number
    onSelectedRowsChange?: (rows: TData[]) => void
    actionPermissions?: string[]
    height?: string
    clearSelectionTrigger?: unknown
    controlledRowSelection?: RowSelectionState
    onAllSelectedChange?: (allSelected: boolean) => void
}
