import { todayDate } from "@/lib/today-iso"
import Modal from "@/components/custom/modal"
import { DataTable } from "@/components/ui/datatable"
import { MANAGERS_RUNS } from "@/constants/api-endpoints"
import { useRunFilterOptions } from "./loading-options"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useHasAction } from "@/constants/useUser"
import { useGlobalStore } from "@/store/global-store"
import { useSearch } from "@tanstack/react-router"
import ParamDateRange, { useDefaultRangeApplied } from "@/components/as-params/date-picker-range"
import { ParamCombobox } from "@/components/as-params/combobox"
import ParamYearMonth from "@/components/as-params/year-month-range"
import { useAccountingCols, ReysOrder } from "./cols"
import EditReysModal from "./edit-reys"
import BuxgalteriyaExcelModal, {
    useBuxgalteriyaExcelModal,
} from "./excel-modal"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Download } from "lucide-react"
import { useTranslation } from "react-i18next"
import type { ListResponse } from '@/types/others'
import { type UrlSearch } from "@/lib/router-search"

const BuxgalteriyaPage = () => {
    const search = useSearch({ strict: false }) as UrlSearch
    const { setData } = useGlobalStore()
    const { openModal } = useModal("edit-reys")
    const { openModal: openExcelModal } = useBuxgalteriyaExcelModal()

    const currentDate = todayDate()
    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
    const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)
    const defaultDateRange =
        !search?.from_date && !search?.to_date
            ? { from: startOfMonth, to: endOfMonth }
            : undefined

    const rangeReady = useDefaultRangeApplied()

    const {
        loadingOptions,
        unloadingOptions,
        clientOptions,
        cargoTypeOptions,
        paymentTypeOptions,
    } = useRunFilterOptions({
        from_date: search?.from_date,
        to_date: search?.to_date,
        search: search?.search,
        enabled: rangeReady,
    })

    const { data, isLoading } = useGet<ListResponse<ReysOrder>>(
        MANAGERS_RUNS,
        {
            enabled: rangeReady,
            params: {
                from_date: search?.from_date,
                to_date: search?.to_date,
                page: search?.page,
                page_size: search?.page_size,
                search: search?.search,
                client: search?.client,
                loading: search?.loading,
                unloading: search?.unloading,
                cargo_type: search?.cargo_type,
                payment_type: search?.payment_type,
                ordering: search?.ordering,
            },
        },
    )

    const columns = useAccountingCols()

    const comboStyle = {
        className: "!bg-background dark:!bg-secondary min-w-44 justify-start",
    }

    // PATCH /manager/orders/<pk>/ CONTROL: manager_flights_control yoki accounting_control
    const canEdit = useHasAction(["manager_flights_control", "accounting_control"])

    const handleEdit = (row: { original: ReysOrder }) => {
        setData(MANAGERS_RUNS, row.original)
        openModal()
    }

    const { t } = useTranslation()
    return (
        <div className="space-y-3">
            <DataTable
                columns={columns}
                loading={isLoading}
                data={data?.results || []}
                numeration
                manualSorting
                onEdit={canEdit ? handleEdit : undefined}
                paginationProps={{
                    totalPages: data?.total_pages,
                    paramName: "page",
                    pageSizeParamName: "page_size",
                    page_sizes: [25, 50, 100, 250, 500, 1000],
                }}
                head={
                    <div className="space-y-3 mb-3">
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                            <div className="flex items-center gap-2">
                                <h1 className="text-lg">{t("page.trips")}</h1>
                                <Badge>{data?.count ?? 0}</Badge>
                            </div>
                            <div className="flex items-center justify-end gap-3 flex-wrap">
                            <ParamCombobox
                                paramName="client"
                                options={clientOptions}
                                label={t("form.company_name")}
                                className="w-96"
                                addButtonProps={{
                                    className: "!bg-background dark:!bg-secondary min-w-72 justify-start",
                                }}
                            />
                            <ParamCombobox
                                paramName="loading"
                                options={loadingOptions}
                                label={t("form.loading_location")}
                                addButtonProps={comboStyle}
                            />
                            <ParamCombobox
                                paramName="unloading"
                                options={unloadingOptions}
                                label={t("form.unloading_location")}
                                addButtonProps={comboStyle}
                            />
                            <ParamCombobox
                                paramName="cargo_type"
                                options={cargoTypeOptions}
                                label={t("form.cargo_type")}
                                addButtonProps={comboStyle}
                            />
                            <ParamCombobox
                                paramName="payment_type"
                                options={paymentTypeOptions}
                                label={t("form.payment_type")}
                                addButtonProps={comboStyle}
                            />
                            <ParamYearMonth />
                            <ParamDateRange
                                from="from_date"
                                to="to_date"
                                defaultValue={defaultDateRange}
                                addButtonProps={{
                                    className: "!bg-background dark:!bg-secondary min-w-44 justify-start",
                                }}
                            />
                            <Button
                                icon={<Download width={16} />}
                                onClick={openExcelModal}
                            >
                                Excel
                            </Button>
                            </div>
                        </div>
                    </div>
                }
            />

            <Modal
                modalKey="edit-reys"
                title={t("fin.buxgalteriya.edit_reys_title")}
                size="max-w-4xl"
            >
                <EditReysModal />
            </Modal>

            <BuxgalteriyaExcelModal />
        </div>
    )
}

export default BuxgalteriyaPage
