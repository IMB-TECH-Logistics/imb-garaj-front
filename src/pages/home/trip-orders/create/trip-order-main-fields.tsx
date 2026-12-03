import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import { useTranslation } from "react-i18next"
import type { Control } from "react-hook-form"
import type { DistrictType, TripOrdersRow } from '@/types/trip'

type Option = { id: number | string; name: string }

export const TripOrderMainFields = ({ control, clientData, districtsData, cargoType }: {
    control: Control<TripOrdersRow>
    clientData: Option[] | undefined
    districtsData: DistrictType[] | undefined
    cargoType: Option[] | undefined
}) => {
    const { t } = useTranslation()
    return (
        <>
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
        </>
    )
}
