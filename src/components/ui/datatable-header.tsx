import { flexRender, type Table as TanTable } from "@tanstack/react-table"
import { ChevronDown, ChevronsUpDown, ChevronUp } from "lucide-react"
import { cn } from "@/lib/utils"
import { Checkbox } from "./checkbox"
import { TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { isActionsColumn, stickyLeftHead, edgeShadow } from "./datatable-utils"

interface DataTableHeaderProps<TData> {
    table: TanTable<TData>
    selecteds_row?: boolean | undefined
    numeration: boolean
    stickyHeader: boolean
    stickyActions: boolean
    stickyFirstColumn: boolean
    numLeft: number
    firstColLeft: number
}

export function DataTableHeader<TData>({
    table,
    selecteds_row,
    numeration,
    stickyHeader,
    stickyActions,
    stickyFirstColumn,
    numLeft,
    firstColLeft,
}: DataTableHeaderProps<TData>) {
    return (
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
                                                              hideSortIndicator?: boolean | undefined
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
                                                            (header.column.columnDef.meta as { className?: string | undefined } | undefined)?.className,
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
    )
}
