import type { ListResponse } from "@/types/others"
import { Button } from "@/components/ui/button"
import { VEHICLES, SETTINGS_VEHICLE_TYPE, SETTINGS_DRIVERS, SETTINGS_SELECTABLE_USERS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { vehicleSettingsSchema } from "@/lib/form-schemas/settings-simple"
import { useForm, type FieldValues } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { useVehicleSubmit } from "./use-vehicle-submit"
import DriverTransferDialog from "./driver-transfer-dialog"
import {
    VehicleDriverSection,
    VehicleMainSection,
    VehicleOwnerSection,
} from "./vehicle-form-sections"
import { InvestorJoinFields, investorJoinDefaults, useInvestorJoin } from "./investor-join"
import { VehicleRentFields, rentDefaults, useVehicleRent } from "./vehicle-rent"

const AddVehicleSettingsModal = () => {
    const { t } = useTranslation()
    const FUEL_OPTIONS = [
        { value: "methane", label: t("settings.vehicles.fuel_methane") },
        { value: "diesel", label: t("settings.vehicles.fuel_diesel") },
    ]
    const queryClient = useQueryClient()
    const { closeModal } = useModal("create")
    const { getData, clearKey } = useGlobalStore()
    const current = getData<Record<string, unknown> & { id?: number | undefined }>(VEHICLES)

    const { data: vehicleTypes } = useGet<ListResponse<{ id: number; name: string; type: string }>>(SETTINGS_VEHICLE_TYPE, {
        params: { page_size: 10000 },
    })
    const allTypes: { id: number; name: string; type: string }[] =
        vehicleTypes?.results ?? []
    const truckModels = allTypes.filter((vt) => vt.type === "model")
    const truckTypes = allTypes.filter((vt) => vt.type === "truck")
    const { data: drivers } = useGet<ListResponse<{ id: number; first_name?: string | undefined; last_name?: string | undefined }>>(SETTINGS_DRIVERS, {
        params: { page_size: 10000 },
    })
    const { data: owners } = useGet<
        { id: number; first_name?: string | null | undefined; last_name?: string | null | undefined }[]
    >(SETTINGS_SELECTABLE_USERS)
    const ownerOptions = (owners ?? [])
        .map((u) => ({
            ...u,
            full_name: [u.first_name, u.last_name].filter(Boolean).join(" ").trim(),
        }))
        .filter((u) => u.full_name)

    const form = useForm<FieldValues>({
        resolver: zodResolver(vehicleSettingsSchema(t)) as never,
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

    const { isPending, onSubmit, transfer, confirmTransfer, cancelTransfer } = useVehicleSubmit({
        current,
        reset,
        clearKey,
        closeModal,
        refetch: () => queryClient.refetchQueries({ queryKey: [VEHICLES] }),
        onCreated: (res) => {
            const v = form.getValues()
            if (v.rent_on) rent.save(res?.id, "head", v)
            else investor.join("truck", v.truck_number, truckModels.find((m) => m.id === v.truck_model)?.name, v.year, v)
        },
    })

    return (
        <div className="w-full max-w-4xl mx-auto p-1 max-h-[75vh] overflow-y-auto pr-2">
            <form
                onSubmit={handleSubmit((v) => onSubmit(v))}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
                <VehicleMainSection
                    form={form}
                    control={control}
                    truckTypes={truckTypes}
                    truckModels={truckModels}
                    FUEL_OPTIONS={FUEL_OPTIONS}
                    consumptionLabel={consumptionLabel}
                />
                <VehicleDriverSection control={control} drivers={drivers?.results ?? []} />
                <VehicleOwnerSection form={form} control={control} ownerOptions={ownerOptions} />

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
            <DriverTransferDialog transfer={transfer} pending={isPending} onConfirm={confirmTransfer} onCancel={cancelTransfer} />
        </div>
    )
}

export default AddVehicleSettingsModal
