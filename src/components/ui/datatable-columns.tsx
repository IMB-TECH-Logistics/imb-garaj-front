import type { ColumnDef } from "@tanstack/react-table"
import * as React from "react"
import { DataTableRowActions } from "./datatable-parts"
import { ACTIONS_COLUMN_ID } from "./datatable-utils"
import type { DataTableProps } from "./datatable-types"

type ColumnsProps<TData> = Pick<
    DataTableProps<TData>,
    | "actionMenuMode"
    | "onDelete"
    | "onEdit"
    | "onUndo"
    | "onView"
    | "onRedo"
    | "onFinished"
    | "rowAction"
    | "isRowLocked"
    | "actionsDisabled"
    | "actionsDisabledTitle"
    | "rowEditDisabledTitle"
>

/** Amallar ustunini qo'shadi (xuddi shu useMemo, bir xil bog'liqliklar). */
export function useOrderedColumns<TData>(
    baseColumns: ColumnDef<TData>[],
    canUseActions: boolean,
    {
        actionMenuMode,
        onDelete,
        onEdit,
        onUndo,
        onView,
        onRedo,
        onFinished,
        rowAction,
        isRowLocked,
        actionsDisabled,
        actionsDisabledTitle,
        rowEditDisabledTitle,
    }: ColumnsProps<TData>,
): ColumnDef<TData>[] {
    return React.useMemo(() => {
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
}
