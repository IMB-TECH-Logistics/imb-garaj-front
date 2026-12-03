import type { TFunction } from "i18next"
import { formSchema, optionalValidated, requiredDate, requiredField, requiredSelect } from "../required-schema"

/** settings/garage-areas/add-garage-area.tsx */
export const garageAreaSchema = (t: TFunction) =>
    formSchema({ name: requiredField(t, t("form.name")) })

/** settings/roles/add-roles.tsx */
export const roleSchema = (t: TFunction) =>
    formSchema({ name: requiredField(t, t("form.user_role")) })

/** settings/payment-type/add-payment.tsx */
export const paymentTypeSchema = (t: TFunction) =>
    formSchema({
        name: requiredField(t, t("form.payment_type")),
        method: requiredSelect(t, t("form.method")),
    })

/** settings/vehicle-types/add-vehicle.tsx */
export const vehicleTypeSchema = (t: TFunction) =>
    formSchema({
        name: requiredField(t, t("form.name")),
        type: requiredSelect(t, t("table.type")),
    })

/** settings/driver-salaries: edit-salary-modal, bulk-salary-modal, prastoy-card (summa + sana) */
export const tariffSchema = (t: TFunction, amountLabel: string) =>
    formSchema({
        amount: requiredField(t, amountLabel),
        valid_from: requiredDate(t),
    })

/** settings/petrol-stations/top-up-modal.tsx */
export const topUpSchema = (t: TFunction) =>
    formSchema({
        amount: requiredField(
            t,
            t("form.amount"),
            (v) => Number(v) > 0 || t("settings.petrol.amount_gt_zero"),
        ),
    })

/** settings/petrol-stations/edit-cashflow-modal.tsx */
export const cashFlowSchema = (t: TFunction) =>
    formSchema({ amount: requiredField(t, t("form.amount")) })

/** settings/customers/add-customers.tsx */
export const customerSchema = (t: TFunction) =>
    formSchema({ name: requiredField(t, t("form.company_name")) })

/** settings/petrol-stations/add-petrol.tsx — fuel_type faqat bank shoxobchasida ko'rinadi (required) */
export const petrolStationSchema = (t: TFunction, bankStation: boolean) =>
    formSchema({
        name: requiredField(t, t("form.name")),
        inn: optionalValidated(
            (v) => !v || /^(\d{9}|\d{14})$/.test(String(v).trim()) || t("settings.petrol.inn_invalid"),
        ),
        address: requiredField(t, t("form.address")),
        ...(bankStation ? { fuel_type: requiredSelect(t, t("settings.petrol.fuel_type")) } : {}),
    })

/** settings/vehicles/add-trailer.tsx */
export const trailerSchema = (t: TFunction) =>
    formSchema({ trailer_number: requiredField(t, t("form.trailer_number")) })

/** settings/expenses-types/add-expenses.tsx */
export const expenseTypeSchema = (t: TFunction) =>
    formSchema({
        name: requiredField(t, t("form.expense_name")),
        type: requiredSelect(t, t("form.applies_to")),
        flow_type: requiredSelect(t, t("form.direction")),
    })

/** settings/locations/tables/table-detail/regions/add-regions.tsx */
export const regionSchema = (t: TFunction) =>
    formSchema({ name: requiredField(t, t("form.name")) })

/** settings/product-catalog/add-product.tsx */
export const productSchema = (t: TFunction) =>
    formSchema({
        name: requiredField(t, t("form.name")),
        unit: requiredSelect(t, t("form.unit")),
        min_quantity: requiredField(t, t("wh.min_quantity")),
    })

/** settings/route-configs/proposal.tsx (EditForm) */
export const proposalEditSchema = (t: TFunction) =>
    formSchema({ price: requiredField(t, t("form.amount")) })

/** settings/vehicles/add-vehicle.tsx */
export const MIN_VEHICLE_YEAR = 1950
export const vehicleSettingsSchema = (t: TFunction) =>
    formSchema({
        truck_number: requiredField(t, t("form.vehicle_number")),
        truck_type: requiredSelect(t, t("form.vehicle_type")),
        year: optionalValidated((v) => {
            if (v === "" || v === null || v === undefined) return true
            const maxYear = new Date().getFullYear() + 1
            const year = Number(v)
            return (
                (year >= MIN_VEHICLE_YEAR && year <= maxYear) ||
                t("settings.vehicles.year_range", { min: MIN_VEHICLE_YEAR, max: maxYear })
            )
        }),
        stir: optionalValidated((v) => {
            if (!v) return true
            if (!/^\d+$/.test(v)) return t("validation.numbers_only")
            if (v.length !== 9 && v.length !== 14) return t("settings.vehicles.stir_len")
            return true
        }),
    })
