import {
    ColumnFiltersState,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    RowSelectionState,
    SortingState,
    useReactTable,
    VisibilityState,
} from "@tanstack/react-table"
import * as React from "react"

import {
    Table,
    TableFooter,
} from "@/components/ui/table"
import { DEFAULT_PAGE_SIZE, PAGE_KEY, PAGE_SIZE_KEY } from "@/constants/default"
import { useHasAction } from "@/constants/useUser"
import { useTenantColumns } from "@/components/custom/tenant-column"
import { cn } from "@/lib/utils"
import { useNavigate, useSearch } from "@tanstack/react-router"
import EmptyBox from "../custom/empty-box"
import type { DataTableProps } from "./datatable-types"
import { DataTableSkeleton } from "./datatable-skeleton"
import { DataTableHeader } from "./datatable-header"
import { DataTableRowActions, DataTableSelectedCount, DataTablePagination } from "./datatable-parts"
import { DataTableBody } from "./datatable-body"
import { ACTIONS_COLUMN_ID, isRowSelectionEqual, makeUrlSortingHandler } from "./datatable-utils"
import { type UrlSearch } from "@/lib/router-search"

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

    const orderedColumns = React.useMemo(() => {
        if (!canUseActions) return baseColumns

        if (onDelete || onEdit || onUndo || onView || onRedo || rowAction) {
            return [
                ...baseColumns,
                {
                    header: " ",
                    id: ACTIONS_COLUMN_ID,
                    enableSorting: false,
                    size: 120,
                    cell: ({ row }) =>
                        isRowLocked?.(row.original) ? null : (
                            <DataTableRowActions
                                row={row}
                                rowAction={rowAction}
                                actionMenuMode={actionMenuMode}
                                actionsDisabled={actionsDisabled}
                                actionsDisabledTitle={actionsDisabledTitle}
                                rowEditDisabledTitle={rowEditDisabledTitle}
                                onDelete={onDelete}
                                onEdit={onEdit}
                                onUndo={onUndo}
                                onView={onView}
                                onRedo={onRedo}
                                onFinished={onFinished}
                            />
                        ),
                },
            ]
        } else return baseColumns
    }, [
        actionMenuMode,
        baseColumns,
        onDelete,
        onEdit,
        onUndo,
        onView,
        onRedo,
        onFinished,
        rowAction,
        canUseActions,
        isRowLocked,
        actionsDisabled,
        actionsDisabledTitle,
        rowEditDisabledTitle,
    ])

    React.useEffect(() => {
        if (
            controlledRowSelection &&
            !isRowSelectionEqual(rowSelection, controlledRowSelection)
        ) {
            setRowSelection(controlledRowSelection)
        }
// eslint-disable-next-line react-hooks/exhaustive-deps -- controlled->ichki sinxron; rowSelection qo'shilsa foydalanuvchi tanlovi darhol controlled qiymatga qaytariladi
    }, [controlledRowSelection])

    const table = useReactTable({
        data: data || [],
        columns: orderedColumns,
        enableRowSelection: isRowLocked ? (row) => !isRowLocked(row.original) : true,
        onSortingChange:
            manualSorting ? makeUrlSortingHandler(urlSorting, navigate, paramName) : setSorting,
        manualSorting,
        onColumnFiltersChange: setColumnFilters,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel({
            initialSync: true,
        }),
        getRowId: (row) => String((row as { id?: unknown }).id),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        state: {
            sorting: manualSorting ? urlSorting : sorting,
            columnFilters,
            columnVisibility,
            rowSelection,
            pagination: {
                pageIndex: search[paramName] ? +search[paramName] - 1 : 0,
                pageSize:
                    search[pageSizeParamName] ?
                        +search[pageSizeParamName]
                    :   (PageSize ?? DEFAULT_PAGE_SIZE),
            },
        },
        manualPagination:
            !!totalPages ||
            !!cursorPagination ||
            viewAll ||
            !!limitOffsetPagination,
    })

    React.useEffect(() => {
        if (!onSelectedRowsChange) return
        const rows = table.getSelectedRowModel().rows.map((r) => r.original)
        onSelectedRowsChange(rows)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tanlov o'zgarishida bir marta xabar beriladi; onSelectedRowsChange/table qo'shilsa ota-komponent har renderida qayta chaqiriladi (takror setState)
    }, [rowSelection])

    React.useEffect(() => {
        table.resetRowSelection()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- faqat clearSelectionTrigger o'zgarganda tozalash; table qo'shilsa tanlov har renderda o'chadi
    }, [clearSelectionTrigger])

    React.useEffect(() => {
        if (onAllSelectedChange) {
            onAllSelectedChange(table.getIsAllRowsSelected())
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tanlov o'zgarishida bir marta xabar; onAllSelectedChange qo'shilsa ota-komponent har renderida qayta chaqiriladi
    }, [rowSelection])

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
                        <TableFooter></TableFooter>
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
