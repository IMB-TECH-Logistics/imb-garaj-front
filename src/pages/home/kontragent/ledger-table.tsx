import Modal from "@/components/custom/modal"
import TableActions from "@/components/custom/table-actions"
import { useModal } from "@/hooks/useModal"
import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/ui/datatable"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import axiosInstance from "@/services/axios-instance"
import { Link } from "@tanstack/react-router"
import { keepPreviousData } from "@tanstack/react-query"
import { ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"
import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { LedgerRow, kontragentUrl, num, onApiError, amountText, useRefreshFinance } from "./api"
import { CONTRAGENT_ENTRY_EDIT, EntryEditForm } from "./forms"
import { SALE_DELETE_MODAL, SaleDeleteModal } from "./sale-delete"

export const useLedger = (id: number) => useGet<LedgerRow[]>(kontragentUrl(id, "ledger"))

// 02-PERF-152: sahifalangan daftar — filtrlar serverda, `balance` esa butun daftar bo'yicha hisoblangan holda keladi
export type LedgerPage = { results: LedgerRow[]; count: number; total_pages: number }
export type LedgerQuery = { page?: number | undefined; page_size?: number | undefined; dir?: string | undefined; kind?: string | undefined; from_date?: string | undefined; to_date?: string | undefined; search?: string | undefined }
export const useLedgerPage = (id: number, params: LedgerQuery) =>
    useGet<LedgerPage>(kontragentUrl(id, "ledger"), { params: { ...params, page: params.page ?? 1 }, options: { placeholderData: keepPreviousData } })

export const LedgerTable = ({
    rows,
    loading,
    onlyCash = false,
    hideBalance = false,
    totalPages,
    pageParam = "page",
    pageSizeParam = "page_size",
}: {
    rows: LedgerRow[] | undefined
    loading?: boolean | undefined
    onlyCash?: boolean | undefined
    hideBalance?: boolean | undefined
    totalPages?: number | undefined
    pageParam?: string | undefined
    pageSizeParam?: string | undefined
}) => {
    const { t } = useTranslation()
    const refresh = useRefreshFinance()
    const data = useMemo(() => (rows ?? []).filter((r) => !onlyCash || r.kind === "cash"), [rows, onlyCash])
    const [editing, setEditing] = useState<LedgerRow | null>(null)
    const { openModal: openEdit } = useModal(CONTRAGENT_ENTRY_EDIT)
    const [saleToDelete, setSaleToDelete] = useState<number | null>(null)
    const { openModal: openSaleDelete } = useModal(SALE_DELETE_MODAL)

    const remove = (row: LedgerRow) =>
        axiosInstance
            .delete(`/kontragent/entries/${row.id}/`)
            .then(() => {
                toast.success(t("messages.success_delete"))
                refresh()
            })
            .catch(onApiError(t("messages.error")))

    const cols = useMemo<ColumnDef<LedgerRow>[]>(
        () => [
            { accessorKey: "date", header: t("contragent.fields.date"), cell: ({ row }) => format(new Date(row.original.date), "dd.MM.yyyy") },
            {
                accessorKey: "dir",
                header: t("contragent.fields.kind"),
                cell: ({ row }) => (
                    <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                            variant="outline"
                            className={cn(
                                "font-medium",
                                row.original.dir === "in" ?
                                    "bg-amber-500/10 text-amber-600 border-amber-500/30"
                                :   "bg-green-500/10 text-green-600 border-green-500/30",
                            )}
                        >
                            {t(row.original.dir === "in" ? "contragent.tx.in" : "contragent.tx.out")}
                        </Badge>
                        <span className="text-sm text-muted-foreground">{t(`contragent.kind.${row.original.kind}`)}</span>
                        {row.original.status === "pending" && <Badge variant="orange">{t("contragent.pending")}</Badge>}
                    </div>
                ),
            },
            {
                accessorKey: "amount",
                header: t("contragent.fields.amount"),
                cell: ({ row }) => (
                    <span
                        className={cn(
                            "tabular-nums font-medium whitespace-nowrap",
                            row.original.status === "pending" ? "text-muted-foreground"
                            : row.original.dir === "in" ? "text-amber-600"
                            : "text-green-600",
                        )}
                    >
                        {row.original.dir === "in" ? "+" : "-"} {amountText(row.original.amount)}
                    </span>
                ),
            },
            ...(hideBalance ? [] : [{
                accessorKey: "balance",
                header: t("contragent.fields.balance"),
                cell: ({ row }) => {
                    const v = num(row.original.balance)
                    if (row.original.status === "pending") return <span className="text-muted-foreground">—</span>
                    return (
                        <span className={cn("tabular-nums font-semibold whitespace-nowrap", v > 0 && "text-destructive", v < 0 && "text-green-600")}>
                            {v ? amountText(Math.abs(v)) : t("contragent.settled")}
                        </span>
                    )
                },
            } as ColumnDef<LedgerRow>]),
            {
                accessorKey: "comment",
                header: t("contragent.fields.comment"),
                cell: ({ row }) => (
                    <div className="flex flex-col">
                        <span>{row.original.comment || "—"}</span>
                        {row.original.source.type === "report" && row.original.source.id ?
                            <Link
                                to="/moliyaviy-hisobot/$id"
                                params={{ id: String(row.original.source.id) }}
                                className="text-xs text-primary hover:underline w-fit"
                            >
                                {t("contragent.source.report")} →
                            </Link>
                        : row.original.source.type !== "manual" && row.original.source.type !== "kassa" && (
                            <span className="text-xs text-muted-foreground">{t(`contragent.source.${row.original.source.type}`)}</span>
                        )}
                    </div>
                ),
            },
        ],
        [t, hideBalance],
    )

    return (
        <>
            <DataTable
                columns={cols}
                data={data}
                loading={loading}
                numeration
                wrapperClassName="p-0"
                paginationProps={totalPages ? { totalPages, paramName: pageParam, pageSizeParamName: pageSizeParam } : undefined}
                rowAction={(row: LedgerRow) =>
                    (row.editable ?? row.is_manual) ?
                        <TableActions
                            onEdit={() => {
                                setEditing(row)
                                openEdit()
                            }}
                            onDelete={() => remove(row)}
                        />
                    : row.source.type === "sale" && row.source.id ?
                        <TableActions
                            onDelete={() => {
                                setSaleToDelete(row.source.id)
                                openSaleDelete()
                            }}
                        />
                    :   null
                }
            />
            <SaleDeleteModal saleId={saleToDelete} />
            <Modal title={t("contragent.tx.edit_title")} modalKey={CONTRAGENT_ENTRY_EDIT}>
                {editing && <EntryEditForm key={editing.id} row={editing} />}
            </Modal>
        </>
    )
}
