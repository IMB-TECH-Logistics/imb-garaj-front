import { FormCombobox } from "@/components/form/combobox"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import { Plus, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import type { Control, FieldArrayWithId, UseFieldArrayAppend } from "react-hook-form"
import type { TripOrdersRow } from '@/types/trip'

export const TripOrderIncomes = ({ control, fields, append, remove, paymentType }: {
    control: Control<TripOrdersRow>
    fields: FieldArrayWithId<TripOrdersRow, "incomes">[]
    append: UseFieldArrayAppend<TripOrdersRow, "incomes">
    remove: (index: number) => void
    paymentType: { id: number | string; name: string }[] | null | undefined
}) => {
    const { t } = useTranslation()
    return (
            <div className="col-span-2 flex flex-col gap-4">
                {fields.map((field, index) => {
                    return (
                        <div
                            key={field.id}
                            className="grid grid-cols-2 gap-4 border rounded-lg p-4 relative"
                        >
                            <span className="col-span-2 font-medium text-sm text-muted-foreground">
                                {t("trips.orders.payment_n", { n: index + 1 })}
                            </span>


                            <FormCombobox
                                required
                                label={t("form.payment_type")}
                                name={`incomes.${index}.payment_type`}
                                wrapperClassName="col-span-2"
                                control={control}
                                options={paymentType || undefined}
                                valueKey="id"
                                labelKey="name"
                                placeholder={t("trips.orders.select_payment_type")}
                            />
                            <div className="flex gap-3 col-span-2">
                                <div className="flex-1 min-w-0">
                                    <FormNumberInput
                                        decimalScale={2}
                                        required
                                        name={`incomes.${index}.amount`}
                                        thousandSeparator=" "
                                        label={t("table.amount")}
                                        placeholder="12 206 000 UZS"
                                        control={control}
                                    />
                                </div>
                            </div>

                            {fields.length > 1 && (
                                <Button aria-label={t("actions.close")}
                                    type="button"
                                    variant="destructive"
                                    size="icon"
                                    className="absolute top-3 right-3"
                                    onClick={() => remove(index)}
                                >
                                    <X className="w-4 h-4" />
                                </Button>
                            )}
                        </div>
                    )
                })}

                <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() =>
                        append({
                            payment_type: null,
                            amount: null,
                        })
                    }
                >
                    <Plus className="w-4 h-4 mr-2" />
                    {t("actions.add")}
                </Button>
            </div>
    )
}
