import { ParamCombobox } from "@/components/as-params/combobox"
import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/datatable"
import {
    TECHNICAL_INSPECT,
    TECHNICAL_INSPECT_INSTALLED,
} from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useNavigate, useSearch } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"
import { Plus } from "lucide-react"
import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import ItemDetailSheet from "../ombor/items/detail-sheet"
import AddExpenseModal from "./add-expense"
import { type VehicleExpenseRow } from "./cols"
import ExpenseDetailSheet from "./detail-sheet"
import { TexnikTabs } from "./spend-tab"
import { GarageStateCell } from "./vehicles-tab-parts"
import { VehicleItemsSheet } from "./vehicles-items-sheet"
import type { InstalledPage, VehicleRow } from "./vehicles-tab-types"

const VehiclesTab = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const search = useSearch({ strict: false }) as Record<string, unknown>
    const status = search.ti_status === "expired" || search.ti_status === "soon" ? search.ti_status : undefined
    const kind = search.ti_kind === "trailer" ? "trailer" : "truck"
    const [openId, setOpenId] = useState<number | null>(null)
    const [expense, setExpense] = useState<VehicleExpenseRow | null>(null)
    const [addVehicle, setAddVehicle] = useState<number | undefined>(undefined)
    const { setData, getData, clearKey } = useGlobalStore()
    const { openModal } = useModal("add-expense")
    const { openModal: openDeleteModal } = useModal("delete")
    const canControl = useHasAction("manager_tech_check_control")
    const currentExpense = getData<VehicleExpenseRow>(TECHNICAL_INSPECT)

    const addExpense = (vehicleId?: number) => {
        clearKey(TECHNICAL_INSPECT)
        setAddVehicle(vehicleId)
        openModal()
    }

    const editExpense = (row: VehicleExpenseRow) => {
        setExpense(null)
        setData(TECHNICAL_INSPECT, row)
        setAddVehicle(undefined)
        openModal()
    }
    const deleteExpense = (row: VehicleExpenseRow) => {
        setData(TECHNICAL_INSPECT, row)
        openDeleteModal()
    }

    const itemId = typeof search.item === "number" ? search.item : search.item ? Number(search.item) : undefined

    // Sahifalash serverda: `kind` ham serverda filtrlanadi (butun park bir so'rovda kelmaydi).
    const { data, isLoading } = useGet<InstalledPage>(TECHNICAL_INSPECT_INSTALLED, {
        params: {
            vehicle_search: search.vehicle_search || undefined,
            status,
            kind,
            page: search.page || 1,
            page_size: search.page_size || 50,
        },
    })

    const columns = useMemo<ColumnDef<VehicleRow>[]>(
        () => [
            {
                accessorKey: "truck_number",
                header: t("wh.plate"),
                cell: ({ row }) => (
<span className="font-medium whitespace-nowrap">{row.original.truck_number}</span>
                ),
            },
            {
                accessorKey: "driver_name",
                header: t("texnik.vehicles.driver"),
                cell: ({ row }) => row.original.driver_name || "—",
            },
            {
                id: "garage_state",
                header: t("texnik.vehicles.state"),
                cell: ({ row }) => <GarageStateCell row={row.original} canControl={canControl} />,
            },
            {
                id: "items",
                header: t("texnik.vehicles.installed"),
                cell: ({ row }) => row.original.items.length || "—",
            },
            {
                id: "alerts",
                header: t("texnik.vehicles.status"),
                cell: ({ row }) => (
                    <div className="flex flex-wrap gap-1.5">
                        {row.original.expired > 0 && (
                            <Badge className="bg-red-600/15 text-red-600 hover:bg-red-600/15">
                                {t("texnik.vehicles.expired_count", { count: row.original.expired })}
                            </Badge>
                        )}
                        {row.original.expiring > 0 && (
                            <Badge className="bg-amber-500/15 text-amber-600 hover:bg-amber-500/15">
                                {t("texnik.vehicles.soon_count", { count: row.original.expiring })}
                            </Badge>
                        )}
                        {!row.original.expired && !row.original.expiring && (
                            <span className="text-muted-foreground">—</span>
                        )}
                    </div>
                ),
            },
        ],
        [t, canControl],
    )

    const rows = useMemo(() => data?.results ?? [], [data])
    const openRow = rows.find((r) => r.id === openId) ?? null

    const setItem = (lot?: number) =>
        navigate({
            search: (prev: Record<string, unknown>) => ({ ...prev, item: lot }),
        } as never)

    return (
        <>
            <DataTable
                numeration
                loading={isLoading}
                columns={columns}
                data={rows}
                paginationProps={{
                    totalPages: data?.total_pages,
                    paramName: "page",
                    pageSizeParamName: "page_size",
                }}
                onRowClick={(row) => setOpenId(row.id)}
                head={
                    <div className="mb-3 flex items-center justify-end gap-3 flex-wrap">
                        <div className="mr-auto">
                            <TexnikTabs />
                        </div>
                        <ParamCombobox
                            paramName="ti_status"
                            isSearch={false}
                            label={t("texnik.vehicles.all")}
                            options={[
                                { id: "all", name: t("texnik.vehicles.all") },
                                { id: "expired", name: t("texnik.vehicles.expired") },
                                { id: "soon", name: t("texnik.vehicles.soon") },
                            ]}
                            addButtonProps={{
                                className: "!bg-background dark:!bg-secondary min-w-44 justify-start",
                            }}
                        />
                        {canControl && (
                            <Button onClick={() => addExpense()}>
                                <Plus size={16} />
                                {t("actions.add")}
                            </Button>
                        )}
                    </div>
                }
            />
            <VehicleItemsSheet
                row={itemId || expense ? null : openRow}
                onClose={() => setOpenId(null)}
                onOpenItem={(lot) => setItem(lot)}
                onOpenExpense={setExpense}
                onAddExpense={canControl ? addExpense : undefined}
            />
            <ExpenseDetailSheet
                row={expense}
                onClose={() => setExpense(null)}
                onEdit={canControl ? editExpense : undefined}
                onDelete={canControl ? deleteExpense : undefined}
            />
            <Modal
                modalKey="add-expense"
                title={currentExpense?.id ? t("page.edit_expense_modal") : t("page.add_expense_modal")}
                size="max-w-2xl"
            >
                <AddExpenseModal vehicleId={addVehicle} />
            </Modal>
            <DeleteModal
                path={TECHNICAL_INSPECT}
                id={currentExpense?.id}
                refetchKeys={[TECHNICAL_INSPECT_INSTALLED]}
                onSuccessAction={() => {
                    clearKey(TECHNICAL_INSPECT)
                    setExpense(null)
                }}
            />
            <ItemDetailSheet itemId={itemId} onClose={() => setItem(undefined)} />
        </>
    )
}

export default VehiclesTab
