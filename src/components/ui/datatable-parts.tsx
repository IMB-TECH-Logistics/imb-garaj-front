import type { Row, Table as ReactTable } from "@tanstack/react-table"
import { cn } from "@/lib/utils"
import CursorPagination from "../as-params/cursor-pagination"
import LimitOffsetPagination from "../as-params/limit-offset-pagination"
import ParamPagination from "../as-params/pagination"
import TableActions from "../custom/table-actions"
import type { DataTableProps } from "./datatable-types"

type RowActionsProps<TData> = Pick<
    DataTableProps<TData>,
    "rowAction" | "actionMenuMode" | "actionsDisabled" | "actionsDisabledTitle" | "rowEditDisabledTitle" | "onDelete" | "onEdit" | "onUndo" | "onView" | "onRedo" | "onFinished"
> & { row: Row<TData> }

export function DataTableRowActions<TData>({
    row,
    rowAction,
    actionMenuMode,
    actionsDisabled,
    actionsDisabledTitle,
    rowEditDisabledTitle,
    onDelete,
    onEdit,
    onUndo,
    onView,
    onRedo,
    onFinished,
}: RowActionsProps<TData>) {
    return (
            <div className="flex items-center justify-end gap-2 pr-2">
                {rowAction?.(row.original)}
                <TableActions
                    menuMode={actionMenuMode}
                    disabled={actionsDisabled}
                    disabledTitle={actionsDisabledTitle}
                    editDisabledTitle={rowEditDisabledTitle?.(row.original)}
                    onDelete={
                        onDelete ? () => onDelete?.(row) : undefined
                    }
                    onEdit={
                        onEdit ? () => onEdit?.(row) : undefined
                    }
                    onUndo={
                        onUndo ? () => onUndo?.(row) : undefined
                    }
                    onView={
                        onView ? () => onView?.(row) : undefined
                    }
                    onRedo={
                        onRedo ? () => onRedo?.(row) : undefined
                    }
                    onFinished={
                        onFinished ?
                            () => onFinished?.(row)
                        :   undefined
                    }
                />
            </div>
    )
}

type SelectedCountProps<TData> = Pick<DataTableProps<TData>, "deleteSelecteds"> & { table: ReactTable<TData> }

export function DataTableSelectedCount<TData>({ table, deleteSelecteds }: SelectedCountProps<TData>) {
    return (
        <div className="flex flex-col gap-2 sm:flex-row items-end sm:items-center sm:justify-between pb-2">
            <p
                className={cn(
                    "flex-1 text-sm text-muted-foreground",
                    !deleteSelecteds && "text-end",
                )}
            >
                {table.getFilteredRowModel().rows?.length} {"dan"}{" "}
                {table.getFilteredSelectedRowModel().rows?.length}{" "}
                {"ta"}
                {"qator tanlandi"}.
            </p>
            <div></div>
        </div>
    )
}

type PaginationProps<TData> = Pick<DataTableProps<TData>, "paginationProps" | "cursorPagination" | "limitOffsetPagination"> & {
    table: ReactTable<TData>
    disabled?: boolean | undefined
    loading?: boolean | undefined
}

export function DataTablePagination<TData>({ table, disabled, loading, paginationProps, cursorPagination, limitOffsetPagination }: PaginationProps<TData>) {
    const { totalPages } = paginationProps || {}
    return (
        <div className="pt-4 mx-auto w-full relative flex justify-center">
            {totalPages ?
                <ParamPagination
                    disabled={disabled || loading}
                    {...paginationProps}
                />
            : cursorPagination ?
                <CursorPagination
                    {...cursorPagination}
                    disabled={disabled || loading}
                />
            : limitOffsetPagination ?
                <LimitOffsetPagination
                    {...limitOffsetPagination}
                    disabled={disabled || loading}
                />
            :   <ParamPagination
                    disabled={disabled || loading}
                    {...paginationProps}
                    totalPages={table.getPageCount() || 1}
                    PageSize={table.getState().pagination.pageSize}
                />
            }
        </div>
    )
}
