import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatMoney } from "@/lib/format-money"
import { Boxes } from "lucide-react"
import { useTranslation } from "react-i18next"
import { fmtDate, toNumber } from "../ombor/utils"
import type { VehicleExpenseRow } from "./cols"
import { expenseParts } from "./expense-breakdown"
import { DaysBadge } from "./detail-sheet-parts"

export const ItemsSection = ({ row }: { row: VehicleExpenseRow }) => {
    const { t } = useTranslation()
    const items = row.items ?? []
    const fuelItems = items.filter((item) => item.is_fuel)
    return (
        <>
            <h3 className="font-medium mt-5 mb-2 flex items-center gap-2">
                <Boxes size={16} className="text-primary" />
                {t("wh.tech.items_title")}
                {!!items.length && (
                    <Badge>{items.length}</Badge>
                )}
            </h3>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-10">
                            №
                        </TableHead>
                        <TableHead>
                            {t("wh.product")}
                        </TableHead>
                        <TableHead>
                            {t("wh.lot")} / {t("texnik.serial.factory_number")}
                        </TableHead>
                        <TableHead>
                            {t("wh.expiry")}
                        </TableHead>
                        <TableHead>
                            {t("form.quantity")}
                        </TableHead>
                        <TableHead className="text-right">
                            {t("texnik.breakdown.price")}
                        </TableHead>
                        <TableHead className="text-right">
                            {t("form.amount")}
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {items.map((item, index) => (
                        <TableRow key={item.id}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell className="font-medium">
                                {item.product_name}
                                {item.is_fuel && (
                                    <Badge className="ml-2">{t("wh.fuel.from_reserve")}</Badge>
                                )}
                            </TableCell>
                            <TableCell className="font-mono whitespace-nowrap">
                                {item.factory_number ?
                                    <div className="flex flex-col">
                                        <span>{item.factory_number}</span>
                                        {!!item.odometer && (
                                            <span className="text-xs text-muted-foreground font-sans">
                                                {t("texnik.serial.odometer_value", { value: item.odometer })}
                                            </span>
                                        )}
                                    </div>
                                :   item.lot_number}
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center gap-1.5 whitespace-nowrap">
                                    <span className="tabular-nums">
                                        {fmtDate(
                                            item.expires_at,
                                        )}
                                    </span>
                                    <DaysBadge
                                        expiresAt={
                                            item.expires_at
                                        }
                                    />
                                </div>
                            </TableCell>
                            <TableCell className="tabular-nums whitespace-nowrap">
                                {toNumber(item.quantity)}{" "}
                                {item.unit_name}
                            </TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap">
                                {item.is_fuel ? "—" : formatMoney(Number(item.unit_price) || 0)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap font-medium">
                                {item.is_fuel ? "—" : formatMoney(Number(item.total) || 0)}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            {!!items.length && (
                <div className="rounded-lg bg-muted/60 p-3 mt-3">
                    <div className="text-xs text-muted-foreground">
                        {t("texnik.breakdown.products_total")}
                    </div>
                    <div className="text-base font-semibold tabular-nums text-red-600">
                        {formatMoney(expenseParts(row).products)} {t("page.som")}
                    </div>
                    {fuelItems.map((item) => (
                        <div key={item.id} className="text-xs text-muted-foreground tabular-nums mt-1">
                            {t("wh.fuel.from_reserve")}: {item.product_name} — {toNumber(item.quantity)} {item.unit_name}
                        </div>
                    ))}
                </div>
            )}
        </>
    )
}
