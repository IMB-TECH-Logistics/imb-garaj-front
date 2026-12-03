import ParamInput from "@/components/as-params/input"
import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { DataTable } from "@/components/ui/datatable"
import { SETTINGS_DRIVERS } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { formatMoney } from "@/lib/format-money"
import { useGlobalStore } from "@/store/global-store"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { PlusCircle, UserMinus, UserPlus } from "lucide-react"
import { usePost } from "@/hooks/usePost"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { useState } from "react"
import { format } from "date-fns"
import DismissDriverModal, { DISMISS_MODAL } from "./dismiss-modal"
import { useTranslation } from "react-i18next"
import AddDriverModal from "./add-driver"
import { useColumnsDriverTable } from "./driver-cols"
import type { DriversType } from '@/types/settings'
import type { ListResponse } from '@/types/others'
import { looseSearch } from "@/lib/router-search"
import type { UrlSearch } from "@/lib/router-search"

const Drivers = () => {
    const { t } = useTranslation()
    const hasControl = useHasAction("settings_drivers_control")
    const navigate = useNavigate()
    const search = useSearch({ strict: false })
    const dismissedView = (search as UrlSearch).dstatus === "dismissed"

    const { data, isLoading } = useGet<ListResponse<DriversType>>(
        SETTINGS_DRIVERS,
        {
            options: { refetchOnMount: "always" },
            params: {
                status: dismissedView ? "dismissed" : undefined,
                search: search.driver_search,
                page: search.page,
                page_size: search.page_size,
                ordering: (search as UrlSearch).ordering,
            },
        },
    )

    const { getData, setData, clearKey } = useGlobalStore()
    const item = getData<DriversType>(SETTINGS_DRIVERS)

    useModal("delete")
    const { openModal: openCreateModal } = useModal(`create`)
    const baseColumns = useColumnsDriverTable()
    const columns = dismissedView
        ? [
              ...baseColumns,
              {
                  id: "dismissed_at",
                  header: t("dismiss.date"),
                  cell: ({ row }: { row: { original: DriversType } }) => (row.original.dismissed_at ? format(new Date(row.original.dismissed_at), "dd.MM.yyyy") : "—"),
              },
              {
                  id: "dismiss_comment",
                  header: t("dismiss.comment"),
                  cell: ({ row }: { row: { original: DriversType } }) => row.original.dismiss_comment || <span className="text-muted-foreground">—</span>,
              },
          ]
        : baseColumns
    const { openModal: openDismiss } = useModal(DISMISS_MODAL)
    const [dismissing, setDismissing] = useState<DriversType | null>(null)
    const qc = useQueryClient()
    const { mutate: post, isPending: rehiring } = usePost()
    const rehire = (d: DriversType) =>
        post(`${SETTINGS_DRIVERS}/${d.id}/rehire`, {}, {
            onSuccess: () => {
                toast.success(t("dismiss.rehired"))
                qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("users/drivers") || String(q.queryKey[0]).startsWith("checkout/kassa-v2") })
            },
        })
    const setView = (v: "active" | "dismissed") =>
        navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, dstatus: v === "dismissed" ? "dismissed" : undefined, page: undefined })) })

    const handleEdit = (item: DriversType) => {
        setData(SETTINGS_DRIVERS, item)
        openCreateModal()
    }

    const handleAdd = () => {
        clearKey(SETTINGS_DRIVERS)
        openCreateModal()
    }

    const handleRowClick = (item: DriversType) => {
        navigate({
            to: "/manager-trips/$id",
            params: { id: item.id.toString() },
            search: {
                driver_id: item.id,
                name: `${item.first_name} ${item.last_name}`,
            } as never,
        })
    }

    return (
        <>
            <DataTable
                loading={isLoading}
                manualSorting
                numeration
                columns={columns}
                data={data?.results}
                onEdit={
                    hasControl && !dismissedView ?
                        ({ original }) => handleEdit(original)
                    :   undefined
                }
                rowAction={
                    hasControl ?
                        (d: DriversType) =>
                            dismissedView ? (
                                <Button size="sm" variant="outline" className="h-8 gap-1" disabled={rehiring} onClick={(e) => { e.stopPropagation(); rehire(d) }}>
                                    <UserPlus size={14} />
                                    {t("dismiss.rehire")}
                                </Button>
                            ) : (
                                <Button size="sm" variant="outline" className="h-8 gap-1 text-red-600" onClick={(e) => { e.stopPropagation(); setDismissing(d); openDismiss() }}>
                                    <UserMinus size={14} />
                                    {t("dismiss.action")}
                                </Button>
                            )
                    :   undefined
                }
                onRowClick={handleRowClick}
                head={
                    <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
                        <div className="flex items-center gap-2">
                            <h1 className="text-lg font-semibold">
                                {t("nav.drivers")}
                            </h1>

                            <Badge className="text-sm">
                                {formatMoney(data?.count ?? 0)}
                            </Badge>
                            <div className="ml-2 flex items-center gap-2">
                                <Switch
                                    id="drivers-archive"
                                    aria-label={t("status.archive")}
                                    checked={dismissedView}
                                    onCheckedChange={(checked) => setView(checked ? "dismissed" : "active")}
                                />
                                <Label htmlFor="drivers-archive" className="cursor-pointer whitespace-nowrap">
                                    {t("status.archive")}
                                </Label>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <ParamInput
                                searchKey="driver_search"
                                pageKey="page"
                            />

                            {hasControl && (
                                <Button
                                    className="flex items-center gap-2"
                                    onClick={handleAdd}
                                    icon={<PlusCircle size={18} />}
                                >
                                    {t("actions.add")}
                                </Button>
                            )}
                        </div>
                    </div>
                }
                paginationProps={{
                    totalPages: data?.total_pages,
                    paramName: "page",
                    pageSizeParamName: "page_size",
                }}
            />

            <DeleteModal
                path={SETTINGS_DRIVERS}
                refetchKeys={[SETTINGS_DRIVERS]}
                id={item?.id}
            />

            <Modal size="max-w-md" title={t("dismiss.title")} modalKey={DISMISS_MODAL}>
                <DismissDriverModal driver={dismissing} />
            </Modal>

            <Modal
                size="max-w-2xl"
                title={
                    item?.id ?
                        t("form.edit_driver")
                    :   t("form.add_driver")
                }
                modalKey="create"
            >
                <AddDriverModal />
            </Modal>
        </>
    )
}

export default Drivers
