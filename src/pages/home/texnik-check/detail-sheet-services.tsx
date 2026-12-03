import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatMoney } from "@/lib/format-money"
import { Wrench } from "lucide-react"
import { useTranslation } from "react-i18next"
import type { VehicleExpenseRow } from "./cols"
import { PAY_VARIANT } from "./detail-sheet-parts"

export const ServicesSection = ({ row }: { row: VehicleExpenseRow }) => {
    const { t } = useTranslation()
    const services = row.services ?? []
    return (
        <>
            <h3 className="font-medium mt-5 mb-2 flex items-center gap-2">
                <Wrench size={16} className="text-primary" />
                {t("wh.tech.services_block")}
                <Badge>{services.length}</Badge>
                {row.payment_status != null && (
                    <Badge
                        variant={PAY_VARIANT[row.payment_status] ?? "secondary"}
                        className="ml-auto"
                    >
                        {t(`wh.tech.pay_status.${row.payment_status}`)}
                    </Badge>
                )}
            </h3>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-10">№</TableHead>
                        <TableHead>{t("wh.tech.service_comment")}</TableHead>
                        <TableHead className="text-right">{t("form.amount")}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {services.map((s, index) => (
                        <TableRow key={s.id}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell>{s.comment}</TableCell>
                            <TableCell className="text-right tabular-nums whitespace-nowrap">
                                {formatMoney(Number(s.amount))}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            <div className="rounded-lg bg-muted/60 p-3 mt-3">
                <div className="text-xs text-muted-foreground">
                    {t("wh.tech.services_total")}
                </div>
                <div className="text-base font-semibold tabular-nums text-red-600">
                    {formatMoney(Number(row.services_total ?? row.amount ?? 0))} {t("page.som")}
                </div>
            </div>
        </>
    )
}
