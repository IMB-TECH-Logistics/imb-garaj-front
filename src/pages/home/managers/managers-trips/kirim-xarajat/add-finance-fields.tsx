import { Button } from "@/components/ui/button"
import type { Control, UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { FormCombobox } from "@/components/form/combobox"
import { FormNumberInput } from "@/components/form/number-input"
import { FormDatePicker } from "@/components/form/date-picker"
import FormTextarea from "@/components/form/textarea"
import FileUpload from "@/components/form/file-upload"
import { FinanceRow } from "./types"
import type { FinanceFormValues } from "./add-finance-parts"
import { PetrolStationField } from "./petrol-station-field"

type Opt = { id: number; name: string }

export function FinanceFuelFields({ control, withStation, isEdit, editItem }: {
    control: Control<FinanceFormValues>
    withStation: boolean
    isEdit: boolean
    editItem: FinanceRow | undefined
}) {
    const { t } = useTranslation()
    return (
        <>
            {withStation && (
                <PetrolStationField
                    control={control}
                    current={isEdit ? { id: editItem?.petrol_station, name: editItem?.petrol_station_name } : undefined}
                />
            )}
            <FormNumberInput
                required
                control={control}
                label={t("trips.kirim.quantity_liters")}
                name="quantity"
                placeholder={t("trips.common.example_value", { value: "120.5" })}
                decimalScale={2}
                allowNegative={false}
            />
        </>
    )
}

export function FinanceAmountRow({ control, hidePayment, paymentOptions, paymentRequired = false }: {
    control: Control<FinanceFormValues>
    hidePayment: boolean
    paymentOptions: Opt[]
    paymentRequired?: boolean | undefined
}) {
    const { t } = useTranslation()
    return (
        <div className="flex gap-3">
            <div className="flex-1 min-w-0">
                <FormNumberInput
                    required
                    control={control}
                    label={t("form.amount")}
                    name="amount"
                    placeholder={t("trips.common.example_value", { value: "123 000" })}
                    thousandSeparator=" "
                    decimalScale={2}
                />
            </div>
            {!hidePayment && (
                <div className="flex-1 min-w-0">
                    <FormCombobox
                        required={paymentRequired}
                        control={control}
                        label={t("form.payment_type")}
                        name="payment_type"
                        options={paymentOptions}
                        valueKey="id"
                        labelKey="name"
                    />
                </div>
            )}
        </div>
    )
}

export function FinanceFooterFields({ form, showOrderSelect, orderRequired, orderOptions }: {
    form: UseFormReturn<FinanceFormValues>
    showOrderSelect: boolean
    orderRequired: boolean
    orderOptions: { id: number; label: string }[]
}) {
    const { t } = useTranslation()
    const { control } = form
    return (
        <>
            {showOrderSelect && (
                <FormCombobox
                    required={orderRequired}
                    control={control}
                    label={orderRequired ? t("trips.kirim.order") : t("trips.kirim.order_optional")}
                    name="order"
                    options={orderOptions}
                    valueKey="id"
                    labelKey="label"
                    placeholder={t("form.order_type")}
                />
            )}
            {(
                <FormDatePicker
                    label={t("form.date")}
                    control={control}
                    name="date"
                    placeholder={t("trips.kirim.date_today")}
                    calendarProps={{ disabled: { after: new Date() } }}
                />
            )}
            <FormTextarea required label={t("form.comment")} methods={form} name="comment" />
            <FileUpload
                control={control}
                name="receipt"
                multiple={false}
                isPaste={true}
                hideClearable={true}
                label={t("form.receipt_optional")}
            />
        </>
    )
}

export function FinanceSubmitButton({ isPending }: { isPending: boolean }) {
    const { t } = useTranslation()
    return (
        <Button className="w-full" type="submit" disabled={isPending}>
            {isPending ? t("messages.loading") : t("actions.save")}
        </Button>
    )
}
