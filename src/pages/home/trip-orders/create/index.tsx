import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"
import { TripOrderIncomes } from "./trip-order-incomes"
import { TripOrderMainFields } from "./trip-order-main-fields"
import { useTripOrdersForm } from "./use-trip-orders-form"

const AddTripOrders = () => {
    const { t } = useTranslation()
    const {
        control, handleSubmit, onSubmit, fields, append, remove, isPending,
        districtsData, clientData, paymentType, cargoType,
    } = useTripOrdersForm()

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4 max-h-[65vh] overflow-y-auto no-scrollbar-x">
            <TripOrderMainFields
                control={control}
                clientData={clientData}
                districtsData={districtsData}
                cargoType={cargoType}
            />
            <TripOrderIncomes
                control={control}
                fields={fields}
                append={append}
                remove={remove}
                paymentType={paymentType}
            />

            <div className="col-span-2 flex justify-end gap-4 pt-4">
                <Button type="submit" loading={isPending} disabled={isPending}>
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}

export default AddTripOrders
