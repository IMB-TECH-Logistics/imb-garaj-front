import { FormCheckbox } from "@/components/form/checkbox"
import { FormCombobox } from "@/components/form/combobox"
import { FormNumberInput } from "@/components/form/number-input"
import { useHasAction } from "@/constants/useUser"
import { usePost } from "@/hooks/usePost"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { onApiError, useKontragents } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { addMonths, format } from "date-fns"
import type { FieldValues, UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

export const VEHICLE_RENTS = "kontragent/vehicle-rents"

export type RentValues = { rent_on?: boolean; rent_kontragent?: number | null; rent_usd?: string | number; rent_month?: string }

export const rentDefaults = (): RentValues => ({ rent_on: false, rent_kontragent: null, rent_usd: "", rent_month: format(new Date(), "yyyy-MM") })

export const useVehicleRent = () => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const investor = useHasAction("investor_control")
    const kontragent = useHasAction("kontragent_control")
    const allowed = investor || kontragent
    const { data: kontragents = [] } = useKontragents(undefined, allowed)
    const { mutate } = usePost({
        onSuccess: () => {
            toast.success(t("vehicle_rent.saved", { defaultValue: "Ijara saqlandi" }))
            qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("kontragent/") })
        },
        onError: onApiError(t("messages.error")),
    })
    const save = (vehicle: number | undefined | null, part: "head" | "trailer", v: RentValues) => {
        if (!allowed || !v.rent_on || !vehicle || !v.rent_kontragent || v.rent_usd === "" || v.rent_usd == null || !v.rent_month) return
        mutate(VEHICLE_RENTS, {
            vehicle,
            part,
            kontragent: v.rent_kontragent,
            monthly_usd: String(v.rent_usd).replace(",", "."),
            vat_percent: 0,
            since: `${v.rent_month}-01`,
        })
    }
    return { enabled: allowed, kontragents, save }
}

export const VehicleRentFields = ({ form, kontragents }: { form: UseFormReturn<FieldValues>; kontragents: { id: number; name: string }[] }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const on = form.watch("rent_on")
    const months = Array.from({ length: 27 }, (_, i) => {
        const value = format(addMonths(new Date(), 2 - i), "yyyy-MM")
        return { value, label: label(value) }
    })
    return (
        <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
            <FormCheckbox name="rent_on" label={t("vehicle_rent.is_rent", { defaultValue: "Ijaraga olingan" })} control={form.control} />
            {on && (
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
                    <FormCombobox
                        name="rent_kontragent"
                        label={t("vehicle_rent.lessor", { defaultValue: "Kimdan (ijaraga beruvchi)" })}
                        options={kontragents}
                        control={form.control}
                        labelKey="name"
                        valueKey="id"
                        required
                    />
                    <FormNumberInput
                        name="rent_usd"
                        label={t("vehicle_rent.monthly_usd", { defaultValue: "Oylik ijara ($)" })}
                        control={form.control}
                        decimalScale={2}
                        allowNegative={false}
                        required
                    />
                    <FormCombobox
                        name="rent_month"
                        label={t("vehicle_rent.since", { defaultValue: "Qachondan (oy)" })}
                        options={months}
                        control={form.control}
                        labelKey="label"
                        valueKey="value"
                        required
                    />
                </div>
            )}
        </section>
    )
}
