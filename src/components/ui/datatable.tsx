import {
    ColumnDef,
    ColumnFiltersState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    RowSelectionState,
    SortingState,
    useReactTable,
    VisibilityState,
    type Row,
} from "@tanstack/react-table"
import * as React from "react"

import { Skeleton } from "@/components/ui/skeleton"
import {
    Table,
    TableBody,
    TableCell,
    TableFooter,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { DEFAULT_PAGE_SIZE, PAGE_KEY, PAGE_SIZE_KEY } from "@/constants/default"
import { useHasAction } from "@/constants/useUser"
import { useTenantColumns } from "@/components/custom/tenant-column"
import { cn } from "@/lib/utils"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { ChevronDown, ChevronsUpDown, ChevronUp } from "lucide-react"
import CursorPagination from "../as-params/cursor-pagination"
import LimitOffsetPagination from "../as-params/limit-offset-pagination"
import ParamPagination from "../as-params/pagination"
import EmptyBox from "../custom/empty-box"
import TableActions from "../custom/table-actions"
import { Checkbox } from "./checkbox"

interface DataTableProps<TData> {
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
    clearSelectionTrigger?: any
    controlledRowSelection?: RowSelectionState
    onAllSelectedChange?: (allSelected: boolean) => void
    /** Jadval oxiridagi qo'shimcha qator(lar), masalan «Jami» — TableRow'lar */
    footer?: React.ReactNode
}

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
    const search: any = useSearch({ from: "/_main" })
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
                    cell: ({ row }) => isRowLocked?.(row.original) ? null : (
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
    }, [controlledRowSelection])

    const table = useReactTable({
        data: data || [],
        columns: orderedColumns,
        enableRowSelection: isRowLocked ? (row) => !isRowLocked(row.original) : true,
        onSortingChange:
            manualSorting ?
                (updater) => {
                    const next =
                        typeof updater === "function" ?
                            updater(urlSorting)
                        :   updater
                    const s = next[0]
                    navigate({
                        search: (prev: any) => ({
                            ...prev,
                            ordering:
                                s ? `${s.desc ? "-" : ""}${s.id}` : undefined,
                            [paramName]: undefined,
                        }),
                    } as any)
                }
            :   setSorting,
        manualSorting,
        onColumnFiltersChange: setColumnFilters,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel({
            initialSync: true,
        }),
        getRowId: (row: any) => String(row.id),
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
    }, [rowSelection])

    React.useEffect(() => {
        table.resetRowSelection()
    }, [clearSelectionTrigger])

    React.useEffect(() => {
        if (onAllSelectedChange) {
            onAllSelectedChange(table.getIsAllRowsSelected())
        }
    }, [rowSelection])

    const SELECT_W = 32
    const NUM_W = 40
    const numLeft = selecteds_row ? SELECT_W : 0
    const firstColLeft = numLeft + (numeration ? NUM_W : 0)
    const stickyLeftHead = "sticky z-20 bg-secondary dark:bg-muted"
    const stickyLeftBody = (rowIndex: number) => [
        "sticky z-10 bg-card",
        "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:content-['']",
        rowIndex % 2 !== 0 && "before:bg-zinc-200/70 dark:before:bg-secondary/70",
        "group-hover:before:bg-zinc-200/90 dark:group-hover:before:bg-secondary",
    ]
    const edgeShadow = "shadow-[6px_0_8px_-6px_rgba(0,0,0,0.35)]"

    return (
        <div
            className={cn("w-full   p-4 bg-card rounded-md ", wrapperClassName)}
        >
            {!!head && <div>{head}</div>}
            {selecteds_count && (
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
            )}

            <div
                className={cn(
                    "relative overflow-x-auto no-scollbar-x   rounded-md ",
                    !stickyHeader && "overflow-y-hidden",
                    stickyHeader && "overflow-y-auto max-h-[calc(100dvh-9rem)]",
                    tableWrapperClassName,
                )}
            >
                {loading && (
                    <Table className="flex flex-col gap-1">
                        {Array.from({ length: skeletonRowCount })?.map(
                            (_, index) => (
                                <TableBody key={index}>
                                    {table
                                        .getHeaderGroups()
                                        .map((headerGroup, index) => (
                                            <TableRow
                                                key={index}
                                                className={`grid gap-1 `}
                                                style={{
                                                    gridTemplateColumns: `repeat(${
                                                        headerGroup?.headers
                                                            ?.length || 0
                                                    }, minmax(0, 1fr))`,
                                                }}
                                            >
                                                {headerGroup.headers.map(
                                                    (_, index) => {
                                                        return (
                                                            <TableCell
                                                                key={index}
                                                                className="px-0 py-0"
                                                            >
                                                                <Skeleton
                                                                    className={
                                                                        "h-full"
                                                                    }
                                                                />
                                                            </TableCell>
                                                        )
                                                    },
                                                )}
                                            </TableRow>
                                        ))}
                                </TableBody>
                            ),
                        )}
                    </Table>
                )}

                {data?.length && !loading ?
                    <Table
                        className={`${className} select-text  bg-card rounded-md`}
                        style={{ tableLayout: "auto" }}
                    >
                        <TableHeader>
                            {table
                                .getHeaderGroups()
                                .map((headerGroup, index) => (
                                    <TableRow
                                        key={headerGroup.id}
                                        className="border-none "
                                    >
                                        {selecteds_row && (
                                            <TableHead
                                                className={cn(
                                                    "w-8 min-w-8 max-w-8 px-2",
                                                    stickyHeader &&
                                                        "sticky top-0 bg-secondary dark:bg-muted z-10",
                                                    stickyFirstColumn && [stickyLeftHead, "left-0"],
                                                )}
                                            >
                                                <Checkbox
                                                    checked={
                                                        table.getIsAllPageRowsSelected() ||
                                                        (table.getIsSomePageRowsSelected() &&
                                                            "indeterminate")
                                                    }
                                                    onCheckedChange={(value) =>
                                                        table.toggleAllPageRowsSelected(
                                                            !!value,
                                                        )
                                                    }
                                                    aria-label="Select all"
                                                />
                                            </TableHead>
                                        )}
                                        {numeration && (
                                            <TableHead
                                                className={cn(
                                                    " px-2  cursor-pointer",
                                                    stickyFirstColumn ? "w-10 min-w-10 max-w-10" : index === 0 && "w-8",
                                                    stickyHeader &&
                                                        "sticky top-0 bg-secondary dark:bg-muted z-10",
                                                    stickyFirstColumn && stickyLeftHead,
                                                )}
                                                style={stickyFirstColumn ? { left: numLeft } : undefined}
                                            >
                                                №
                                            </TableHead>
                                        )}

                                        {headerGroup.headers.map(
                                            (header, index) => {
                                                // Columns can opt out of the built-in sort chevron + header-click
                                                // sorting (e.g. when an external popover drives sorting).
                                                const hideSortIndicator = (
                                                    header.column.columnDef
                                                        .meta as
                                                        | {
                                                              hideSortIndicator?: boolean
                                                          }
                                                        | undefined
                                                )?.hideSortIndicator
                                                const showSort =
                                                    header.column.columnDef
                                                        .enableSorting &&
                                                    !hideSortIndicator
                                                return (
                                                    <TableHead
                                                        key={header.id}
                                                        className={cn(
                                                            " px-2 cursor-pointer",
                                                            stickyHeader &&
                                                                "sticky top-0 bg-secondary dark:bg-muted z-10",
                                                            stickyActions &&
                                                                isActionsColumn(header.column.id) &&
                                                                "sticky right-0 z-20 bg-secondary dark:bg-muted shadow-[-6px_0_8px_-6px_rgba(0,0,0,0.35)]",
                                                            stickyFirstColumn &&
                                                                index === 0 &&
                                                                !isActionsColumn(header.column.id) && [stickyLeftHead, edgeShadow],
                                                            (header.column.columnDef.meta as { className?: string } | undefined)?.className,
                                                        )}
                                                        style={{
                                                            ...(header.column.columnDef.size ? { width: header.column.columnDef.size } : {}),
                                                            ...(stickyFirstColumn && index === 0 && !isActionsColumn(header.column.id) ? { left: firstColLeft } : {}),
                                                        }}
                                                        onClick={
                                                            showSort ?
                                                                header.column.getToggleSortingHandler()
                                                            :   undefined
                                                        }
                                                    >
                                                        <div className="cursor-pointer flex items-center gap-1 select-none whitespace-nowrap">
                                                            {flexRender(
                                                                header.column
                                                                    .columnDef
                                                                    .header,
                                                                header.getContext(),
                                                            )}

                                                            {showSort ?
                                                                ({
                                                                    asc: (
                                                                        <ChevronUp
                                                                            className="text-muted-foreground"
                                                                            width={
                                                                                16
                                                                            }
                                                                        />
                                                                    ),
                                                                    desc: (
                                                                        <ChevronDown
                                                                            className="text-muted-foreground"
                                                                            width={
                                                                                16
                                                                            }
                                                                        />
                                                                    ),
                                                                }[
                                                                    header.column.getIsSorted() as string
                                                                ] ?? (
                                                                    <ChevronsUpDown
                                                                        className="text-muted-foreground"
                                                                        width={
                                                                            16
                                                                        }
                                                                    />
                                                                ))
                                                            :   null}
                                                        </div>
                                                    </TableHead>
                                                )
                                            },
                                        )}
                                    </TableRow>
                                ))}
                        </TableHeader>

                        <TableBody>
                            {table.getRowModel().rows?.length > 0 ?
                                table.getRowModel().rows?.map((row, index) => (
                                    <TableRow
                                        key={(row.original as any)?.tenant_schema ? `${(row.original as any).tenant_schema}:${row.id}` : row.id}
                                        data-tenant={(row.original as any)?.tenant_schema}
                                        data-state={
                                            row.getIsSelected() && "selected"
                                        }
                                        onContextMenu={(e) => {
                                            e.preventDefault()
                                            onRightClick?.(row.original)
                                        }}
                                        className={cn(
                                            "group hover:bg-zinc-200/90 dark:hover:bg-secondary border border-transparent ",
                                            rowColor?.(row.original),
                                            index % 2 !== 0 &&
                                                "dark:bg-secondary/70 bg-zinc-200/70 rounded-xl ",
                                        )}
                                    >
                                        {selecteds_row && (
                                            <TableCell className={cn("w-8 min-w-8 max-w-8", stickyFirstColumn && [stickyLeftBody(index), "left-0"])}>
                                                {isRowLocked?.(row.original) ? null : <Checkbox
                                                    checked={row.getIsSelected()}
                                                    onCheckedChange={(value) =>
                                                        row.toggleSelected(
                                                            !!value,
                                                        )
                                                    }
                                                    aria-label="Select row"
                                                />}
                                            </TableCell>
                                        )}
                                        {numeration && (
                                            <TableCell
                                                className={cn(stickyFirstColumn ? ["w-10 min-w-10 max-w-10", stickyLeftBody(index)] : "w-8 ")}
                                                style={stickyFirstColumn ? { left: numLeft } : undefined}
                                            >
                                                {(Math.min(
                                                    search[paramName] || 1,
                                                    totalPages ?? 1
                                                ) - 1) *
                                                    table.getState().pagination
                                                        .pageSize +
                                                    index +
                                                    1}
                                            </TableCell>
                                        )}

                                        {row.getVisibleCells().map((cell, cellIndex) => {
                                            const pinLeft =
                                                stickyFirstColumn &&
                                                cellIndex === 0 &&
                                                !isActionsColumn(cell.column.id)
                                            const clickable =
                                                !!onRowClick &&
                                                cell.column.id !== "action" &&
                                                !isActionsColumn(cell.column.id)

                                            return (
                                                <TableCell
                                                    key={cell.id}
                                                    onClick={
                                                        clickable ?
                                                            () =>
                                                                onRowClick?.(
                                                                    cell.row
                                                                        .original,
                                                                )
                                                        :   undefined
                                                    }
                                                    className={cn(
                                                        "border-r dark:border-secondary/50 border-secondary last:border-none",
                                                        clickable &&
                                                            "cursor-pointer",
                                                        stickyActions &&
                                                            isActionsColumn(cell.column.id) && [
                                                                "sticky right-0 z-10 bg-card shadow-[-6px_0_8px_-6px_rgba(0,0,0,0.35)]",
                                                                "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:content-['']",
                                                                index % 2 !== 0 &&
                                                                    "before:bg-zinc-200/70 dark:before:bg-secondary/70",
                                                                "group-hover:before:bg-zinc-200/90 dark:group-hover:before:bg-secondary",
                                                            ],
                                                        pinLeft && [stickyLeftBody(index), edgeShadow],
                                                        (cell.column.columnDef.meta as { className?: string } | undefined)?.className,
                                                    )}
                                                    style={pinLeft ? { left: firstColLeft } : undefined}
                                                >
                                                    {flexRender(
                                                        cell.column.columnDef
                                                            .cell,
                                                        cell.getContext(),
                                                    )}
                                                </TableCell>
                                            )
                                        })}
                                    </TableRow>
                                ))
                            :   <TableRow>
                                    <TableCell
                                        colSpan={columns?.length}
                                        className="h-24 text-center"
                                    >
                                        {"Mavjud emas"}
                                    </TableCell>
                                </TableRow>
                            }
                        </TableBody>
                        <TableFooter>{footer}</TableFooter>
                    </Table>
                :   null}
                {data?.length === 0 && !loading ?
                    <EmptyBox height={height} />
                :   null}
            </div>
            {!viewAll && data?.length ?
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
            :   ""}
        </div>
    )
}

const ACTIONS_COLUMN_ID = "__actions"

function isActionsColumn(id: string) {
    return id === ACTIONS_COLUMN_ID || id === "actions"
}

function isRowSelectionEqual(
    a: RowSelectionState = {},
    b: RowSelectionState = {},
) {
    const aKeys = Object.keys(a)
    const bKeys = Object.keys(b)
    if (aKeys.length !== bKeys.length) return false
    return aKeys.every((k) => a[k] === b[k])
}
