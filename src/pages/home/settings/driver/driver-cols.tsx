import { NoteButton } from "@/components/custom/note-button"
import { SETTINGS_DRIVERS } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { formatPhoneNumber } from "../customers/phone-number"
import { useTranslation } from "react-i18next"
import { formatExperience } from "@/lib/format-experience"
import { formatDriverLicense, formatPassportSerial } from "@/lib/format-driver-docs"
import type { DriversType } from '@/types/settings'
export const useColumnsDriverTable = () => {
    const { t } = useTranslation()
    const canEdit = useHasAction("settings_drivers_control")
    return useMemo<ColumnDef<DriversType>[]>(
        () => [
            {
                accessorKey: "first_name",
                header: t("form.first_name"),
                enableSorting: true,
            },
            {
                accessorKey: "last_name",
                header: t("form.last_name"),
                enableSorting: true,
            },
            {
                accessorKey: "phone_number",
                header: t("form.phone"),
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="min-w-[180px] w-[220px] truncate">
                        {formatPhoneNumber(row.original?.driver?.phone || t("settings.common.not_available"))}
                    </div>
                ),
            },
            {
                id: "relative_phone_1",
                header: t("form.relative_phone_1"),
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="min-w-[180px] w-[220px]">
                        <div className="truncate">
                            {formatPhoneNumber(row.original?.driver?.relative_phone_1 || "")}
                        </div>
                        {row.original?.driver?.relative_contact_1 && (
                            <div className="truncate text-xs text-muted-foreground">
                                {row.original.driver.relative_contact_1}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                id: "relative_phone_2",
                header: t("form.relative_phone_2"),
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="min-w-[180px] w-[220px]">
                        <div className="truncate">
                            {formatPhoneNumber(row.original?.driver?.relative_phone_2 || "")}
                        </div>
                        {row.original?.driver?.relative_contact_2 && (
                            <div className="truncate text-xs text-muted-foreground">
                                {row.original.driver.relative_contact_2}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                header: t("form.passport"),
                enableSorting: false,
                accessorFn: (row) => formatPassportSerial(row.driver?.passport_serial),
                cell: ({ row }) => {
                    return row.getValue("passport_number") || "-"
                },
                id: "passport_number",
            },
            {
                header: t("form.jshshir"),
                enableSorting: false,
                accessorFn: (row) => row.driver?.pinfl || "",
                cell: ({ row }) => {
                    return row.getValue("pinfl") || "-"
                },
                id: "pinfl",
            },
            {
                header: t("form.license_number"),
                enableSorting: false,
                accessorFn: (row) => formatDriverLicense(row.driver?.driver_license),
                cell: ({ row }) => {
                    return row.getValue("driver_license") || "-"
                },
                id: "driver_license",
            },
            {
                header: t("form.work_experience"),
                enableSorting: false,
                accessorFn: (row) =>
                    formatExperience(
                        t,
                        row.driver?.experience_months,
                        row.driver?.experience,
                    ),
                cell: ({ row }) => row.getValue("work_experience") as string,
                id: "work_experience",
            },
            {
                id: "can_go_abroad",
                header: t("form.can_go_abroad"),
                enableSorting: false,
                cell: ({ row }) =>
                    row.original?.driver?.can_go_abroad ?
                        <span className="font-medium text-emerald-600">{t("actions.yes")}</span>
                    :   <span className="text-muted-foreground">{t("actions.no")}</span>,
            },
            // {
            //     accessorKey: "is_active",
            //     header: "Aktiv",
            //     enableSorting: true,
            //     cell: ({ row }) => {
            //         const isActive = row.getValue("is_active")
            //         return isActive ? "Aktiv" : "Aktiv emas"
            //     },
            // },
            {
                id: "note",
                header: t("note.column"),
                enableSorting: false,
                cell: ({ row }) => (
                    <NoteButton
                        value={row.original.driver?.note}
                        url={`${SETTINGS_DRIVERS}/${row.original.id}`}
                        payload={(note) => ({ driver: { note } })}
                        refetchPrefix="users/drivers"
                        canEdit={canEdit}
                        title={`${row.original.first_name} ${row.original.last_name}`}
                    />
                ),
            },
        ],
        [t, canEdit],
    )
}
