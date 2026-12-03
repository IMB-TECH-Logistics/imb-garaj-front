import { FormCombobox } from "@/components/form/combobox"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"
import type { Control } from "react-hook-form"
import type { TFunction } from "i18next"
import type { TripOrdersRow } from "@/types/trip"
import type { ClientType } from "./use-expenses-form"

type Props = {
    t: TFunction
    control: Control<TripOrdersRow>
    index: number
    paymentType: ClientType[] | null | undefined
    canRemove: boolean
    onRemove: () => void
}

export const ExpenseIncomeRow = ({ t, control, index, paymentType, canRemove, onRemove }: Props) => (
    <div className="grid grid-cols-2 gap-4 border rounded-lg p-4 relative">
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

        {canRemove && (
            <Button aria-label={t("actions.close")}
                type="button"
                variant="destructive"
                size="icon"
                className="absolute top-3 right-3"
                onClick={onRemove}
            >
                <X className="w-4 h-4" />
            </Button>
        )}
    </div>
)
