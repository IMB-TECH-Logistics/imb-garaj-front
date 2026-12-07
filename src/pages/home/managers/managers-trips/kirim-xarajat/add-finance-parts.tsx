import type { Control } from "react-hook-form"
import type { ListResponse } from "@/types/others"
import { format } from "date-fns"
import { useTranslation } from "react-i18next"
import { FormCombobox } from "@/components/form/combobox"
import { formatMoneyText } from "@/lib/format-money"
import { FinanceRow } from "./types"

export const dayOf = (value?: string | null) => (value ? format(new Date(value), "yyyy-MM-dd") : "")

type NumLike = number | string | null

/** Moliya (kirim/xarajat) formasi qiymatlari (useForm<FinanceFormValues>). */
export type FinanceFormValues = {
    amount: NumLike
    quantity: NumLike
    payment_type: NumLike
    comment: string | null
    receipt: File | null
    order: NumLike
    petrol_station: NumLike
    from_region: NumLike
    to_region: NumLike
    deduct_from_balance: boolean
    date: string
}

export const financeFormValues = (editItem?: FinanceRow): FinanceFormValues => ({
    amount: editItem?.amount ?? "",
    quantity: editItem?.quantity ?? "",
    payment_type: editItem?.payment_type ?? "",
    comment: editItem?.comment ?? "",
    receipt: null,
    order: editItem?.order ?? "",
    petrol_station: editItem?.petrol_station ?? "",
    from_region: (editItem as (FinanceRow & { from_region?: number | null | undefined }) | undefined)?.from_region ?? "",
    to_region: (editItem as (FinanceRow & { to_region?: number | null | undefined }) | undefined)?.to_region ?? "",
    deduct_from_balance: true,
    date: dayOf(editItem?.created),
})

export function buildFinanceFormData(p: {
    data: FinanceFormValues
    tripId?: number | undefined
    selectedCategoryId: number | null
    action: 1 | -1
    isEdit: boolean
    withStation: boolean
    showOrderSelect: boolean
    advanceId?: number | undefined
    editItem?: FinanceRow | undefined
    lockPaymentType?: boolean | undefined
}) {
    const { data, tripId, selectedCategoryId, action, isEdit, withStation, showOrderSelect, advanceId, editItem, lockPaymentType } = p
    const fd = new FormData()

        if (tripId != null) fd.append("trip", String(tripId))
        fd.append("amount", String(data.amount))
        if (selectedCategoryId != null) fd.append("category", String(selectedCategoryId))
        fd.append("action", String(action))
        // Faqat so'm: tahrirda valyuta yuborilmaydi (eski yozuv valyutasi o'zgarmaydi)
        if (!isEdit) fd.append("currency", "1")
        if (data.comment) fd.append("comment", data.comment)
        if (data.payment_type && !lockPaymentType && !(withStation && !isEdit)) fd.append("payment_type", String(data.payment_type))
        if (data.quantity) fd.append("quantity", String(data.quantity))
        if (withStation && data.petrol_station) fd.append("petrol_station", String(data.petrol_station))
        if (showOrderSelect && data.order) fd.append("order", String(data.order))
        if (data.receipt instanceof File) fd.append("receipt", data.receipt)
        if (advanceId && action === -1) fd.append("advance", String(advanceId))
        if (data.date && (!isEdit || data.date !== dayOf(editItem?.created))) fd.append("date", data.date)
    return fd
}

export function SalaryRouteBox({ regionOptions, salaryLookup, fromRegion, toRegion, deductFromBalance, setValue, control }: {
    regionOptions: { id: number; name: string }[]
    salaryLookup: ListResponse<{ current_amount?: { amount?: number | string | undefined } | undefined }> | undefined
    fromRegion: NumLike
    toRegion: NumLike
    deductFromBalance: boolean
    setValue: (name: "deduct_from_balance", value: boolean) => void
    control: Control<FinanceFormValues>
}) {
    const { t } = useTranslation()
    return (
                <div className="rounded-md border bg-muted/40 p-3 flex flex-col gap-2">
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">
                        {t("trips.kirim.salary_by_route")}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <FormCombobox
                            control={control}
                            label={t("form.loading_location")}
                            name="from_region"
                            options={regionOptions}
                            valueKey="id"
                            labelKey="name"
                            placeholder={t("form.region")}
                        />
                        <FormCombobox
                            control={control}
                            label={t("form.unloading_location")}
                            name="to_region"
                            options={regionOptions}
                            valueKey="id"
                            labelKey="name"
                            placeholder={t("form.region")}
                        />
                    </div>
                    {salaryLookup?.results?.[0]?.current_amount?.amount ? (
                        <div className="text-[11px] text-emerald-600">
                            {t("trips.kirim.configured_tariff", { amount: formatMoneyText(salaryLookup.results[0].current_amount.amount) })}
                        </div>
                    ) : fromRegion && toRegion ? (
                        <div className="text-[11px] text-amber-600">
                            {t("trips.kirim.no_tariff")}
                        </div>
                    ) : null}
                    <label className="flex items-center gap-2 text-sm pt-1 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            className="h-4 w-4 accent-primary"
                            checked={!!deductFromBalance}
                            onChange={(e) =>
                                setValue("deduct_from_balance", e.target.checked)
                            }
                        />
                        {t("trips.kirim.deduct_from_balance")}
                    </label>
                    <div className="text-[11px] text-muted-foreground">
                        {deductFromBalance
                            ? t("trips.kirim.deduct_yes_hint")
                            : t("trips.kirim.deduct_no_hint")}
                    </div>
                </div>
    )
}
