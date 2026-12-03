import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { VEHICLE_DOCUMENTS } from "@/constants/api-endpoints"
import { useTranslation } from "react-i18next"
import TableHeader from "../table-header"

export const DocumentsHead = ({ hasControl, tab, onAdd, count, onlyAlerts, onToggleAlerts }: {
    hasControl: boolean
    tab: string
    onAdd: () => void
    count: number | undefined
    onlyAlerts: boolean
    onToggleAlerts: () => void
}) => {
    const { t } = useTranslation()
    return (
    <TableHeader
        fileName={t("nav.documents")}
        url="excel"
        storeKey={hasControl ? VEHICLE_DOCUMENTS : undefined}
        onAdd={
            hasControl && tab === "vehicles" ? onAdd : undefined
        }
        searchKey="documents_search"
        pageKey="page"
        count={count}
        extraLeft={
            <div className="flex items-center gap-2 shrink-0">
                <Switch id="doc-alert-switch" aria-label={t("documents_page.expired_only")} checked={onlyAlerts} onCheckedChange={onToggleAlerts} />
                <Label htmlFor="doc-alert-switch" className="cursor-pointer text-sm">
                    {t("documents_page.expired_only")}
                </Label>
            </div>
        }
    />
    )
}
