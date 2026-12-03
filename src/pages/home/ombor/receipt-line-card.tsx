import { FormCombobox } from "@/components/form/combobox"
import FormInput from "@/components/form/input"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import { formatMoneyText } from "@/lib/format-money"
import { Trash2 } from "lucide-react"
import { useEffect } from "react"
import { useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { centsToNumber, lineAmountCents, toNumber } from "./utils"
import { serialCount, CardProps, MAX_QTY, MAX_PRICE, LINE_GRID } from "./receipt-types"

export const ReceiptLineCard = ({ index, form, products, onRemove }: CardProps) => {
    const { t } = useTranslation()
    const { control, setValue } = form
    const line = useWatch({ control, name: `lines.${index}` })
    const product = products.find((p) => p.id === Number(line?.product))

    useEffect(() => {
        if (product && !line?.unit_price && product.avg_price !== null) {
            setValue(
                `lines.${index}.unit_price`,
                String(toNumber(product.avg_price)),
            )
        }
        if (product?.is_serialized && !line?.lot && line?.quantity !== "1") {
            setValue(`lines.${index}.quantity`, "1")
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- narx/miqdor faqat mahsulot tanlanganda to'ldiriladi; line/qiymatlar qo'shilsa foydalanuvchi kiritganini qayta yozadi
    }, [product?.id])

    const used = !!line?.used
    const fixedQty = !!line?.lot && !!line?.factory_numbers?.length
    const remove = used ? null : (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 !text-red-500"
            title={t("actions.delete")}
            icon={<Trash2 size={16} />}
            onClick={onRemove}
        />
    )

    if (!line) return null

    const unit = product?.unit_name ?? ""
    const serialized = !!product?.is_serialized
    const count = serialized ? serialCount(line.quantity) : 0
    const sum = centsToNumber(lineAmountCents(line.quantity, line.unit_price))

    return (
        <div className="rounded-lg border bg-card px-2 py-2 flex flex-col gap-2">
            <div className={LINE_GRID}>
                <span className="text-xs text-muted-foreground text-center tabular-nums">{index + 1}</span>
                <div className="min-w-0 flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                        <FormCombobox
                            required
                            name={`lines.${index}.product`}
                            placeholder={t("wh.receipt.choose_from_catalog")}
                            control={control}
                            options={products}
                            valueKey="id"
                            labelKey="name"
                            addButtonProps={used ? { disabled: true } : undefined}
                        />
                    </div>
                    {serialized && count === 1 && !line.lot && (
                        <div className="w-40 shrink-0" title={t("wh.receipt.factory_auto_hint")}>
                            <FormInput
                                name={`lines.${index}.factory_numbers.0`}
                                placeholder={t("wh.factory_number")}
                                className="font-mono"
                                methods={form}
                            />
                        </div>
                    )}
                </div>
                <FormNumberInput
                    required
                    name={`lines.${index}.quantity`}
                    placeholder={unit || t("form.quantity")}
                    control={control}
                    allowNegative={false}
                    decimalScale={serialized ? 0 : 2}
                    isAllowed={({ floatValue }) => floatValue === undefined || floatValue <= MAX_QTY}
                    disabled={fixedQty || (serialized && !line.lot)}
                />
                <FormNumberInput
                    required
                    name={`lines.${index}.unit_price`}
                    placeholder={t("form.unit_price")}
                    control={control}
                    allowNegative={false}
                    decimalScale={2}
                    thousandSeparator=" "
                    isAllowed={({ floatValue }) => floatValue === undefined || floatValue <= MAX_PRICE}
                />
                <span className="text-sm font-medium tabular-nums text-right whitespace-nowrap">
                    {formatMoneyText(sum)}
                </span>
                <div className="flex justify-end">{remove}</div>
            </div>

            {used && (
                <div className="text-xs text-muted-foreground">
                    {t("wh.receipt.used_line_hint")}
                </div>
            )}

        </div>
    )
}
