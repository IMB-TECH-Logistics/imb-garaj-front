import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { DataTable } from "@/components/ui/datatable"
import { SETTINGS_EXPENSES } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useSearch } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import TableHeader from "../table-header"
import AddExpensesModal from "./add-expenses"
import { useColumnsExpensesTable } from "./expenses-cols"
import type { ListResponse } from '@/types/others'
import type { VehicleRoleType } from '@/types/vehicle'
import type { UrlSearch } from "@/lib/router-search"

const ExpensesTypePage = () => {
    const { t } = useTranslation()
    const hasControl = useHasAction("settings_expense_types_control")
    const search = useSearch({ strict: false })
    const { data, isLoading } = useGet<ListResponse<VehicleRoleType>>(
        SETTINGS_EXPENSES,
        {
            params: {
                search: search.expense_type,
                page: search.page ,
                page_size: search.page_size,
                ordering: (search as UrlSearch).ordering
            },
        },
    )
    const { getData, setData } = useGlobalStore()
    const item = getData<VehicleRoleType>(SETTINGS_EXPENSES)

    const { openModal: openDeleteModal } = useModal("delete")
    const { openModal: openCreateModal } = useModal(`create`)
    const columns = useColumnsExpensesTable()

    const handleDelete = (row: { original: VehicleRoleType }) => {
        setData(SETTINGS_EXPENSES, row.original)
        openDeleteModal()
    }
    const handleEdit = (item: VehicleRoleType) => {
        setData(SETTINGS_EXPENSES, item)
        openCreateModal()
    }
    return (
        <>
            <DataTable
                loading={isLoading}
                columns={columns}
                data={data?.results}
                onDelete={hasControl ? handleDelete : undefined}
                onEdit={hasControl ? ({ original }) => handleEdit(original) : undefined}
                numeration
                manualSorting
                paginationProps={{
                    totalPages: data?.total_pages,
                    paramName: "page", 
                    pageSizeParamName: "page_size"
                    
                }}
                head={
                    <TableHeader
                        fileName={t("nav.expense_types")}
                        url="excel"
                        storeKey={hasControl ? SETTINGS_EXPENSES : undefined}
                        searchKey="expense_type"
                        pageKey="page"
                        count={data?.count}
                    />
                }
            />
            <DeleteModal path={SETTINGS_EXPENSES} id={item?.id} name={item?.name ? `«${item?.name}» ` : ""} />
            <Modal
                title={
                    item?.id ?
                        t("settings.expenses.edit_title")
                    :   t("settings.expenses.add_title")
                }
                modalKey="create"
            >
                <AddExpensesModal />
            </Modal>
        </>
    )
}

export default ExpensesTypePage
