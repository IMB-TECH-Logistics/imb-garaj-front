import {
    Table,
    TableFooter,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import EmptyBox from "../custom/empty-box"
import type { DataTableProps } from "./datatable-types"
import { DataTableSkeleton } from "./datatable-skeleton"
import { DataTableHeader } from "./datatable-header"
import { DataTableSelectedCount, DataTablePagination } from "./datatable-parts"
import { DataTableBody } from "./datatable-body"
import { useDataTable } from "./datatable-hook"

export function DataTable<TData>({
    data,
    columns,
    loading,
    className = "min-w-[1100px]",
    deleteSelecteds,
    onRightClick,
    selecteds_count,
    selecteds_row,
    onRowClick,
    disabled,
    rowColor,
    isRowLocked,
    actionsDisabled,
    actionsDisabledTitle,
    rowEditDisabledTitle,
    paginationProps,
    cursorPagination,
    limitOffsetPagination,
    viewAll,
    head,
    numeration = false,
    footer,
    manualSorting = false,
    stickyHeader = true,
    stickyActions = true,
    stickyFirstColumn = true,
    wrapperClassName,
    actionMenuMode,
    onEdit,
    onDelete,
    onUndo,
    onView,
    onFinished,
    onRedo,
    rowAction,
    tableWrapperClassName,
    onSelectedRowsChange,
    skeletonRowCount = 15,
    height,
    actionPermissions,
    clearSelectionTrigger,
    controlledRowSelection,
    onAllSelectedChange,
}: DataTableProps<TData>) {
    const { table, search, paramName, totalPages } = useDataTable<TData>({
        data, columns, manualSorting, actionPermissions, controlledRowSelection, paginationProps,
        actionMenuMode, onDelete, onEdit, onUndo, onView, onRedo, onFinished, rowAction, isRowLocked,
        actionsDisabled, actionsDisabledTitle, rowEditDisabledTitle, cursorPagination,
        limitOffsetPagination, viewAll, onSelectedRowsChange, clearSelectionTrigger, onAllSelectedChange,
    })

    const SELECT_W = 32
    const NUM_W = 40
    const numLeft = selecteds_row ? SELECT_W : 0
    const firstColLeft = numLeft + (numeration ? NUM_W : 0)

    return (
        <div
            className={cn("w-full   p-4 bg-card rounded-md ", wrapperClassName)}
        >
            {!!head && <div>{head}</div>}
            {selecteds_count && <DataTableSelectedCount table={table} deleteSelecteds={deleteSelecteds} />}

            <div
                className={cn(
                    "relative overflow-x-auto no-scollbar-x   rounded-md ",
                    !stickyHeader && "overflow-y-hidden",
                    stickyHeader && "overflow-y-auto max-h-[calc(100dvh-9rem)]",
                    tableWrapperClassName,
                )}
            >
                {loading && (
                    <DataTableSkeleton
                        skeletonRowCount={skeletonRowCount}
                        headerGroups={table.getHeaderGroups()}
                    />
                )}

                {data?.length && !loading ?
                    <Table
                        className={`${className} select-text  bg-card rounded-md`}
                        style={{ tableLayout: "auto" }}
                    >
                        <DataTableHeader
                            table={table}
                            selecteds_row={selecteds_row}
                            numeration={numeration}
                            stickyHeader={stickyHeader}
                            stickyActions={stickyActions}
                            stickyFirstColumn={stickyFirstColumn}
                            numLeft={numLeft}
                            firstColLeft={firstColLeft}
                        />
                        <DataTableBody
                            table={table}
                            columnsCount={columns?.length}
                            selecteds_row={selecteds_row}
                            numeration={numeration}
                            stickyActions={stickyActions}
                            stickyFirstColumn={stickyFirstColumn}
                            numLeft={numLeft}
                            firstColLeft={firstColLeft}
                            isRowLocked={isRowLocked}
                            onRightClick={onRightClick}
                            rowColor={rowColor}
                            onRowClick={onRowClick}
                            search={search}
                            paramName={paramName}
                            totalPages={totalPages}
                        />
                        <TableFooter>{footer}</TableFooter>
                    </Table>
                :   null}
                {data?.length === 0 && !loading ?
                    <EmptyBox height={height} />
                :   null}
            </div>
            {!viewAll && data?.length ?
                <DataTablePagination
                    table={table}
                    disabled={disabled}
                    loading={loading}
                    paginationProps={paginationProps}
                    cursorPagination={cursorPagination}
                    limitOffsetPagination={limitOffsetPagination}
                />
            :   ""}
        </div>
    )
}
