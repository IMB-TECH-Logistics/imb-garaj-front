import { flexRender, type Table as TanTable } from "@tanstack/react-table"
import { cn } from "@/lib/utils"
import { Checkbox } from "./checkbox"
import { TableBody, TableCell, TableRow } from "@/components/ui/table"
import { isActionsColumn, stickyLeftBody, edgeShadow } from "./datatable-utils"

interface DataTableBodyProps<TData> {
    table: TanTable<TData>
    columnsCount: number | undefined
    selecteds_row?: boolean | undefined
    numeration: boolean
    stickyActions: boolean
    stickyFirstColumn: boolean
    numLeft: number
    firstColLeft: number
    isRowLocked?: ((data: TData) => boolean) | undefined
    onRightClick?: ((val: TData) => void) | undefined
    rowColor?: ((data: TData) => string) | undefined
    onRowClick?: ((data: TData) => void) | undefined
    search: Record<string, unknown>
    paramName: string
    totalPages?: number | undefined
}

const tenantOf = (original: unknown) => (original as { tenant_schema?: string | undefined } | null | undefined)?.tenant_schema

export function DataTableBody<TData>({
    table,
    columnsCount,
    selecteds_row,
    numeration,
    stickyActions,
    stickyFirstColumn,
    numLeft,
    firstColLeft,
    isRowLocked,
    onRightClick,
    rowColor,
    onRowClick,
    search,
    paramName,
    totalPages,
}: DataTableBodyProps<TData>) {
    return (
                        <TableBody>
                            {table.getRowModel().rows?.length > 0 ?
                                table.getRowModel().rows?.map((row, index) => (
                                    <TableRow
                                        key={tenantOf(row.original) ? `${tenantOf(row.original)}:${row.id}` : row.id}
                                        data-tenant={tenantOf(row.original)}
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
                                                    (search[paramName] as number | undefined) || 1,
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
                                                        (cell.column.columnDef.meta as { className?: string | undefined } | undefined)?.className,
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
                                        colSpan={columnsCount}
                                        className="h-24 text-center"
                                    >
                                        {"Mavjud emas"}
                                    </TableCell>
                                </TableRow>
                            }
                        </TableBody>
    )
}
