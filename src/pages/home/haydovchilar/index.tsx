import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/datatable"
import { DRIVERS_LIST } from "@/constants/api-endpoints"
import DriverFormPage from "./driver-form-page"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import DismissDriverModal, { DISMISS_MODAL } from "@/pages/home/settings/driver/dismiss-modal"
import { PlusCircle, UserMinus } from "lucide-react"
import { useState } from "react"
import { formatMoney } from "@/lib/format-money"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { DriverRow, useCols } from "./list-cols"

import type { DriversType } from '@/types/settings'
import { looseSearch } from "@/lib/router-search"
import type { UrlSearch } from "@/lib/router-search"

/** Column defs expose `accessorKey` only on some variants. */
type ColKey = { accessorKey?: string | undefined }



export default function HaydovchilarList() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const search = useSearch({ strict: false })
    const allCols = useCols()

    const { data, isLoading } = useGet<DriverRow[]>(DRIVERS_LIST, {
        params: { search: search.driver_search },
    })

    const rows = data ?? []
    // GARAJ-07-SEC-17: oylik ruxsati yo'q rolga maydon javobda kelmaydi — 0 emas, ustun yashirin
    const showSalary = !rows.length || rows.some((r) => r.salary_due_uzs !== undefined)
    const cols = useMemo(
        () => (showSalary ? allCols : allCols.filter((c) => (c as ColKey).accessorKey !== "salary_due_uzs")),
        [allCols, showSalary],
    )

    const hasControl = useHasAction("hr_drivers_control")
    const { openModal: openDismiss } = useModal(DISMISS_MODAL)
    const [dismissing, setDismissing] = useState<DriversType | null>(null)
    const handleAdd = () =>
        navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, form: "create" })) })

    const handleEdit = (row: DriverRow) =>
        navigate({
            to: "/haydovchilar/$id",
            params: { id: row.id.toString() },
            search: { name: row.full_name, edit: "1" } as never,
        })

    if ((search as UrlSearch).form === "create" && hasControl) {
        return (
            <DriverFormPage
                onBack={() =>
                    navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, form: undefined })) })
                }
                onSaved={(id) =>
                    id ?
                        navigate({ to: "/haydovchilar/$id", params: { id: String(id) } })
                    :   navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, form: undefined })) })
                }
            />
        )
    }

    const handleRowClick = (row: DriverRow) => {
        navigate({
            to: "/haydovchilar/$id",
            params: { id: row.id.toString() },
            search: { name: row.full_name } as never,
        })
    }

    return (
        <>
        <DataTable
            loading={isLoading}
            columns={cols}
            data={rows}
            onEdit={hasControl ? ({ original }) => handleEdit(original) : undefined}
            rowAction={
                hasControl ?
                    (d: DriverRow) => (
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1 text-red-600"
                            onClick={(e) => {
                                e.stopPropagation()
                                setDismissing(d as unknown as DriversType)
                                openDismiss()
                            }}
                        >
                            <UserMinus size={14} />
                            {t("dismiss.action")}
                        </Button>
                    )
                :   undefined
            }
            paginationProps={{
                page_sizes: [25, 50, 100, 250, 500],
                PageSize: 50,
            }}
            numeration
            onRowClick={handleRowClick}
            head={
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <h1 className="text-xl font-semibold">{t("nav.drivers")}</h1>
                        <Badge className="text-sm">
                            {formatMoney(rows.length)}
                        </Badge>
                    </div>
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
            }
        />

        <Modal size="max-w-md" title={t("dismiss.title")} modalKey={DISMISS_MODAL}>
            <DismissDriverModal driver={dismissing} />
        </Modal>

        </>
    )
}
