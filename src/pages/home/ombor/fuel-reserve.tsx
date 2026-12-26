import { StatCard } from "@/pages/home/bank/bank-parts"
import { ParamCombobox } from "@/components/as-params/combobox"
import ParamDateRange from "@/components/as-params/date-picker-range"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/datatable"
import { WAREHOUSE_FUEL_RESERVE, WAREHOUSE_FUEL_RESERVE_MOVES } from "@/constants/api-endpoints"
import { useHasAction, useWarehouseOwner } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { formatMoney, formatMoneyText } from "@/lib/format-money"
import { useSearch } from "@tanstack/react-router"
import { Fuel, Plus, Wallet } from "lucide-react"
import { useTranslation } from "react-i18next"
import { useFuelMoveCols, useFuelProductCols } from "./fuel-reserve-cols"
import type { FuelMovesResponse, FuelReserveResponse } from "./fuel-reserve-types"
import ReceiptModal, { RECEIPT_MODAL_KEY } from "./receipt-modal"
import type { OmborSearchParams } from "./types"

type FuelSearch = OmborSearchParams & { vehicle?: number | undefined }

const FuelReserve = () => {
    const { t } = useTranslation()
    const search = useSearch({ strict: false }) as FuelSearch

    const { data: reserve, isLoading } = useGet<FuelReserveResponse>(WAREHOUSE_FUEL_RESERVE)
    const { data: moves, isLoading: movesLoading } = useGet<FuelMovesResponse>(
        WAREHOUSE_FUEL_RESERVE_MOVES,
        {
            params: {
                from: search.from_date,
                to: search.to_date,
                vehicle: search.vehicle,
                page: search.lpage,
                page_size: search.lpage_size,
            },
        },
    )
    const { data: vehicles } = useGet<{ id: number; name: string }[]>("selectable/vehicle", {
        params: { model_name: "vehicle" },
    })

    const isOwner = useWarehouseOwner()
    const hasControl = useHasAction("warehouse_control")
    const canReceive = isOwner && hasControl
    const { openModal: openReceipt } = useModal(RECEIPT_MODAL_KEY)

    const productCols = useFuelProductCols()
    const moveCols = useFuelMoveCols()
    const unit = reserve?.products[0]?.unit ?? ""
    const summary = moves?.summary

    return (
        <div className="flex flex-col w-full gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <StatCard
                    icon={<Fuel size={20} />}
                    tone="bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                    label={t("wh.fuel.total_qty")}
                    value={`${formatMoneyText(reserve?.total_qty ?? 0)} ${unit}`}
                />
                <StatCard
                    icon={<Wallet size={20} />}
                    tone="bg-primary/10 text-primary"
                    label={t("wh.fuel.total_value")}
                    value={`${formatMoneyText(reserve?.total_value ?? 0)} ${t("page.som")}`}
                />
            </div>

            <DataTable
                numeration
                loading={isLoading}
                columns={productCols}
                data={reserve?.products}
                className="min-w-[560px]"
                head={
                    <div className="flex justify-between items-center gap-3 mb-3 flex-wrap">
                        <div className="flex items-center gap-2">
                            <h1 className="text-lg">{t("wh.fuel.title")}</h1>
                            <Badge>{reserve?.products.length ?? 0}</Badge>
                        </div>
                        {canReceive && (
                            <Button icon={<Plus size={16} />} onClick={openReceipt}>
                                {t("wh.receipt.title")}
                            </Button>
                        )}
                    </div>
                }
            />

            <DataTable
                loading={movesLoading}
                columns={moveCols}
                data={moves?.results}
                height="h-40"
                className="min-w-[900px]"
                paginationProps={{
                    totalPages: moves?.total_pages,
                    paramName: "lpage",
                    pageSizeParamName: "lpage_size",
                }}
                head={
                    <div className="flex flex-col gap-3 mb-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg">{t("wh.fuel.moves")}</h2>
                            <div className="ml-auto flex flex-wrap items-center gap-2">
                                <ParamDateRange
                                    from="from_date"
                                    to="to_date"
                                    addButtonProps={{
                                        className: "!bg-background dark:!bg-secondary min-w-32 justify-start",
                                    }}
                                />
                                <ParamCombobox
                                    paramName="vehicle"
                                    options={vehicles ?? []}
                                    valueKey="id"
                                    labelKey="name"
                                    label={t("form.truck_number")}
                                    asloClear={["lpage"]}
                                    addButtonProps={{
                                        className: "!bg-background dark:!bg-secondary",
                                    }}
                                />
                            </div>
                        </div>
                        {summary && (
                            <div className="rounded-lg bg-muted/60 p-3 text-sm flex flex-col gap-1">
                                <div className="flex flex-wrap gap-x-6 gap-y-1 tabular-nums">
                                    <span>
                                        {t("wh.fuel.kirim")}: <b>{formatMoney(summary.kirim_qty)} {unit}</b>
                                    </span>
                                    <span>
                                        {t("wh.fuel.chiqim")}: <b>{formatMoney(summary.chiqim_qty)} {unit}</b>
                                    </span>
                                </div>
                                {!!summary.by_vehicle.length && (
                                    <>
                                        <div className="text-xs text-muted-foreground mt-1">
                                            {t("wh.fuel.by_vehicle")}
                                        </div>
                                        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-0.5">
                                            {summary.by_vehicle.map((v) => (
                                                <li key={v.vehicle} className="flex justify-between gap-3 tabular-nums">
                                                    <span className="truncate">{v.vehicle_number}</span>
                                                    <span className="font-medium whitespace-nowrap">
                                                        {formatMoney(v.qty)} {unit}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                }
            />

            {canReceive && <ReceiptModal initialProduct={reserve?.products[0]?.id} />}
        </div>
    )
}

export default FuelReserve
