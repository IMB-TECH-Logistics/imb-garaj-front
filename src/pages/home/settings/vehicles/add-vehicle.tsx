import FormInput from "@/components/form/input"
import { FormNumberInput } from "@/components/form/number-input"
import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import { Button } from "@/components/ui/button"
import { VEHICLES, SETTINGS_VEHICLE_TYPE, SETTINGS_DRIVERS, SETTINGS_SELECTABLE_USERS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { InvestorJoinFields, investorJoinDefaults, useInvestorJoin } from "./investor-join"
import { VehicleRentFields, rentDefaults, useVehicleRent } from "./vehicle-rent"

const MIN_VEHICLE_YEAR = 1950

const LEGACY_PHOTO_KEY = /^(truck|license|trailer)_(front|back)$/

const STATUS_OPTIONS = [
    { value: 1, label: "status.loaded" },
    { value: 2, label: "status.empty" },
    { value: 3, label: "status.repair" },
]

const AddVehicleSettingsModal = () => {
    const { t } = useTranslation()
    const FUEL_OPTIONS = [
        { value: "methane", label: t("settings.vehicles.fuel_methane") },
        { value: "diesel", label: t("settings.vehicles.fuel_diesel") },
    ]
    const queryClient = useQueryClient()
    const { closeModal } = useModal("create")
    const { getData, clearKey } = useGlobalStore()
    const current = getData(VEHICLES) as any

    const { data: vehicleTypes } = useGet(SETTINGS_VEHICLE_TYPE, {
        params: { page_size: 10000 },
    })
    const allTypes: { id: number; name: string; type: string }[] =
        vehicleTypes?.results ?? []
    const truckModels = allTypes.filter((vt) => vt.type === "model")
    const truckTypes = allTypes.filter((vt) => vt.type === "truck")
    const { data: drivers } = useGet(SETTINGS_DRIVERS, {
        params: { page_size: 10000 },
    })
    const { data: owners } = useGet<
        { id: number; first_name?: string | null; last_name?: string | null }[]
    >(SETTINGS_SELECTABLE_USERS)
    const ownerOptions = (owners ?? [])
        .map((u) => ({
            ...u,
            full_name: [u.first_name, u.last_name].filter(Boolean).join(" ").trim(),
        }))
        .filter((u) => u.full_name)

    const form = useForm({
        defaultValues: current || { fuel: "methane", ...investorJoinDefaults(), ...rentDefaults() },
    })
    const investor = useInvestorJoin()
    const rent = useVehicleRent()
    const rentOn = form.watch("rent_on")
    const showRent = !current?.id && rent.enabled
    const showInvestor = !current?.id && investor.enabled && !rentOn

    const { handleSubmit, reset, control, watch } = form
    const fuel = watch("fuel")
    const consumptionLabel =
        fuel === "diesel" ?
            t("settings.vehicles.consumption_diesel")
        :   t("settings.vehicles.consumption_methane")

    const onSuccess = (res?: { id?: number }) => {
        if (!current?.id) {
            const v = form.getValues()
            if (v.rent_on) rent.save(res?.id, "head", v)
            else investor.join("truck", v.truck_number, truckModels.find((m) => m.id === v.truck_model)?.name, v.year, v)
        }
        toast.success(
            current?.id ? t("toast.truck_updated") : t("toast.truck_added"),
        )
        reset()
        clearKey(VEHICLES)
        closeModal()
        queryClient.refetchQueries({ queryKey: [VEHICLES] })
    }

    const { mutate: postMutate, isPending: isPendingCreate } = usePost({ onSuccess })
    const { mutate: updateMutate, isPending: isPendingUpdate } = usePatch({ onSuccess })
    const isPending = isPendingCreate || isPendingUpdate

    const onSubmit = (values: any) => {
        const formData = new FormData()

        Object.entries(values).forEach(([key, value]) => {
            if (LEGACY_PHOTO_KEY.test(key) || key.startsWith("inv_") || key.startsWith("rent_")) {
                return
            }
            if (value === undefined || value === null || value === "") {
                return
            }
            if (key === "registered_date") {
                formData.append(key, format(new Date(value as string), "yyyy-MM-dd"))
                return
            }
            formData.append(key, String(value))
        })

        if (current?.id) {
            updateMutate(`${VEHICLES}/${current.id}`, formData)
        } else {
            postMutate(VEHICLES, formData)
        }
    }

    return (
        <div className="w-full max-w-4xl mx-auto p-1 max-h-[75vh] overflow-y-auto pr-2">
            <form
                onSubmit={handleSubmit(onSubmit)}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
                <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                    <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("form.vehicle")}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormInput
                        required
                        name="truck_number"
                        label={t("form.vehicle_number")}
                        methods={form}
                    />

                    <FormCombobox
                        required
                        name="truck_type"
                        label={t("form.vehicle_type")}
                        options={truckTypes}
                        control={control}
                        labelKey="name"
                        valueKey="id"
                    />

                    <FormCombobox
                        name="truck_model"
                        label={t("form.truck_model")}
                        options={truckModels}
                        control={control}
                        labelKey="name"
                        valueKey="id"
                    />

                    <FormNumberInput
                        name="year"
                        label={t("form.year")}
                        control={control}
                        decimalScale={0}
                        thousandSeparator={""}
                        isAllowed={({ floatValue }) =>
                            floatValue === undefined || floatValue <= 2100
                        }
                        registerOptions={{
                            validate: (v: string | number) => {
                                if (v === "" || v === null || v === undefined) return true
                                const maxYear = new Date().getFullYear() + 1
                                const year = Number(v)
                                return (year >= MIN_VEHICLE_YEAR && year <= maxYear) ||
                                    t("settings.vehicles.year_range", {
                                        min: MIN_VEHICLE_YEAR,
                                        max: maxYear,
                                    })
                            },
                        }}
                    />

                    <FormCombobox
                        name="fuel"
                        label={t("form.fuel_type")}
                        options={FUEL_OPTIONS}
                        control={control}
                        labelKey="label"
                        valueKey="value"
                    />

                    <FormNumberInput
                        name="consumption"
                        label={consumptionLabel}
                        control={control}
                        decimalScale={1}
                        allowNegative={false}
                    />
                    </div>
                </section>

                <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                    <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("settings.vehicles.section_driver_status")}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormCombobox
                        name="driver"
                        label={t("form.driver")}
                        options={drivers?.results ?? []}
                        control={control}
                        labelKey="first_name"
                        valueKey="id"
                    />

                    <FormCombobox
                        name="status"
                        label={t("table.status")}
                        options={STATUS_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
                        control={control}
                        labelKey="label"
                        valueKey="value"
                    />
                    </div>
                </section>

                <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                    <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("settings.vehicles.section_owner_docs")}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormCombobox
                        name="owner"
                        label={t("form.owner")}
                        options={ownerOptions}
                        control={control}
                        labelKey="full_name"
                        valueKey="id"
                    />

                    <FormNumberInput
                        name="stir"
                        label={t("form.tax_id")}
                        control={control}
                        thousandSeparator=""
                        decimalScale={0}
                        maxLength={14}
                        registerOptions={{
                            validate: (v: string) => {
                                if (!v) return true
                                if (!/^\d+$/.test(v)) return t("validation.numbers_only")
                                if (v.length !== 9 && v.length !== 14) return t("settings.vehicles.stir_len")
                                return true
                            },
                        }}
                    />

                    <FormInput
                        name="truck_passport"
                        label={t("form.tech_passport")}
                        methods={form}
                    />

                    <FormDatePicker
                        name="registered_date"
                        label={t("form.registration_date")}
                        control={control}
                        fullWidth
                    />
                    </div>
                </section>

                {showRent && <VehicleRentFields form={form} kontragents={rent.kontragents} />}
                {showInvestor && <InvestorJoinFields form={form} investors={investor.investors} />}

                <div className="flex items-center justify-end gap-2 md:col-span-2">
                    <Button
                        className="min-w-36 w-full md:w-max"
                        type="submit"
                        loading={isPending}
                    >
                        {t("actions.save")}
                    </Button>
                </div>
            </form>
        </div>
    )
}

export default AddVehicleSettingsModal
