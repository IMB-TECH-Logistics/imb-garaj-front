import {
    ColumnDef,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from "@tanstack/react-table"
import * as React from "react"
import { DEFAULT_PAGE_SIZE } from "@/constants/default"
import type { DataTableProps } from "./datatable-types"
import { isRowSelectionEqual, makeUrlSortingHandler } from "./datatable-utils"
import type { useDataTableBase } from "./datatable-state"

type InstanceProps<TData> = Pick<
    DataTableProps<TData>,
    | "data"
    | "isRowLocked"
    | "manualSorting"
    | "cursorPagination"
    | "limitOffsetPagination"
    | "viewAll"
    | "onSelectedRowsChange"
    | "clearSelectionTrigger"
    | "controlledRowSelection"
    | "onAllSelectedChange"
>

/** react-table nusxasi va tanlov effektlari (effekt tartibi saqlangan). */
export function useDataTableInstance<TData>(
    {
        data,
        isRowLocked,
        manualSorting = false,
        cursorPagination,
        limitOffsetPagination,
        viewAll,
        onSelectedRowsChange,
        clearSelectionTrigger,
        controlledRowSelection,
        onAllSelectedChange,
    }: InstanceProps<TData>,
    base: ReturnType<typeof useDataTableBase<TData>>,
    orderedColumns: ColumnDef<TData>[],
) {
    const {
        paramName,
        pageSizeParamName,
        totalPages,
        PageSize,
        sorting,
        setSorting,
        rowSelection,
        setRowSelection,
        columnFilters,
        setColumnFilters,
        columnVisibility,
        setColumnVisibility,
        search,
        navigate,
        urlSorting,
    } = base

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

    return table
}
