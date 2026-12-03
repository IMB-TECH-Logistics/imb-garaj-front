import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { DataTable } from "@/components/ui/datatable"
import { SETTINGS_ROLES } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useSearch } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import TableHeader from "../table-header"
import AddRolesModal from "./add-roles"
import { useColumnsRolesTable } from "./roles-cols"
import type { ListResponse } from '@/types/others'
import type { RolesType } from '@/types/settings/roles'
import type { UrlSearch } from "@/lib/router-search"

const RolesPage = () => {
    const { t } = useTranslation()
    const hasControl = useHasAction("settings_roles_control")
    const search = useSearch({ strict: false })
    const { data, isLoading } = useGet<ListResponse<RolesType>>(
        SETTINGS_ROLES,
        {
            params: {
                search: search.roles_search,
                page: search.page,
                page_size: search.page_size,
                ordering: (search as UrlSearch).ordering,
            },
        },
    )
    const { getData, setData } = useGlobalStore()
    const item = getData<RolesType>(SETTINGS_ROLES)

    const { openModal: openDeleteModal } = useModal("delete")
    const { openModal: openCreateModal } = useModal(`create`)
    const columns = useColumnsRolesTable()

    const handleDelete = (row: { original: RolesType }) => {
        setData(SETTINGS_ROLES, row.original)
        openDeleteModal()
    }
    const handleEdit = (item: RolesType) => {
        setData(SETTINGS_ROLES, item)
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
                    pageSizeParamName: "page_size",
                }}
                head={
                    <TableHeader
                        fileName={t("nav.roles")}
                        url="excel"
                        storeKey={hasControl ? SETTINGS_ROLES : undefined}
                        searchKey="roles_search"
                        pageKey="page"
                        count={data?.count}
                    />
                }
            />
            <DeleteModal
                path={SETTINGS_ROLES}
                id={item?.id}
                name={item?.name}
            />
            <Modal
                title={
                    item?.id ?
                        t("settings.roles.edit_title")
                    :   t("settings.roles.add_title")
                }
                modalKey="create"
                size="max-w-5xl"
            >
                <AddRolesModal />
            </Modal>
        </>
    )
}

export default RolesPage
