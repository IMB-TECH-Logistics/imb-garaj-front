import { FormCombobox } from "@/components/form/combobox"
import { FormNumberInput } from "@/components/form/number-input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatMoney } from "@/lib/format-money"
import { Package, Trash2 } from "lucide-react"
import { useWatch } from "react-hook-form"
import type { UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"
import type { WhOtherStock } from "./types"
import { centsToNumber, lineAmountCents, toNumber } from "./utils"

export type LineValues = {
    product: number | ""
    quantity: string
}

export type FormValues = {
    from_tenant: number | ""
    date: string
    comment: string
    lines: LineValues[]
}

export type TenantOption = { id: number; name: string }

export const emptyLine = (): LineValues => ({ product: "", quantity: "1" })

export type CardProps = {
    index: number
    form: UseFormReturn<FormValues>
    stock: WhOtherStock[]
    onRemove: () => void
}

export const TransferLineCard = ({ index, form, stock, onRemove }: CardProps) => {
    const { t } = useTranslation()
    const { control } = form
    const line = useWatch({ control, name: `lines.${index}` })
    const row = stock.find((s) => s.product === Number(line?.product))

    if (!line) return null

    const max = row ? toNumber(row.qty_left) : undefined
    const sum = centsToNumber(
        lineAmountCents(line.quantity, row?.avg_price ?? 0),
    )

    return (
        <div className="rounded-lg border bg-card p-3 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <span className="text-xs text-muted-foreground">
                        {index + 1}
                    </span>
                    <Package size={16} className="text-primary shrink-0" />
                    <span className="font-medium">
                        {row?.product_name ?? (
                            <span className="text-muted-foreground">
                                {t("wh.receipt.no_product")}
                            </span>
                        )}
                    </span>
                    {row?.is_serialized && (
                        <Badge>{t("wh.serialized_yes")}</Badge>
                    )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-medium tabular-nums whitespace-nowrap">
                        {formatMoney(sum)} {t("page.som")}
                    </span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0 !text-red-500"
                        title={t("actions.delete")}
                        icon={<Trash2 size={16} />}
                        onClick={onRemove}
                    />
                </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
                <FormCombobox
                    required
                    name={`lines.${index}.product`}
                    label={t("wh.product")}
                    placeholder={t("wh.receipt.choose_from_catalog")}
                    control={control}
                    options={stock}
                    valueKey="product"
                    labelKey="product_name"
                />
                <FormNumberInput
                    required
                    name={`lines.${index}.quantity`}
                    label={
                        row ?
                            `${t("form.quantity")} (${row.unit_name})`
                        :   t("form.quantity")
                    }
                    control={control}
                    allowNegative={false}
                    decimalScale={row?.is_serialized ? 0 : 2}
                    isAllowed={(v) =>
                        max === undefined || (v.floatValue ?? 0) <= max
                    }
                />
            </div>
            {row && (
                <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3">
                    <span>
                        {t("wh.transfer.available")}: {formatMoney(row.qty_left)}{" "}
                        {row.unit_name}
                    </span>
                    <span>
                        {t("form.unit_price")}: {formatMoney(row.avg_price ?? 0)}{" "}
                        {t("page.som")}
                    </span>
                </div>
            )}
        </div>
    )
}
