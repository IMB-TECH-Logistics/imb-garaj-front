import { Combobox } from "@/components/ui/combobox"
import { DataTable } from "@/components/ui/datatable"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { ColumnDef } from "@tanstack/react-table"
import { keepPreviousData } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { ReactNode, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { DriverExpense, KV2_DRIVERS, KV2_DRIVER_EXPENSES, LedgerRow, n, usePeriod } from "./api"
import { CategoryFilter } from "./category-filter"
import { paginationProps, usePaging } from "./table-utils"
import { Money, Party, Note, DateCell } from "./table-cells"
import { looseSearch } from "@/lib/router-search"

export const LedgerTable = ({ head, driver }: { head: ReactNode; driver: number }) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const paging = usePaging()
    // 02-PERF-61 / 08-PERF-52: daftar sahifalab olinadi; `balance` butun daftar bo'yicha keladi
    const { data, isLoading } = useGet<{ balance: number; rows: LedgerRow[]; count?: number | undefined; total_pages?: number | undefined }>(`${KV2_DRIVERS}/${driver}/ledger`, {
        params: { page: paging.page ?? 1, page_size: paging.page_size },
        options: { placeholderData: keepPreviousData },
    })
    const firstRun = useRef(true)
    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false
            return
        }
        navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, page: undefined })) })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [driver])
    const columns = useMemo<ColumnDef<LedgerRow>[]>(
        () => [
            {
                header: t("form.amount"),
                accessorKey: "amount",
                cell: ({ row }) => <span className={cn(row.original.reversed && "line-through opacity-60")}><Money v={row.original.amount} /></span>,
            },
            { header: t("fin.kv2.col_kind"), accessorKey: "reason" },
            { header: t("fin.kv2.col_turnover"), accessorKey: "trip", cell: ({ row }) => (row.original.trip ? `#${row.original.trip}` : t("fin.kv2.to_balance")) },
            { header: t("form.comment"), accessorKey: "comment", cell: ({ row }) => <Note v={row.original.comment} /> },
            { header: t("form.date"), accessorKey: "date", cell: ({ row }) => <DateCell v={row.original.date} /> },
        ],
        [t],
    )
    return (
        <DataTable
            numeration
            loading={isLoading}
            columns={columns}
            data={data?.rows}
            wrapperClassName="md:h-full flex flex-col"
            tableWrapperClassName="flex-1 min-h-0 overflow-auto"
            head={head}
            paginationProps={paginationProps(data?.total_pages)}
        />
    )
}

export const DriverExpensesTable = ({ head, kind }: { head: (total: number | null, filters: ReactNode) => ReactNode; kind: "fuel" | "other" | "trip_cash" | "salary" }) => {
    const { t } = useTranslation()
    const period = usePeriod()
    const navigate = useNavigate()
    const paging = usePaging()
    const [who, setWho] = useState<string | null>(null)
    const [plate, setPlate] = useState<string | null>(null)
    const [category, setCategory] = useState<string | null>(null)
    // 02-PERF-152: ro'yxat sahifalab olinadi, haydovchi/mashina filtri va jami serverda (butun tanlov bo'yicha)
    const { data, isLoading } = useGet<{ results: DriverExpense[]; count: number; total_pages: number; total: number | string; drivers: string[]; plates: string[]; categories?: string[] | undefined }>(KV2_DRIVER_EXPENSES, {
        params: { ...period, kind, driver: who ?? undefined, plate: plate ?? undefined, category_name: category ?? undefined, page: paging.page ?? 1, page_size: paging.page_size },
        options: { placeholderData: keepPreviousData },
    })
    const firstRun = useRef(true)
    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false
            return
        }
        navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, page: undefined })) })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [who, plate, category, period.from_date, period.to_date])
    const drivers = data?.drivers ?? []
    const plates = data?.plates ?? []
    const rows = data?.results
    const total = n(data?.total ?? 0)
    const columns = useMemo<ColumnDef<DriverExpense>[]>(
        () => [
            { header: t("form.date"), accessorKey: "date", cell: ({ row }) => <DateCell v={(kind === "trip_cash" && row.original.order_date) || row.original.date} /> },
            ...(kind === "trip_cash"
                ? [
                      { header: t("fin.kv2.col_from"), accessorKey: "loading", cell: ({ row }) => row.original.loading || "—" },
                      { header: t("fin.kv2.col_to"), accessorKey: "unloading", cell: ({ row }) => row.original.unloading || "—" },
                  ] as ColumnDef<DriverExpense>[]
                : [{ header: t("form.expense_type"), accessorKey: "category", cell: ({ row }) => row.original.category || "—" }] as ColumnDef<DriverExpense>[]),
            { header: t("form.amount"), accessorKey: "amount", cell: ({ row }) => <Money v={row.original.amount} dir={kind === "trip_cash" ? "in" : "out"} /> },
            { header: t("fin.kv2.col_who"), accessorKey: "driver", cell: ({ row }) => <Party name={row.original.driver} trip={row.original.trip} plate={row.original.plate} /> },
            { header: t("form.comment"), accessorKey: "comment", cell: ({ row }) => <Note v={row.original.comment} /> },
        ],
        [t, kind],
    )
    return (
        <DataTable
            numeration
            loading={isLoading}
            columns={columns}
            data={rows}
            wrapperClassName="md:h-full flex flex-col"
            tableWrapperClassName="flex-1 min-h-0 overflow-auto"
            paginationProps={paginationProps(data?.total_pages)}
            head={head(
                who || plate || category ? (kind === "trip_cash" ? total : -total) : null,
                <>
                        {kind === "other" && <CategoryFilter names={data?.categories} value={category} onChange={setCategory} />}
                        <Combobox
                            label={t("table.driver")}
                            options={drivers.map((d) => ({ id: d, name: d }))}
                            value={who}
                            setValue={(v) => setWho(v ? String(v) : null)}
                            labelKey="name"
                            valueKey="id"
                            className="h-10 w-56"
                        />
                        <Combobox
                            label={t("table.vehicle")}
                            options={plates.map((d) => ({ id: d, name: d }))}
                            value={plate}
                            setValue={(v) => setPlate(v ? String(v) : null)}
                            labelKey="name"
                            valueKey="id"
                            className="h-10 w-44"
                        />
                </>,
            )}
        />
    )
}
