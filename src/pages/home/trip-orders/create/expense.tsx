import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { ExpenseIncomeRow } from "./expense-income-row"
import { useExpensesForm } from "./use-expenses-form"

const AddExpenses = () => {
    const {
        t, control, handleSubmit, onSubmit, fields, append, remove, isPending,
        districtsData, clientData, paymentType, cargoType,
    } = useExpensesForm()

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4 max-h-[65vh] overflow-y-auto no-scrollbar-x">
            <FormCombobox
                required
                label={t("form.order_type")}
                name="type"
                control={control}
                options={[
                    { id: 1, name: t("status.loaded") },
                    { id: 2, name: t("status.empty") },
                ]}
                valueKey="id"
                labelKey="name"
                placeholder={t("form.order_type")}
            />
            <FormDatePicker
                required
                label={t("form.date")}
                control={control}
                name="date"
                placeholder={t("form.select_date")}
                className="w-full"
            />
            <FormCombobox
                required
                label={t("form.cargo_owner")}
                name="client"
                control={control}
                options={clientData}
                labelKey="name"
                valueKey="id"
                placeholder={t("form.cargo_owner")}
            />
            <FormCombobox
                required
                label={t("form.loading_address")}
                name="loading"
                control={control}
                options={districtsData}
                valueKey="id"
                labelKey="name"
                placeholder={t("form.region")}
            />
            <FormCombobox
                required
                label={t("form.unloading_address")}
                name="unloading"
                control={control}
                options={districtsData}
                valueKey="id"
                labelKey="name"
                placeholder={t("form.region")}
            />
            <FormCombobox
                required
                label={t("form.cargo_type")}
                name={`cargo_type`}
                control={control}
                options={cargoType}
                valueKey="id"
                labelKey="name"
                placeholder={t("form.cargo_type")}
            />
            <div className="col-span-2 flex flex-col gap-4">
                {fields.map((field, index) => (
                    <ExpenseIncomeRow
                        key={field.id}
                        t={t}
                        control={control}
                        index={index}
                        paymentType={paymentType}
                        canRemove={fields.length > 1}
                        onRemove={() => remove(index)}
                    />
                ))}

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

            <div className="col-span-2 flex justify-end gap-4 pt-4">
                <Button type="submit" loading={isPending} disabled={isPending}>
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}

export default AddExpenses
