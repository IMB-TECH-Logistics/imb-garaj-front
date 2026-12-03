import { useMemo } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { TFunction } from "i18next"
import { cn } from "@/lib/utils"
import { formatMoney } from "@/lib/format-money"
import { n } from "./api"
import { Money, Party, DateCell, KindWithFrom } from "./table-cells"
import { KassaRow, advanceFrom } from "./kassa-rows"

export const useKassaColumns = (t: TFunction, vst: boolean, filtered: boolean, openDetail: (r: KassaRow) => void) =>
    useMemo<ColumnDef<KassaRow>[]>(
        () => [
            {
                header: t("form.date"),
                accessorKey: "created",
                cell: ({ row }) => (
                    <div className="flex flex-col">
                        <DateCell v={row.original.created} />
                        {row.original.edited_at && <span className="text-xs text-muted-foreground">{t("fin.kv2.edited")}</span>}
                    </div>
                ),
            },
            { header: t("table.user_col"), accessorKey: "executor_name", cell: ({ row }) => <span className="text-muted-foreground">{row.original.executor_name || "—"}</span> },
            { header: t("fin.kv2.col_who"), accessorKey: "party", cell: ({ row }) => <Party name={row.original.party} trip={row.original.trip} plate={row.original.plate} /> },
            {
                header: t("fin.kv2.col_why"),
                accessorKey: "kind_label",
                cell: ({ row }) =>
                    (row.original.kind === "chiqim" || row.original.kind === "income") && (row.original.comment || row.original.category_name) ?
                        [row.original.category_name, row.original.comment].filter(Boolean).join(" · ")
                    :   <KindWithFrom label={row.original.kind_label + (row.original.expense_type ? ` · ${row.original.expense_type}` : "")} from={advanceFrom(row.original.req, t("fin.kv2.from_kassa"))} />,
            },
            {
                header: t("fin.kv2.col_total"),
                accessorKey: "amount",
                cell: ({ row }) => {
                    const r = row.original
                    const body = (
                        <>
                            <Money v={r.amount} dir={r.dir} />
                            {r.close && (
                                <span className="text-xs text-muted-foreground whitespace-nowrap underline decoration-dotted underline-offset-2">
                                    {r.dir === "in" ? t("fin.kv2.takes") : t("fin.kv2.gives")}
                                </span>
                            )}
                        </>
                    )
                    if (!r.close) return <div className={cn("flex flex-col", r.reversed && "line-through opacity-60")}>{body}</div>
                    return (
                        <button
                            type="button"
                            title={t("page.details")}
                            onClick={(e) => { e.stopPropagation(); openDetail(r) }}
                            className={cn("flex flex-col items-start text-left rounded-md -mx-1.5 px-1.5 py-0.5 hover:bg-muted/80 cursor-pointer", r.reversed && "line-through opacity-60")}
                        >
                            {body}
                        </button>
                    )
                },
            },
            ...(vst && !filtered ?
                ([
                {
                    header: t("fin.kv2.opening_ledger_balance"),
                    id: "balance",
                    cell: ({ row }) => {
                        const r = row.original
                        const v = r.req || r.balance == null ? undefined : n(r.balance)
                        if (v === undefined) return <span className="text-muted-foreground">—</span>
                        return <span className={cn("tabular-nums font-semibold whitespace-nowrap", v < 0 && "text-destructive")}>{formatMoney(v)}</span>
                    },
                },
                ] as ColumnDef<KassaRow>[])
            :   []),
        ],
        [t, vst, filtered, openDetail],
    )
