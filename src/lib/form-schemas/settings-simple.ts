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
            const s = String(v)
            if (!/^\d+$/.test(s)) return t("validation.numbers_only")
            if (s.length !== 9 && s.length !== 14) return t("settings.vehicles.stir_len")
            return true
        }),
    })

/** settings/users/user-form-page.tsx — parol faqat yangi foydalanuvchida majburiy */
export const userSchema = (
    t: TFunction,
    isEdit: boolean,
    validateUsername: (v: unknown) => true | string,
) =>
    formSchema({
        first_name: requiredField(t, t("form.first_name")),
        last_name: requiredField(t, t("form.last_name")),
        username: requiredField(t, t("auth.username"), validateUsername),
        ...(isEdit ? {} : { password: requiredField(t, t("auth.password")) }),
        role: requiredSelect(t, t("form.user_role")),
    })

/** settings/documents/add-document.tsx — nishon bo'limi tayyor (isPrefilled) bo'lsa ko'rinmaydi */
export const documentSchema = (t: TFunction, isPrefilled: boolean, isDriverDoc: boolean) =>
    formSchema(
        isPrefilled ? {} : (
            {
                doc_type: requiredSelect(t, t("documents_page.doc_type")),
                ...(isDriverDoc ?
                    { driver: requiredSelect(t, t("documents_page.driver")) }
                :   { vehicle: requiredSelect(t, t("documents_page.vehicle")) }),
            }
        ),
    )

/** settings/documents/add-vehicle-documents.tsx — mashina tanlash faqat !isFixed da */
export const vehicleDocumentsSchema = (t: TFunction, isFixed: boolean) =>
    formSchema(isFixed ? {} : { vehicle: requiredSelect(t, t("documents_page.truck_number")) })

const isEmptyForRule = (v: unknown) => v === "" || v === undefined || v === null
const maxLen = (n: number, message: string) => (v: unknown) =>
    isEmptyForRule(v) || !(typeof v === "string" || Array.isArray(v)) || v.length <= n || message

/** settings/driver/add-driver.tsx (DriverForm) — parol faqat yangi haydovchida majburiy */
export const driverSchema = (
    t: TFunction,
    isEdit: boolean,
    validateUsername: (v: unknown) => true | string,
) =>
    formSchema({
        first_name: requiredField(t, t("form.first_name")),
        last_name: requiredField(t, t("form.last_name")),
        driver: formSchema({
            relative_contact_1: optionalValidated(maxLen(255, t("settings.driver.max_255"))),
            relative_contact_2: optionalValidated(maxLen(255, t("settings.driver.max_255"))),
            phone: requiredField(t, t("form.phone")),
            passport_serial: requiredField(t, t("form.passport"), maxLen(9, t("settings.driver.passport_len"))),
            pinfl: requiredField(t, t("form.jshshir"), (v) => {
                if (typeof v === "string" || Array.isArray(v)) {
                    if (v.length > 14 || v.length < 14) return t("settings.driver.digits_14")
                }
                return true
            }),
            driver_license: requiredField(t, t("form.license_number")),
            driver_license_date: requiredDate(t),
            experience: optionalValidated((v) => {
                if (isEmptyForRule(v)) return true
                const n = Number(v)
                return !(n < 0 || n > 60) || t("anketa.years_range")
            }),
        }),
        username: requiredField(t, t("auth.username"), validateUsername),
        ...(isEdit ? {} : { password: requiredField(t, t("auth.password")) }),
    })

/** settings/petrol-stations/add-expense-modal.tsx — miqdor yorlig'i yoqilg'i birligiga bog'liq (render paytida) */
export const petrolExpenseSchema = (t: TFunction, unitLabel: string) =>
    formSchema({
        vehicle: requiredSelect(t, t("form.truck")),
        quantity: requiredField(t, `${t("form.quantity")} (${unitLabel})`),
        amount: requiredField(t, t("form.amount")),
    })
