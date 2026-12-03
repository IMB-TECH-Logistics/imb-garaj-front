import { ParamCombobox } from "@/components/as-params/combobox"
import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/ui/datatable"
import { WAREHOUSE_MY_DEBT } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { formatMoney, formatNumber } from "@/lib/format-money"
import { useSearch } from "@tanstack/react-router"
import { ColumnDef } from "@tanstack/react-table"
import { useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"
import type { OmborSearchParams, WhDebtHistoryRow, WhMyDebt } from "./types"
import { fmtDate } from "./utils"
import { Summary, money } from "./debts-owed"

export const MinePart = () => {
    const { t } = useTranslation()
    const search = useSearch({ strict: false }) as OmborSearchParams
    const som = t("page.som")

    const { data, isLoading } = useGet<WhMyDebt>(WAREHOUSE_MY_DEBT, {
        params: {
            creditor: search.creditor,
            page: search.hpage,
            page_size: search.hpage_size,
        },
    })
    const { data: overall } = useGet<WhMyDebt>(WAREHOUSE_MY_DEBT, {
        params: { page_size: 1 },
    })

    const typeLabel = useCallback(
        (type: WhDebtHistoryRow["type"]) => t(`wh.debt.type_${type}`),
        [t],
    )

    const columns = useMemo<ColumnDef<WhDebtHistoryRow>[]>(
        () => [
            {
                id: "type",
                header: t("wh.debt.type"),
                cell: ({ row }) => (
                    <Badge
                        variant={
                            row.original.type === "payment" ?
                                "secondary"
                            : row.original.type === "transfer" ?
                                "orange"
                            :   "default"
                        }
                    >
                        {typeLabel(row.original.type)}
                    </Badge>
                ),
            },
            {
                id: "date",
                header: t("form.date"),
                cell: ({ row }) => (
                    <span className="whitespace-nowrap">
                        {fmtDate(row.original.date)}
                    </span>
                ),
            },
            {
                id: "product",
                header: t("wh.product"),
                cell: ({ row }) => (
                    <div>
                        <div>{row.original.product_name || "—"}</div>
                        {row.original.vehicle_plate && (
                            <div className="text-xs text-muted-foreground">
                                {row.original.vehicle_plate}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                id: "quantity",
                header: t("form.quantity"),
                cell: ({ row }) =>
                    row.original.quantity ?
                        <span className="whitespace-nowrap">
                            {formatNumber(row.original.quantity)}
                        </span>
                    :   <span>—</span>,
            },
            {
                id: "amount",
                header: t("form.amount"),
                cell: ({ row }) => (
                    <span className="font-medium">
                        {money(row.original.amount, som)}
                    </span>
                ),
            },
            {
                id: "comment",
                header: t("form.comment"),
                cell: ({ row }) => <span>{row.original.comment || "—"}</span>,
            },
        ],
        [t, som, typeLabel],
    )

    const creditors = overall?.creditors ?? data?.creditors ?? []

    return (
        <DataTable
            numeration
            loading={isLoading}
            columns={columns}
            data={data?.history?.results}
            height="h-40"
            className="min-w-[760px]"
            paginationProps={{
                totalPages: data?.history?.total_pages,
                paramName: "hpage",
                pageSizeParamName: "hpage_size",
            }}
            head={
                <div className="flex flex-col">
                    <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                        <h2 className="text-base font-medium">
                            {t("wh.debt.my_debt")}
                        </h2>
                        <ParamCombobox
                            paramName="creditor"
                            options={creditors}
                            valueKey="id"
                            labelKey="name"
                            label={t("wh.debt.creditor")}
                            asloClear={["hpage"]}
                            addButtonProps={{
                                className: "!bg-background dark:!bg-secondary",
                            }}
                        />
                    </div>
                    {data && (
                        <Summary
                            taken={data.taken}
                            paid={data.paid}
                            balance={data.balance}
                        />
                    )}
                    {!search.creditor && creditors.length > 0 && (
                        <div className="rounded-lg border divide-y mb-3">
                            {creditors.map((c) => (
                                <div
                                    key={c.id}
                                    className="p-3 flex items-center justify-between gap-3 flex-wrap text-sm"
                                >
                                    <span className="font-medium">{c.name}</span>
                                    <span className="tabular-nums text-muted-foreground">
                                        {t("wh.debt.taken")}:{" "}
                                        {formatMoney(c.taken)} ·{" "}
                                        {t("wh.debt.paid")}: {formatMoney(c.paid)}{" "}
                                        ·{" "}
                                        <span className="font-semibold text-foreground">
                                            {t("wh.debt.balance")}:{" "}
                                            {formatMoney(c.balance)} {som}
                                        </span>
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            }
        />
    )
}
