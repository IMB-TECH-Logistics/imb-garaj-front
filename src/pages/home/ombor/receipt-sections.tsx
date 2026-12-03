import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import FormTextarea from "@/components/form/textarea"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import PaymentMethodToggle, { type PaymentMethod } from "@/components/custom/payment-method"
import { formatMoney, formatMoneyText } from "@/lib/format-money"
import { Package, Plus } from "lucide-react"
import type { Control, FieldArrayWithId, UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { LINE_GRID } from "./receipt-types"
import type { FormValues } from "./receipt-types"
import { ReceiptLineCard } from "./receipt-line-card"
import type { useCatalog } from "./use-catalog"

type CatalogProducts = NonNullable<ReturnType<typeof useCatalog>["data"]>["results"]

export const ReceiptLinesSection = ({
    form,
    fields,
    products,
    total,
    onAdd,
    onRemove,
}: {
    form: UseFormReturn<FormValues>
    fields: FieldArrayWithId<FormValues, "lines", "id">[]
    products: CatalogProducts
    total: number
    onAdd: () => void
    onRemove: (index: number) => void
}) => {
    const { t } = useTranslation()
    return (
            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 gap-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-medium text-sm">{t("wh.products")}</span>
                        <Button
                            type="button"
                            size="sm"
                            icon={<Plus size={16} />}
                            onClick={onAdd}
                        >
                            {t("wh.receipt.add_manual")}
                        </Button>
                    </div>

                    {!!fields.length && (
                        <div className={`${LINE_GRID} px-2 text-xs text-muted-foreground`}>
                            <span className="text-center">№</span>
                            <span>{t("wh.product")}</span>
                            <span>{t("form.quantity")}</span>
                            <span>{t("form.unit_price")}</span>
                            <span className="text-right">{t("page.total")}</span>
                            <span />
                        </div>
                    )}
                    <div className="flex flex-col gap-2 max-h-[50vh] overflow-y-auto no-scrollbar-x">
                        {fields.length ?
                            fields.map((field, index) => (
                                <ReceiptLineCard
                                    key={field.id}
                                    index={index}
                                    form={form}
                                    products={products}
                                    onRemove={() => onRemove(index)}
                                />
                            ))
                        :   <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
                                <Package size={28} className="text-primary" />
                                <div>{t("wh.receipt.no_lines")}</div>
                            </div>
                        }
                    </div>
                    {!!fields.length && (
                        <div className="flex items-baseline justify-end gap-2 px-2 pt-2 pr-[52px] border-t">
                            <span className="text-sm text-muted-foreground">{t("page.total")}:</span>
                            <span className="font-semibold tabular-nums whitespace-nowrap">
                                {formatMoneyText(total)} {t("page.som")}
                            </span>
                        </div>
                    )}
                </div>
            </section>
    )
}

export const ReceiptPaymentSection = ({
    withSupplier,
    bankEnabled,
    via,
    setVia,
    control,
    total,
    debtLeft,
}: {
    withSupplier: boolean
    bankEnabled: boolean
    via: PaymentMethod
    setVia: (v: PaymentMethod) => void
    control: Control<FormValues>
    total: number
    debtLeft: number
}) => {
    const { t } = useTranslation()
    return (
        <>
            {withSupplier ?
                <section className="rounded-lg border bg-muted/20 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                    {bankEnabled && (
                        <div className="sm:col-span-2">
                            <PaymentMethodToggle value={via} onChange={setVia} />
                        </div>
                    )}
                    <FormNumberInput
                        name="paid_now"
                        label={t("wh.receipt.paid_now")}
                        placeholder="0"
                        control={control}
                        allowNegative={false}
                        decimalScale={0}
                        thousandSeparator=" "
                        isAllowed={({ floatValue }) => floatValue === undefined || floatValue <= total}
                    />
                    <div className="flex flex-col gap-1">
                        <span className="text-sm text-muted-foreground">{t("wh.receipt.left_as_debt")}</span>
                        <span className={`h-10 flex items-center gap-1 font-semibold tabular-nums ${debtLeft > 0 ? "text-amber-600" : ""}`}>
                            {formatMoney(debtLeft)} {t("page.som")}
                        </span>
                    </div>
                    <p className="sm:col-span-2 text-xs text-muted-foreground">
                        {bankEnabled && via === "bank" ? t("suppliers.pay_hint_bank") : t("wh.receipt.paid_now_hint")}
                    </p>
                </section>
            :   <div className="rounded-lg bg-muted/60 p-3 flex items-center justify-between gap-3">
                    <div className="font-medium">{t("page.total")}</div>
                    <div className="text-right">
                        <div className="font-medium tabular-nums">
                            {formatMoney(total)} {t("page.som")}
                        </div>
                    </div>
                </div>
            }
        </>
    )
}

export const ReceiptMetaSection = ({
    form,
    withSupplier,
    suppliers,
    usedPriceChanged,
}: {
    form: UseFormReturn<FormValues>
    withSupplier: boolean
    suppliers: { id: number; name: string }[]
    usedPriceChanged: boolean
}) => {
    const { t } = useTranslation()
    const { control } = form
    return (
            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FormDatePicker
                            required
                            fullWidth
                            name="date"
                            label={t("form.date")}
                            control={control}
                        />
                        {withSupplier && (
                            <FormCombobox
                                control={control}
                                name="supplier"
                                label={t("suppliers.fields.supplier")}
                                options={suppliers}
                                labelKey="name"
                                valueKey="id"
                            />
                        )}
                    </div>

                    <FormTextarea
                        name="comment"
                        label={t("form.comment")}
                        methods={form}
                    />
                    {usedPriceChanged && (
                        <div className="flex flex-col gap-1">
                            <FormTextarea
                                name="price_fix_reason"
                                label={t("wh.receipt.price_fix_reason")}
                                methods={form}
                            />
                            <span className="text-xs text-muted-foreground">{t("wh.receipt.price_fix_reason_hint")}</span>
                        </div>
                    )}
                </div>
            </section>
    )
}
