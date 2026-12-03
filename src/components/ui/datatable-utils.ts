import type { OnChangeFn, RowSelectionState, SortingState } from "@tanstack/react-table"
import type { useNavigate } from "@tanstack/react-router"

export const ACTIONS_COLUMN_ID = "__actions"

export function isActionsColumn(id: string) {
    return id === ACTIONS_COLUMN_ID || id === "actions"
}

export function isRowSelectionEqual(
    a: RowSelectionState = {},
    b: RowSelectionState = {},
) {
    const aKeys = Object.keys(a)
    const bKeys = Object.keys(b)
    if (aKeys.length !== bKeys.length) return false
    return aKeys.every((k) => a[k] === b[k])
}

export const stickyLeftHead = "sticky z-20 bg-secondary dark:bg-muted"
    export const stickyLeftBody = (rowIndex: number) => [
        "sticky z-10 bg-card",
        "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:content-['']",
        rowIndex % 2 !== 0 && "before:bg-zinc-200/70 dark:before:bg-secondary/70",
        "group-hover:before:bg-zinc-200/90 dark:group-hover:before:bg-secondary",
    ]
export const edgeShadow = "shadow-[6px_0_8px_-6px_rgba(0,0,0,0.35)]"

export function makeUrlSortingHandler(
    urlSorting: SortingState,
    navigate: ReturnType<typeof useNavigate>,
    paramName: string,
): OnChangeFn<SortingState> {
    return (updater) => {
        const next =
            typeof updater === "function" ?
                updater(urlSorting)
            :   updater
        const s = next[0]
        navigate({
            search: (prev: Record<string, unknown>) => ({
                ...prev,
                ordering:
                    s ? `${s.desc ? "-" : ""}${s.id}` : undefined,
                [paramName]: undefined,
            }),
        } as never)
    }
}
