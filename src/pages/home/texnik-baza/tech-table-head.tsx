import { TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useTranslation } from "react-i18next"
import type { TechKind } from "./types"

export const TechTableHead = ({ kind }: { kind: TechKind }) => {
    const { t } = useTranslation()
    return (
<TableHeader>
    <TableRow>
        <TableHead>{t("tb.plate")}</TableHead>
        <TableHead>
            {kind === "truck" ?
                t("tb.trailer")
            :   t("tb.truck")}
        </TableHead>
        {kind === "truck" && (
            <TableHead>{t("tb.driver")}</TableHead>
        )}
        {kind === "trailer" && (
            <TableHead>{t("tb.capacity_tons")}</TableHead>
        )}
        <TableHead>{t("tb.tires")}</TableHead>
        <TableHead>{t("tb.oil")}</TableHead>
        <TableHead>{t("tb.inspection")}</TableHead>
    </TableRow>
</TableHeader>
    )
}
