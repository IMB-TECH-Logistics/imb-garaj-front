import { type HeaderGroup } from "@tanstack/react-table"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"

interface DataTableSkeletonProps<TData> {
    skeletonRowCount: number
    headerGroups: HeaderGroup<TData>[]
}

export function DataTableSkeleton<TData>({
    skeletonRowCount,
    headerGroups,
}: DataTableSkeletonProps<TData>) {
    return (
                    <Table className="flex flex-col gap-1">
                        {Array.from({ length: skeletonRowCount })?.map(
                            (_, index) => (
                                <TableBody key={index}>
                                    {headerGroups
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
    )
}
