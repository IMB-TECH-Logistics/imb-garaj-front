import DeleteModal from "@/components/custom/delete-modal"
import { DataTable } from "@/components/ui/datatable"
import FilterSelect from "@/components/filter-fields/filter-select"
import { SETTINGS_ROLES, SETTINGS_USERS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useHasAction } from "@/constants/useUser"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"
import TableHeader from "../table-header"
import { useColumnsUsersTable } from "./users-cols"
import type { ListResponse } from '@/types/others'
import type { UserType } from '@/types/settings'
import { looseSearch } from "@/lib/router-search"

const UsersPage = () => {
    const search = useSearch({ strict: false })
    const navigate = useNavigate()
    const { t } = useTranslation()
    const roleFilter = (search as { role?: (string | number)[] | undefined }).role
    const { data: roles } = useGet<{ results?: { id: number; name: string }[] | undefined }>(SETTINGS_ROLES, {
        params: { page_size: 10000 },
    })
    const defaultApplied = useRef(false)
    useEffect(() => {
        if (defaultApplied.current || !roles?.results?.length) return
        defaultApplied.current = true
        if (roleFilter !== undefined) return
        const ids = roles.results.filter((r) => r.id !== 1).map((r) => r.id)
        if (!ids.length) return
        navigate({
            replace: true,
            search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, role: ids })),
        })
    }, [roles, roleFilter, navigate])
    const { data, isLoading } = useGet<ListResponse<UserType>>(SETTINGS_USERS, {
        params: {
            role__in: roleFilter?.length ? roleFilter.join(",") : undefined,
            search: search.first_name,
            page: search.page,
            page_size: search.page_size,
            ordering: search.ordering,
        },
    })
    const { getData, setData } = useGlobalStore()
    const item = getData<UserType>(SETTINGS_USERS)

    const { openModal: openDeleteModal } = useModal("delete")
    const hasControl = useHasAction("settings_users_control")
    const columns = useColumnsUsersTable()

    const handleDelete = (row: { original: UserType }) => {
        setData(SETTINGS_USERS, row.original)
        openDeleteModal()
    }
    const handleEdit = (item: UserType) => {
        navigate({ to: `/users/${item.id}/edit` })
    }
    return (
        <>
            <DataTable
                numeration
                manualSorting
                loading={isLoading}
                columns={columns}
                data={data?.results}
                onDelete={hasControl ? handleDelete : undefined}
                onEdit={hasControl ? ({ original }) => handleEdit(original) : undefined}
                paginationProps={{
                    totalPages: data?.total_pages,
                    paramName: "page",
                    pageSizeParamName: "page_size",
                }}
                head={
                    <TableHeader
                        fileName={t("nav.users")}
                        url="excel"
                        storeKey={hasControl ? SETTINGS_USERS : undefined}
                        searchKey="first_name"
                        pageKey="page"
                        onAdd={hasControl ? () => navigate({ to: "/users/create" }) : undefined}
                        count={data?.count}
                        extraLeft={
                            <FilterSelect
                                isMulti
                                filterKey="role"
                                options={roles?.results ?? []}
                                placeholder={t("form.user_role")}
                                wrapperClassname="min-w-[220px]"
                            />
                        }
                    />
                }
            />
            <DeleteModal
                path={SETTINGS_USERS}
                refetchKeys={[SETTINGS_USERS]}
                id={item?.id}
                name={
                    item ?
                        `${item.first_name} ${item.last_name} (${item.username})`
                    :   undefined
                }
            />
        </>
    )
}

export default UsersPage
