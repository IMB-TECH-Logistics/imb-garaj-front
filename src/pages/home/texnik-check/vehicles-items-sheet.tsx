import ParamYearMonth from "@/components/as-params/year-month-range"
import { Button } from "@/components/ui/button"
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { formatMoney, formatNumber } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { Plus } from "lucide-react"
import { useTranslation } from "react-i18next"
import { fmtDate, toNumber } from "../ombor/utils"
import { type VehicleExpenseRow } from "./cols"
import type { VehicleRow } from "./vehicles-tab-types"
import { StatusBadge, VehicleExpenses } from "./vehicles-tab-parts"

export const VehicleItemsSheet = ({
    row,
    onClose,
    onOpenItem,
    onOpenExpense,
    onAddExpense,
}: {
    row: VehicleRow | null
    onClose: () => void
    onOpenItem: (lot: number) => void
    onOpenExpense: (row: VehicleExpenseRow) => void
    onAddExpense?: ((vehicleId: number) => void) | undefined
}) => {
    const { t } = useTranslation()
    return (
        <Sheet open={!!row} onOpenChange={(open) => !open && onClose()}>
            <SheetContent side="right" className="w-full sm:max-w-4xl overflow-y-auto">
                <SheetHeader>
                    <SheetTitle>
                        {row?.truck_number}
                        {row?.driver_name && (
                            <span className="ml-2 text-sm font-normal text-muted-foreground">
                                {row.driver_name}
                            </span>
                        )}
                    </SheetTitle>
                </SheetHeader>
                <div className="mt-4 mb-3 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{t("texnik.tab_expenses")}</h3>
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                        <ParamYearMonth />
                        {row && onAddExpense && (
                            <Button size="sm" onClick={() => onAddExpense(row.id)}>
                                <Plus size={16} />
                                {t("actions.add")}
                            </Button>
                        )}
                    </div>
                </div>
                {row && <VehicleExpenses vehicleId={row.id} onOpen={onOpenExpense} />}
                <h3 className="mt-6 text-sm font-semibold">{t("texnik.vehicles.installed")}</h3>
                {row && row.items.length === 0 ?
                    <p className="py-8 text-center text-sm text-muted-foreground">
                        {t("texnik.vehicles.empty")}
                    </p>
                :   <Table className="mt-2">
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t("wh.product")}</TableHead>
                                <TableHead>{t("form.quantity")}</TableHead>
                                <TableHead className="text-right">{t("form.amount")}</TableHead>
                                <TableHead>{t("texnik.vehicles.installed_at")}</TableHead>
                                <TableHead>{t("texnik.vehicles.expires_at")}</TableHead>
                                <TableHead>{t("texnik.vehicles.status")}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {row?.items.map((item) => (
                                <TableRow
                                    key={item.withdrawal}
                                    className={cn(item.factory_number && "cursor-pointer")}
                                    onClick={() => item.factory_number && onOpenItem(item.lot)}
                                >
                                    <TableCell>
                                        <div className="font-medium">{item.product_name}</div>
                                        {item.factory_number && (
                                            <div className="font-mono text-xs text-muted-foreground">
                                                {item.factory_number}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell className="whitespace-nowrap">
                                        {formatNumber(toNumber(item.quantity))} {item.unit_name}
                                    </TableCell>
                                    <TableCell className="text-right whitespace-nowrap font-medium">
                                        {item.total == null ? "—" : formatMoney(Number(item.total) || 0)}
                                    </TableCell>
                                    <TableCell className="whitespace-nowrap">
                                        {fmtDate(item.installed_at)}
                                    </TableCell>
                                    <TableCell className="whitespace-nowrap">
                                        {item.expires_at ? fmtDate(item.expires_at) : "—"}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge item={item} />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                }
            </SheetContent>
        </Sheet>
    )
}
