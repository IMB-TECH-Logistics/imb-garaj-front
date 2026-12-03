import { FormDatePicker } from "@/components/form/date-picker"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import { PriceFields } from "./rent-price-fields"
import { RentHistoryList } from "./rent-history-list"
import { InfoHint, VehicleRent } from "./rent-common"
import { useRentEdit } from "./use-rent-edit"

export const RentEditForm = ({
    rent,
    onDone,
}: {
    rent: VehicleRent | null
    onDone: () => void
}) => {
    const { t, form, history, current, closeModal, removePeriod, saving, onSubmit } =
        useRentEdit(rent, onDone)
    if (!rent || !current) return null

    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={form.handleSubmit(onSubmit)}
        >
            <div className="flex items-center gap-1.5 text-sm font-medium">
                {t("fin_report.rent_card.price_title")}
                <InfoHint text={t("fin_report.rent_card.price_hint")} />
            </div>
            <PriceFields control={form.control} />

            <div className="flex items-center gap-1.5 text-sm font-medium pt-1">
                {t("fin_report.rent_card.rent_title")}
                <InfoHint text={t("fin_report.rent_card.periods_hint")} />
            </div>
            <div className="flex flex-col gap-3">
                <FormNumberInput
                    required
                    control={form.control}
                    name="monthly_usd"
                    label={t("fin_report.rent_card.monthly_usd")}
                    thousandSeparator=" "
                    decimalScale={0}
                    allowNegative={false}
                    registerOptions={{
                        validate: (v: unknown) =>
                            Number(v) > 0 || t("investors.errors.gt_zero"),
                    }}
                />
                <FormNumberInput
                    control={form.control}
                    name="vat_percent"
                    label={t("fin_report.rent_card.vat_percent")}
                    decimalScale={2}
                    allowNegative={false}
                />
            </div>
            <FormDatePicker
                control={form.control}
                name="since"
                label={t("fin_report.rent_card.since")}
            />

            <RentHistoryList history={history} rentId={rent.id} onRemove={removePeriod} />

            <div className="flex justify-end gap-2 pt-1">
                <Button
                    type="button"
                    variant="outline"
                    className="min-w-28"
                    onClick={closeModal}
                >
                    {t("actions.cancel")}
                </Button>
                <Button type="submit" className="min-w-32" loading={saving}>
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}
