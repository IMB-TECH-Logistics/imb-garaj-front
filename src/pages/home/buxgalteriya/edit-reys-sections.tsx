import { FormCheckbox } from "@/components/form/checkbox"
import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import type { Control } from "react-hook-form"
import type { TFunction } from "i18next"
import type { ReysFormValues, Client } from "./edit-reys-parts"
import { reysDateDisabledMatchers, type TripDateRange } from "@/lib/reys-date-range"

type Opt = { id: number | string; name: string }
type LockFn = (field: "client" | "loading" | "unloading" | "cargo_type") => boolean
type Base = { control: Control<ReysFormValues>; t: TFunction }

export const ClientDateSection = ({ control, t, clientsData, logisticsLocked, isLogisticsOrder, tripRange }: Base & { clientsData: Client[] | undefined; logisticsLocked: LockFn; isLogisticsOrder: boolean; tripRange?: TripDateRange | undefined }) => (
    <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormCombobox
                isClearIcon={false}
                label={t("form.company_name")}
                name="client"
                control={control}
                addButtonProps={{ disabled: logisticsLocked("client") }}
                options={clientsData ?? []}
                valueKey="id"
                labelKey="name"
                placeholder={t("form.company_name")}
            />

            <FormDatePicker
                fullWidth
                label={t("form.date")}
                control={control}
                name="date"
                placeholder={t("form.select_date")}
                className="w-full"
                disabled={isLogisticsOrder}
                calendarProps={{ disabled: reysDateDisabledMatchers(tripRange) }}
            />
        </div>
    </section>
)

export const PlacesSection = ({ control, t, loadsData, unloadsData, logisticsLocked }: Base & { loadsData: Opt[]; unloadsData: Opt[]; logisticsLocked: LockFn }) => (
    <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormCombobox
                isClearIcon={false}
                label={t("form.loading_location")}
                name="loading"
                control={control}
                addButtonProps={{ disabled: logisticsLocked("loading") }}
                options={loadsData}
                valueKey="id"
                labelKey="name"
                placeholder={t("form.loading_location")}
            />

            <FormCombobox
                isClearIcon={false}
                label={t("form.unloading_location")}
                name="unloading"
                control={control}
                addButtonProps={{ disabled: logisticsLocked("unloading") }}
                options={unloadsData}
                valueKey="id"
                labelKey="name"
                placeholder={t("form.unloading_location")}
            />
        </div>
    </section>
)

export const CargoSection = ({ control, t, cargoTypesData, typeOptions, vehicleOptions, statusOptions, logisticsLocked, isLogisticsOrder }: Base & { cargoTypesData: Opt[]; typeOptions: Opt[]; vehicleOptions: { id: number; label: string }[]; statusOptions: Opt[]; logisticsLocked: LockFn; isLogisticsOrder: boolean }) => (
    <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormCombobox
                isClearIcon={false}
                label={t("form.cargo_type")}
                name="cargo_type"
                control={control}
                addButtonProps={{ disabled: logisticsLocked("cargo_type") }}
                options={cargoTypesData}
                valueKey="id"
                labelKey="name"
                placeholder={t("form.cargo_type")}
            />

            <FormCombobox
                isClearIcon={false}
                label={t("form.trip_type")}
                name="type"
                control={control}
                addButtonProps={{ disabled: isLogisticsOrder }}
                options={typeOptions}
                valueKey="id"
                labelKey="name"
                placeholder={t("form.trip_type")}
            />

            <FormCombobox
                isClearIcon={false}
                label={t("form.truck")}
                name="vehicle"
                control={control}
                options={vehicleOptions}
                valueKey="id"
                labelKey="label"
                placeholder={t("form.truck")}
            />

            <FormCombobox
                isClearIcon={false}
                label={t("table.status")}
                name="status"
                control={control}
                addButtonProps={{ disabled: isLogisticsOrder }}
                options={statusOptions}
                valueKey="id"
                labelKey="name"
                placeholder={t("table.status")}
            />

            <div className="md:col-span-2">
                <FormCheckbox
                    control={control}
                    name="out_of_contract"
                    label={t("form.out_of_contract")}
                />
            </div>
        </div>
    </section>
)
