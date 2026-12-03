import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { useNavigate } from "@tanstack/react-router"
import { Combobox } from "@/components/ui/combobox"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/datatable"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { cn } from "@/lib/utils"
import { formatMoney } from "@/lib/format-money"
import { useVstFinance } from "@/hooks/use-vst-finance"
import { ColumnDef } from "@tanstack/react-table"
import { Download, X } from "lucide-react"
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import {
    errorText,
    KassaRequest,
    KassaTx,
    KV2_TRANSACTIONS,
    VEHICLES_LIST,
    useLooseRequests,
    LOOSE_PAGE_SIZE,
    Paged,
    n,
    useKassaPost,
    useKassaRoles,
    usePeriod,
} from "./api"
import { Money, Party, DateCell, Head, Filter, KindWithFrom } from "./table-cells"
import { EXCEL_MODAL, ExcelModal } from "./excel-modal"
import { usePaging, paginationProps } from "./table-utils"
import { KassaRow, requestRow, kindFilters, requestKindFilter, requestKindsFor, mergeCloses, advanceFrom } from "./kassa-rows"
import { DETAIL_MODAL, CloseDetailModal } from "./close-detail-modal"
import { KassaRowAction } from "./kassa-row-action"
export { CloseLines } from "./table-cells"
export { RequestsTable } from "./requests-table"
export { TripsTable } from "./trips-table"
export { LedgerTable, DriverExpensesTable } from "./ledger-tables"

export const KassaTable = ({ switcher, actions, onEdit, onDelete, onReverse, onReject, onPay, group, groupLabel, onClearGroup }: {
    group?: string | null | undefined
    groupLabel?: string | undefined
    onClearGroup?: (() => void) | undefined
    switcher: ReactNode
    actions: ReactNode
    onEdit: (r: KassaTx) => void
    onDelete: (r: KassaTx) => void
    onReverse: (r: KassaTx) => void
    onReject: (r: KassaRequest) => void
    onPay: (r: KassaRequest) => void
    onEditRequest: (r: KassaRequest) => void
}) => {
    const { t } = useTranslation()
    const { cashier } = useKassaRoles()
    const period = usePeriod()
    const navigate = useNavigate()
    const [dir, setDir] = useState("all")
    const [kindF, setKindF] = useState("all")
    const [vehicle, setVehicle] = useState<number | null>(null)
    const byVehicle = group === "out_garaj"
    const { data: vehiclesData } = useGet<{ results?: { id: number; truck_number: string }[] | undefined } | { id: number; truck_number: string }[]>(VEHICLES_LIST, {
        params: { page_size: 10000 },
        enabled: byVehicle,
    })
    const vehicleList = Array.isArray(vehiclesData) ? vehiclesData : vehiclesData?.results ?? []
    const params = {
        ...period,
        ...usePaging(),
        dir: group || dir === "all" ? undefined : dir,
        kind: group || kindF === "all" ? undefined : kindF,
        group: group && group !== "all" ? group.split(":")[0] : undefined,
        category: group?.startsWith("in_kontragent:") ? undefined : group?.split(":")[1] || undefined,
        kontragent: group?.startsWith("in_kontragent:") ? group.split(":")[1] : undefined,
        vehicle: byVehicle && vehicle ? vehicle : undefined,
    }
    const { data, isLoading } = useGet<Paged<KassaTx>>(KV2_TRANSACTIONS, { params })
    // Filtr (dir/kind/mashina) yoki davr o'zgarsa 1-sahifaga qaytamiz (N7 aylanmalar jadvalidagidek). Birinchi yuklanish va davr
    // URL ga birinchi marta yozilishi — emas (`?page=2` havolasi saqlanadi). Guruh o'zgarishi index.tsx da (jadval qayta yaratiladi).
    const filterKey = `${dir}|${kindF}|${vehicle ?? ""}|${period.from_date ?? ""}|${period.to_date ?? ""}|${period.real ?? ""}`
    const prevKey = useRef(filterKey)
    useEffect(() => {
        const prev = prevKey.current
        prevKey.current = filterKey
        const [pDir, pKind, pVeh, pFrom, pTo, pReal] = prev.split("|")
        const [cDir, cKind, cVeh, , , cReal] = filterKey.split("|")
        const periodFirstWrite = pFrom === "" && pTo === "" && pDir === cDir && pKind === cKind && pVeh === cVeh && pReal === cReal
        if (prev === filterKey || periodFirstWrite) return
        navigate({ search: ((s: Record<string, unknown>) => ({ ...s, page: undefined })) as never })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterKey])
    const vst = useVstFinance()
    const filtered = !!group || dir !== "all" || kindF !== "all" || !!vehicle
    // "Erkin" so'rovlar serverda sahifalanadi: filtrsiz so'rov (son va kutilayotganlar soni; yorliq bilan bir xil kalit) + filtrlangan qatorlar
    // «Yana» bosilgan sahifalar soni filtr (tur/yo'nalish/guruh) o'zgarganda darhol 1 ga qaytadi (ortiqcha so'rovsiz)
    const looseKey = `${group ?? ""}|${dir}|${kindF}`
    const [more, setMore] = useState({ key: looseKey, pages: 1 })
    const loosePages = more.key === looseKey ? more.pages : 1
    const { pendingCount: pendingTotal } = useLooseRequests()
    const loose = useLooseRequests({ kinds: group ? [] : requestKindsFor(kindF, dir), pages: loosePages })
    const reqs = loose.rows
    const pendingCount = pendingTotal ?? 0
    const { mutate: post, isPending } = useKassaPost()
    const act = (url: string, ok: string) =>
        post(url, {}, { onSuccess: () => toast.success(ok), onError: (e: unknown) => toast.error(errorText(e)) })
    const rows = useMemo<KassaRow[]>(() => {
        const pend = group ? [] : (reqs ?? [])
            .filter((q) => kindF === "all" || requestKindFilter(q) === kindF)
            .map(requestRow)
            .filter((r) => dir === "all" || r.dir === dir)
        const list = [...pend, ...(data?.results ?? [])]
        if (group) return list.map((r) => ({ ...r, close: null }))
        const merged = mergeCloses(list, t("fin.kv2.close_turnover"))
        return dir === "all" ? merged : merged.filter((r) => r.dir === dir)
    }, [data, reqs, dir, kindF, group, t])
    const excelModal = useModal(EXCEL_MODAL)
    const detailModal = useModal(DETAIL_MODAL)
    const [detail, setDetail] = useState<KassaRow | null>(null)
    const openDetailModal = detailModal.openModal
    const openDetail = useCallback((r: KassaRow) => {
        setDetail(r)
        openDetailModal()
    }, [openDetailModal])

    const columns = useMemo<ColumnDef<KassaRow>[]>(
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
    return (
        <DataTable
            numeration
            loading={isLoading}
            columns={columns}
            data={rows}
            onRowClick={(r: KassaRow) => r.close && openDetail(r)}
            wrapperClassName="md:h-full flex flex-col"
            tableWrapperClassName="flex-1 min-h-0 overflow-auto"
            paginationProps={paginationProps(data?.total_pages)}
            rowAction={(row: KassaRow) => (
                <KassaRowAction row={row} cashier={cashier} isPending={isPending} act={act} openDetail={openDetail} onEdit={onEdit} onDelete={onDelete} onReverse={onReverse} onReject={onReject} onPay={onPay} />
            )}
            head={
                <Head
                    left={<>{switcher}{group && (
                        <Badge variant="secondary" className="gap-1.5 cursor-pointer" onClick={onClearGroup}>
                            {groupLabel}
                            <X size={12} />
                        </Badge>
                    )}{!!pendingCount && <Badge variant="orange">{t("fin.kv2.pending_n", { count: pendingCount })}</Badge>}{loose.hasMore && (
                        <Button size="sm" variant="outline" onClick={() => setMore({ key: looseKey, pages: loosePages + 1 })}>
                            {t("fin.kv2.requests_more", { defaultValue: "Yana {{count}} ta so'rov", count: Math.min(LOOSE_PAGE_SIZE, (loose.count ?? 0) - (reqs?.length ?? 0)) })} ({(loose.count ?? 0) - (reqs?.length ?? 0)})
                        </Button>
                    )}</>}
                    right={<>
                        {byVehicle && (
                            <Combobox
                                label={t("table.vehicle")}
                                options={vehicleList.map((v) => ({ id: v.id, name: v.truck_number }))}
                                value={vehicle}
                                setValue={(v) => setVehicle(v ? Number(v) : null)}
                                labelKey="name"
                                valueKey="id"
                                className="h-10 w-44"
                            />
                        )}
                        {group && data?.totals && (
                            <span className="text-sm whitespace-nowrap">
                                {t("fin.kv2.col_total")}: <b className="tabular-nums">{formatMoney(n(data.totals.net))} {t("page.som")}</b>
                            </span>
                        )}
                        {!group && <>
                            <Filter value={kindF} onChange={setKindF} options={kindFilters(t)} />
                            <Filter value={dir} onChange={setDir} options={[["all", t("fin.kv2.filter_in_out")], ["in", t("fin.kv2.filter_only_in")], ["out", t("fin.kv2.filter_only_out")]]} />
                        </>}
                        {vst && (
                            <label className="flex items-center gap-2 text-sm whitespace-nowrap cursor-pointer" title={t("fin.kv2.real_hint")}>
                                <Switch
                                    checked={!!period.real}
                                    onCheckedChange={(on) => navigate({ search: (prev: Record<string, unknown>) => ({ ...prev, real: on ? 1 : undefined }) } as never)}
                                />
                                {t("fin.kv2.real_toggle")}
                            </label>
                        )}
                        <Button onClick={() => excelModal.openModal()}>
                            <Download size={16} />
                            Excel
                        </Button>
                        <ExcelModal />
                        <CloseDetailModal row={detail} onReject={onReject} />
                        {actions}
                    </>}
                />
            }
        />
    )
}
