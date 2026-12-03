import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import FileUpload from "@/components/form/file-upload"
import { FormNumberInput } from "@/components/form/number-input"
import FormTextarea from "@/components/form/textarea"
import type { Control, UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { OtherVehiclePanel } from "./add-expense-other-vehicle"
import type { FormValues } from "./add-expense-types"

type PanelProps = React.ComponentProps<typeof OtherVehiclePanel>
type Option = { id: number; name: string }

export const ExpenseVehicleSection = ({
    control,
    isOther,
    panelProps,
    vehicleOptions,
    tripOptions,
    orderOptions,
    vehicleId,
    tripId,
}: {
    control: Control<FormValues>
    isOther: boolean
    panelProps: PanelProps
    vehicleOptions: Option[]
    tripOptions: Option[]
    orderOptions: Option[]
    vehicleId: FormValues["vehicle"]
    tripId: FormValues["trip"]
}) => {
    const { t } = useTranslation()
    return (
            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 gap-4">
                    {isOther ?
                        <OtherVehiclePanel {...panelProps} />
                    :   <>
                            <FormCombobox
                                required
                                control={control}
                                label={t("form.truck")}
                                name="vehicle"
                                options={vehicleOptions}
                                valueKey="id"
                                labelKey="name"
                                placeholder={t("form.truck")}
                            />
                            <FormCombobox
                                control={control}
                                label={t("form.trip_optional")}
                                name="trip"
                                options={tripOptions}
                                valueKey="id"
                                labelKey="name"
                                placeholder={
                                    vehicleId ?
                                        t("form.select_trip")
                                    :   t("form.select_vehicle_first")
                                }
                            />
                            {!!tripId && !isOther && (
                                <FormCombobox
                                    control={control}
                                    label={t("form.order_optional")}
                                    name="order"
                                    options={orderOptions}
                                    valueKey="id"
                                    labelKey="name"
                                    placeholder={
                                        orderOptions.length === 0
                                            ? t("form.no_trips_in_turnover")
                                            : t("form.select_order")
                                    }
                                />
                            )}
                        </>
                    }
                </div>
            </section>
    )
}

export const ExpenseAmountSection = ({ control, unitLabel }: { control: Control<FormValues>; unitLabel: string }) => {
    const { t } = useTranslation()
    return (
            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 gap-4">
                    <FormNumberInput
                        required
                        control={control}
                        label={`${t("form.quantity")} (${unitLabel})`}
                        name="quantity"
                        placeholder={`${t("form.example")}: 120.5`}
                        thousandSeparator=" "
                        decimalScale={2}
                    />

                    <div className="flex gap-3">
                        <div className="flex-1 min-w-0">
                            <FormNumberInput
                                required
                                control={control}
                                label={t("form.amount")}
                                name="amount"
                                placeholder={`${t("form.example")}: 1 000 000`}
                                thousandSeparator=" "
                                decimalScale={2}
                            />
                        </div>
                    </div>

                    <FormDatePicker
                        fullWidth
                        control={control}
                        label={t("form.date_optional")}
                        name="paid_at"
                        placeholder={t("form.select_date")}
                        className="w-full"
                    />
                </div>
            </section>
    )
}

export const ExpenseCommentSection = ({ control, form }: { control: Control<FormValues>; form: UseFormReturn<FormValues> }) => {
    const { t } = useTranslation()
    return (
            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 gap-4">
                    <FormTextarea label={t("form.comment")} name="comment" methods={form} />

                    <FileUpload
                        control={control}
                        name="receipt"
                        multiple={false}
                        isPaste={true}
                        hideClearable={true}
                        label={t("form.receipt_optional")}
                    />
                </div>
            </section>
    )
}
