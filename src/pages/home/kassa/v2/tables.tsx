import { DataTable } from "@/components/ui/datatable"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useVstFinance } from "@/hooks/use-vst-finance"
import { useNavigate } from "@tanstack/react-router"
import { ReactNode, useCallback, useMemo, useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import {
    errorText,
    KassaRequest,
    KassaTx,
    KV2_TRANSACTIONS,
    KV2_TX_CATEGORIES,
    VEHICLES_LIST,
    useLooseRequests,
    Paged,
    useKassaPost,
    useKassaRoles,
    usePeriod,
} from "./api"
import { EXCEL_MODAL } from "./excel-modal"
import { usePaging, paginationProps } from "./table-utils"
import { KassaRow, requestKindsFor } from "./kassa-rows"
import { DETAIL_MODAL } from "./close-detail-modal"
import { KassaRowAction } from "./kassa-row-action"
import { KassaTableHead } from "./kassa-table-head"
import { buildKassaRows, kassaTxParams, useResetPageOnFilter } from "./kassa-table-utils"
import { useKassaColumns } from "./use-kassa-columns"
export { CloseLines } from "./table-cells"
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
    const [category, setCategory] = useState<string | null>(null)
    const txFilter = kassaTxParams(group, dir, kindF, vehicle, byVehicle)
    const params = {
        ...period,
        ...usePaging(),
        ...txFilter,
        category_name: category ?? undefined,
    }
    const { data, isLoading } = useGet<Paged<KassaTx>>(KV2_TRANSACTIONS, { params })
    const { data: categoryNames } = useGet<string[]>(KV2_TX_CATEGORIES, { params: { ...period, ...txFilter } })
    useResetPageOnFilter(dir, kindF, `${vehicle ?? ""}/${category ?? ""}`, period, navigate as never)
    const vst = useVstFinance()
    const filtered = !!group || dir !== "all" || kindF !== "all" || !!vehicle || !!category
    // "Erkin" so'rovlar serverda sahifalanadi: filtrsiz so'rov (son va kutilayotganlar soni; yorliq bilan bir xil kalit) + filtrlangan qatorlar
    // «Yana» bosilgan sahifalar soni filtr (tur/yo'nalish/guruh) o'zgarganda darhol 1 ga qaytadi (ortiqcha so'rovsiz)
    const looseKey = `${group ?? ""}|${dir}|${kindF}|${category ?? ""}`
    const [more, setMore] = useState({ key: looseKey, pages: 1 })
    const loosePages = more.key === looseKey ? more.pages : 1
    const { pendingCount: pendingTotal } = useLooseRequests()
    const loose = useLooseRequests({ kinds: group ? [] : requestKindsFor(kindF, dir), pages: loosePages, category: category ?? undefined })
    const reqs = loose.rows
    const { mutate: post, isPending } = useKassaPost()
    const act = (url: string, ok: string) =>
        post(url, {}, { onSuccess: () => toast.success(ok), onError: (e: unknown) => toast.error(errorText(e)) })
    const rows = useMemo<KassaRow[]>(
        () => buildKassaRows(group, reqs, kindF, dir, data?.results ?? [], t("fin.kv2.close_turnover")),
        [data, reqs, dir, kindF, group, t],
    )
    const excelModal = useModal(EXCEL_MODAL)
    const detailModal = useModal(DETAIL_MODAL)
    const [detail, setDetail] = useState<KassaRow | null>(null)
    const openDetailModal = detailModal.openModal
    const openDetail = useCallback((r: KassaRow) => {
        setDetail(r)
        openDetailModal()
    }, [openDetailModal])

    const columns = useKassaColumns(t, vst, filtered, openDetail)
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
                <KassaTableHead
                    switcher={switcher} actions={actions} group={group} groupLabel={groupLabel} onClearGroup={onClearGroup}
                    pendingCount={pendingTotal ?? 0} hasMore={loose.hasMore} remaining={(loose.count ?? 0) - (reqs?.length ?? 0)}
                    onMore={() => setMore({ key: looseKey, pages: loosePages + 1 })}
                    byVehicle={byVehicle} vehicleList={vehicleList} vehicle={vehicle} setVehicle={setVehicle}
                    categoryNames={categoryNames} category={category} setCategory={setCategory}
                    totals={data?.totals} kindF={kindF} setKindF={setKindF} dir={dir} setDir={setDir}
                    vst={vst} real={period.real} navigate={navigate as never} onExcel={() => excelModal.openModal()}
                    detail={detail} onReject={onReject}
                />
            }
        />
    )
}
