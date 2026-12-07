import { DataTable } from "@/components/ui/datatable"
import { OWNER_VEHICLE_EXPENSES } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { keepPreviousData } from "@tanstack/react-query"
import { ColumnDef } from "@tanstack/react-table"
import { useEffect, useMemo, useRef, useState } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useTranslation } from "react-i18next"
import { ExpenseItem, VehicleExpenseGroup, VehicleGroupRow, ExpensePage, VehicleKind, SOURCE_LABEL_KEY, toNum, Money, useReportParams } from "./investor-report-parts"
import { looseSearch, type UrlSearch } from "@/lib/router-search"

export const VehicleExpenses = ({ vehicleId, kind }: { vehicleId?: string | number | undefined; kind?: VehicleKind | undefined }) => {
    const { t } = useTranslation()
    const params = useReportParams(vehicleId, kind)
    const search = useSearch({ strict: false }) as UrlSearch
    const navigate = useNavigate()
    const ready = !!params.from_date && !!params.to_date
    const [openVehicle, setOpenVehicle] = useState<VehicleExpenseGroup | null>(null)

    // Davr/egasi o'zgarsa jadval 1-sahifaga qaytadi
    const filterKey = [params.from_date, params.to_date, params.owner, params.vehicle_id, params.kind].join("|")
    const firstFilterRun = useRef(true)
    useEffect(() => {
        if (firstFilterRun.current) {
            firstFilterRun.current = false
            return
        }
        navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, vx_page: undefined, vxd_page: undefined })), replace: true })
        setOpenVehicle(null)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterKey])

    // Bitta mashina (mashina sahifasi): xarajat qatorlari sahifalab; umumiy ko'rinish: mashina jamilari sahifalab
    const { data: listPage, isLoading } = useGet<ExpensePage<ExpenseItem | VehicleGroupRow>>(OWNER_VEHICLE_EXPENSES, {
        params: { ...params, group: vehicleId ? undefined : "vehicle", page: search?.vx_page ?? 1, page_size: search?.vx_page_size },
        enabled: ready,
        options: { placeholderData: keepPreviousData },
    })
    // Tanlangan mashinaning xarajatlari — faqat oyna ochilganda, sahifalab
    const { data: detailPage, isLoading: detailLoading } = useGet<ExpensePage<ExpenseItem>>(OWNER_VEHICLE_EXPENSES, {
        params: { ...params, vehicle_id: openVehicle?.id, page: search?.vxd_page ?? 1, page_size: search?.vxd_page_size },
        enabled: ready && !vehicleId && !!openVehicle,
        options: { placeholderData: keepPreviousData },
    })

    const items = vehicleId ? ((listPage?.results ?? []) as ExpenseItem[]) : []

    const columns = useMemo<ColumnDef<ExpenseItem>[]>(
        () => [
            { header: t("form.date"), accessorKey: "date" },
            ...(vehicleId ?
                []
            :   [{
                    header: t("vst.vehicle_short"),
                    accessorKey: "truck_number",
                } as ColumnDef<ExpenseItem>]),
            {
                header: t("table.type"),
                accessorKey: "category",
                cell: ({ row }) => <span className="font-medium">{row.original.category}</span>,
            },
            {
                header: t("form.amount"),
                accessorKey: "amount",
                cell: ({ row }) => <Money value={row.original.amount} tone="expense" />,
            },
            {
                header: t("table.source"),
                accessorKey: "source",
                cell: ({ row }) => (
                    <span className="text-xs bg-muted py-0.5 px-2 rounded-sm">
                        {SOURCE_LABEL_KEY[row.original.source] ? t(SOURCE_LABEL_KEY[row.original.source]) : row.original.source}
                    </span>
                ),
            },
            {
                header: t("form.comment"),
                accessorKey: "comment",
                cell: ({ row }) => (
                    <span className="text-muted-foreground">{row.original.comment || "—"}</span>
                ),
            },
        ],
        [vehicleId, t],
    )

    // Mashina jami — backend `group=vehicle` (brauzerda qayta yig'ilmaydi; GARAJ-02-BIZ-169 / 03-BIZ-90)
    const vehicles = useMemo<VehicleExpenseGroup[]>(
        () =>
            vehicleId ?
                []
            :   ((listPage?.results ?? []) as VehicleGroupRow[]).map((v) => ({
                    id: v.vehicle,
                    truck_number: v.truck_number,
                    count: v.count,
                    total: toNum(v.total),
                })),
        [listPage?.results, vehicleId],
    )

    const vehicleColumns = useMemo<ColumnDef<VehicleExpenseGroup>[]>(
        () => [
            {
                header: t("vst.vehicle_short"),
                accessorKey: "truck_number",
                cell: ({ row }) => <span className="font-medium">{row.original.truck_number}</span>,
            },
            { header: t("fin.inv.expenses_count"), accessorKey: "count" },
            {
                header: t("table.total_expense"),
                accessorKey: "total",
                cell: ({ row }) => <Money value={row.original.total} tone="expense" />,
            },
        ],
        [t],
    )

    if (vehicleId) {
        return (
            <div className="space-y-3">
                <DataTable
                    columns={columns}
                    data={items}
                    loading={isLoading}
                    numeration
                    paginationProps={{ totalPages: listPage?.total_pages, paramName: "vx_page", pageSizeParamName: "vx_page_size" }}
                />
            </div>
        )
    }

    const openedItems = detailPage?.results ?? []
    const detailColumns = columns.filter(
        (c) => (c as { accessorKey?: string | undefined }).accessorKey !== "truck_number",
    )

    return (
        <div className="space-y-3">
            <DataTable
                columns={vehicleColumns}
                data={vehicles}
                loading={isLoading}
                numeration
                paginationProps={{ totalPages: listPage?.total_pages, paramName: "vx_page", pageSizeParamName: "vx_page_size" }}
                onRowClick={(row: VehicleExpenseGroup) => {
                    navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, vxd_page: undefined })), replace: true })
                    setOpenVehicle(row)
                }}
            />
            {/* Jami — backend `total` (brauzerda qayta yig'ilmaydi; GARAJ-02-BIZ-169) */}
            {listPage?.total != null && (
                <div className="flex items-center justify-end gap-3 px-2 text-sm font-semibold" data-testid="vehicle-expenses-total">
                    <span>{t("page.total")}</span>
                    <Money value={toNum(listPage.total)} tone="expense" />
                </div>
            )}
            <Sheet open={!!openVehicle} onOpenChange={(open) => !open && setOpenVehicle(null)}>
                <SheetContent side="right" className="w-full sm:max-w-3xl overflow-y-auto">
                    <SheetHeader>
                        <SheetTitle className="flex items-center gap-3">
                            {openVehicle?.truck_number}
                            {openVehicle && <Money value={openVehicle.total} tone="expense" />}
                        </SheetTitle>
                    </SheetHeader>
                    <div className="mt-4">
                        <DataTable
                            columns={detailColumns}
                            data={openedItems}
                            loading={detailLoading}
                            numeration
                            paginationProps={{ totalPages: detailPage?.total_pages, paramName: "vxd_page", pageSizeParamName: "vxd_page_size" }}
                        />
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    )
}
