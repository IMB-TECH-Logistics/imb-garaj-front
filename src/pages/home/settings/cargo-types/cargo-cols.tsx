import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import type { RolesType } from '@/types/settings/roles'

export const useColumnsCargoTable = () => {
    const { t } = useTranslation()
    return useMemo<ColumnDef<RolesType>[]>(
        () => [
            {
                accessorKey: "name",
                header: t("form.cargo_type"),
                enableSorting: true,
            },
        ],
        [t],
    )
}
