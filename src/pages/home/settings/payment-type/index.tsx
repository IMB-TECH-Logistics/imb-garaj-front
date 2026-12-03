import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { DataTable } from "@/components/ui/datatable"
import { SETTINTS_PAYMENT_TYPE } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useSearch } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import TableHeader from "../table-header"
import AddPaymentTypeModal from "./add-payment"
import { useColumnsPaymentTable } from "./payment-cols"
import type { ListResponse } from '@/types/others'
import type { RolesType } from '@/types/settings/roles'
import type { UrlSearch } from "@/lib/router-search"

const PaymenTypePage = () => {
    const { t } = useTranslation()
    const hasControl = useHasAction("settings_payment_types_control")
    const search = useSearch({ strict: false })
    const { data, isLoading } = useGet<ListResponse<RolesType>>(
        SETTINTS_PAYMENT_TYPE,
        {
            params: {
                search: search.payment_type,
                page: search.page,
                page_size: search.page_size,
                ordering: (search as UrlSearch).ordering,
            },
        },
    )
    const { getData, setData } = useGlobalStore()
    const item = getData<RolesType>(SETTINTS_PAYMENT_TYPE)

    const { openModal: openDeleteModal } = useModal("delete")
    const { openModal: openCreateModal } = useModal(`create`)
    const columns = useColumnsPaymentTable()

    const handleDelete = (row: { original: RolesType }) => {
        setData(SETTINTS_PAYMENT_TYPE, row.original)
        openDeleteModal()
    }
    const handleEdit = (item: RolesType) => {
        setData(SETTINTS_PAYMENT_TYPE, item)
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
                manualSorting
                numeration
                paginationProps={{
                    totalPages: data?.total_pages,
                    paramName: "page",
                    pageSizeParamName: "page_size",
                }}
                head={
                    <TableHeader
                        fileName={t("nav.payment_types")}
                        url="excel"
                        storeKey={hasControl ? SETTINTS_PAYMENT_TYPE : undefined}
                        pageKey="page"
                        searchKey="payment_type"
                        count={data?.count}
                    />
                }
            />
            <DeleteModal path={SETTINTS_PAYMENT_TYPE} id={item?.id} name={item?.name ? `«${item?.name}» ` : ""} />
            <Modal
                title={
                    item?.id ?
                        t("settings.payment.edit_title")
                    :   t("settings.payment.add_title")
                }
                modalKey="create"
            >
                <AddPaymentTypeModal />
            </Modal>
        </>
    )
}

export default PaymenTypePage
