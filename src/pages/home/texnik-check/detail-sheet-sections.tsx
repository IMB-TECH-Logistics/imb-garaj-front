import { Button } from "@/components/ui/button"
import { SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { formatMoney } from "@/lib/format-money"
import { FileText, PackageMinus, SquarePen, Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { fmtDate } from "../ombor/utils"
import type { VehicleExpenseRow } from "./cols"
import { ExpenseBreakdown } from "./expense-breakdown"
import { Block } from "./detail-sheet-parts"

type RowProps = { row: VehicleExpenseRow }

export const DetailHeader = ({ row, isWarehouse }: RowProps & { isWarehouse: boolean }) => {
    const { t } = useTranslation()
    return (
        <SheetHeader>
            <div className="flex items-start gap-3 pr-6">
                <div className="size-11 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                    {isWarehouse ?
                        <PackageMinus size={22} />
                    :   <FileText size={22} />}
                </div>
                <div>
                    <SheetTitle className="text-lg leading-tight">
                        {t("wh.tech.detail_title")}
                    </SheetTitle>
                    <div className="text-xs text-muted-foreground mt-1">
                        {[
                            row.vehicle_name,
                            row.category_name,
                            fmtDate(row.date),
                        ].join(" · ")}
                    </div>
                </div>
            </div>
        </SheetHeader>
    )
}

export const DetailInfo = ({ row }: RowProps) => {
    const { t } = useTranslation()
    return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            <Block label={t("table.truck_plate")}>
                {row.vehicle_name || "—"}
            </Block>
            <Block label={t("form.expense_type")}>
                {row.category_name}
            </Block>
            <Block label={t("form.date")}>
                {fmtDate(row.date)}
            </Block>
            <Block label={t("table.responsible")}>
                {row.executor_name || "—"}
            </Block>
            <Block
                label={t("form.comment")}
                className="col-span-2 sm:col-span-4"
            >
                {row.comment || "—"}
            </Block>
        </div>
    )
}

export const GrandTotal = ({ row }: RowProps) => {
    const { t } = useTranslation()
    return (
        <div className="rounded-lg border-2 border-red-200 p-3 mt-4">
            <div className="text-xs text-muted-foreground mb-1">
                {t("texnik.breakdown.grand_total")}
            </div>
            <ExpenseBreakdown row={row} size="lg" />
            <div className="text-xs text-muted-foreground mt-2">
                {t("texnik.breakdown.kassa_hint")}
            </div>
        </div>
    )
}

export const SimpleAmount = ({ row }: RowProps) => {
    const { t } = useTranslation()
    return (
        <div className="rounded-lg bg-muted/60 p-3 mt-5">
            <div className="text-xs text-muted-foreground">
                {t("form.amount")}
            </div>
            <div className="text-base font-semibold tabular-nums text-red-600">
                {formatMoney(row.amount ?? 0)}{" "}
                {t("page.som")}
            </div>
        </div>
    )
}

type ActionsProps = RowProps & {
    onClose: () => void
    onEdit?: ((row: VehicleExpenseRow) => void) | undefined
    onDelete?: ((row: VehicleExpenseRow) => void) | undefined
}

export const DetailActions = ({ row, onClose, onEdit, onDelete }: ActionsProps) => {
    const { t } = useTranslation()
    return (
        <div className="flex items-center justify-end gap-3 mt-5">
            <Button variant="outline" onClick={onClose}>
                {t("actions.close")}
            </Button>
            {onDelete && (
                <Button
                    variant="destructive"
                    icon={<Trash2 size={16} />}
                    onClick={() => onDelete(row)}
                >
                    {t("actions.delete")}
                </Button>
            )}
            {onEdit && (
                <Button
                    icon={<SquarePen size={16} />}
                    onClick={() => onEdit(row)}
                >
                    {t("actions.edit")}
                </Button>
            )}
        </div>
    )
}
