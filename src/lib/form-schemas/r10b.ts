import type { TFunction } from "i18next"
import { z } from "zod"
import { isWithinMoneyLimit } from "../money-limit"
import {
    dynamicResolver,
    formSchema,
    optionalValidated,
    reqMsg,
    requiredValue,
} from "../required-schema"

/**
 * R10b: R10 da "o'tmay qolgan" formalar. Har sxema eski RHF qoidalari bilan
 * (FormInput/FormNumberInput/FormCombobox/FormDatePicker ichidagi `rules`) bir xil
 * xato matni va bir xil payload beradi — isboti __tests__/r10b-forms.test.ts.
 */

type V = (v: unknown) => true | string | boolean
type Line = Record<string, unknown>

const arr = (v: unknown): Line[] => (Array.isArray(v) ? (v as Line[]) : [])

/** Massiv elementlari soni qiymatga qarab (useFieldArray): har yuborishda qayta quriladi. */
const lineTuple = (values: unknown, build: (line: Line, i: number) => z.ZodTypeAny) =>
    z.tuple(arr(values).map(build) as [z.ZodTypeAny, ...z.ZodTypeAny[]])

const gt0 = (message: string): V => (v) => Number(v) > 0 || message

/** RHF `min` qoidasi (Controller): bo'sh emas va son bo'lsa `+qiymat < min` xato. */
export const rhfMin =
    (min: number, message: string): V =>
    (v) => {
        if (v === null || v === undefined || v === "") return true
        if (Number.isNaN(v as number)) return true
        const n = v ? +v : v
        return !((n as number) < min) || message
    }

// ---------- ombor/transfer-modal ----------
export type TransferStockRow = { product: number; unit_name?: string | undefined }

/** Qator miqdori yorlig'i tanlangan mahsulot birligiga bog'liq: unit_name. */
export function transferResolver(t: TFunction, getStock: () => TransferStockRow[]) {
    return dynamicResolver((values) => {
        const stock = getStock()
        return formSchema({
            from_tenant: requiredValue(reqMsg.select(t, t("wh.transfer.from"))),
            date: requiredValue(reqMsg.date(t)),
            lines: lineTuple(values?.lines, (line) => {
                const row = stock.find((s) => s.product === Number(line?.product))
                const label =
                    row ? `${t("form.quantity")} (${row.unit_name})` : t("form.quantity")
                return formSchema({
                    product: requiredValue(reqMsg.select(t, t("wh.product"))),
                    quantity: requiredValue(reqMsg.number(t, label)),
                })
            }),
        })
    })
}

// ---------- texnik-check/add-expense ----------
export function techExpenseResolver(t: TFunction, getIsWarehouse: () => boolean) {
    return dynamicResolver((values) => {
        const base = {
            vehicle: requiredValue(reqMsg.select(t, t("form.vehicle"))),
            date: requiredValue(reqMsg.date(t)),
        }
        if (getIsWarehouse()) {
            return formSchema({
                ...base,
                services: lineTuple(values?.services, () =>
                    formSchema({
                        comment: optionalValidated((v) => !!String(v ?? "").trim()),
                        amount: optionalValidated((v) => Number(v) > 0),
                    }),
                ),
            })
        }
        return formSchema({
            ...base,
            amount: requiredValue(
                reqMsg.number(t, t("form.amount")),
                gt0(t("fleet.texnik.err_amount_positive")),
            ),
        })
    })
}

// ---------- kontragent/rent-add-form, rent-edit-form ----------
export function rentAddSchema(t: TFunction) {
    return formSchema({
        vehicle: requiredValue(reqMsg.select(t, t("fin_report.vehicle"))),
        part: requiredValue(reqMsg.select(t, t("fin_report.rent_card.part"))),
        monthly_usd: requiredValue(
            reqMsg.number(t, t("fin_report.rent_card.monthly_usd")),
            gt0(t("investors.errors.gt_zero")),
        ),
    })
}

export function rentEditSchema(t: TFunction) {
    return formSchema({
        monthly_usd: requiredValue(
            reqMsg.number(t, t("fin_report.rent_card.monthly_usd")),
            gt0(t("investors.errors.gt_zero")),
        ),
    })
}

// ---------- managers-trips/finished ----------
export type FinishedOpts = {
    showEnd: boolean
    startMileage: number
    fuelUnit: string
}
export function finishedResolver(t: TFunction, get: () => FinishedOpts) {
    return dynamicResolver(() => {
        const o = get()
        return formSchema({
            ...(o.showEnd ? { end: requiredValue(reqMsg.date(t)) } : {}),
            end_mileage: requiredValue(
                reqMsg.number(t, t("table.end_mileage")),
                rhfMin(o.startMileage, t("trips.finish.min_end_mileage", { value: o.startMileage })),
            ),
            end_fuel: requiredValue(
                reqMsg.number(t, t("trips.finish.remaining_fuel", { unit: o.fuelUnit })),
            ),
        })
    })
}

// ---------- managers-trips/create ----------
export type TripCreateOpts = {
    showStart: boolean
    isEdit: boolean
    startMileageLabel: string
}
export function managersTripResolver(t: TFunction, get: () => TripCreateOpts) {
    return dynamicResolver(() => {
        const o = get()
        return formSchema({
            driver: requiredValue(reqMsg.select(t, t("form.driver"))),
            ...(o.showStart ? { start: requiredValue(reqMsg.date(t)) } : {}),
            start_mileage: requiredValue(reqMsg.number(t, o.startMileageLabel)),
            ...(o.isEdit
                ? { end_mileage: requiredValue(reqMsg.number(t, t("table.end_mileage"))) }
                : {}),
        })
    })
}

// ---------- trip/create ----------
export function tripSchema(t: TFunction) {
    return formSchema({
        vehicle: requiredValue(reqMsg.select(t, t("form.truck"))),
        driver: requiredValue(reqMsg.select(t, t("form.driver"))),
        start: requiredValue(reqMsg.date(t)),
        end: requiredValue(reqMsg.date(t)),
    })
}

// ---------- trip-orders/create (index.tsx va expense.tsx) ----------
export function tripOrdersResolver(t: TFunction) {
    return dynamicResolver((values) =>
        formSchema({
            type: requiredValue(reqMsg.select(t, t("form.order_type"))),
            date: requiredValue(reqMsg.date(t)),
            client: requiredValue(reqMsg.select(t, t("form.cargo_owner"))),
            loading: requiredValue(reqMsg.select(t, t("form.loading_address"))),
            unloading: requiredValue(reqMsg.select(t, t("form.unloading_address"))),
            cargo_type: requiredValue(reqMsg.select(t, t("form.cargo_type"))),
            incomes: lineTuple(values?.incomes, () =>
                formSchema({
                    payment_type: requiredValue(reqMsg.select(t, t("form.payment_type"))),
                    amount: requiredValue(reqMsg.number(t, t("table.amount"))),
                }),
            ),
        }),
    )
}

// ---------- finance/create ----------
export function financeTruckSchema(t: TFunction) {
    return formSchema({
        truck_number: requiredValue(reqMsg.input(t, t("form.truck_number_plate"))),
        truck_passport: requiredValue(reqMsg.input(t, t("form.tech_passport_num"))),
        driver: requiredValue(reqMsg.select(t, t("form.driver"))),
        fuel: requiredValue(reqMsg.select(t, t("form.fuel_type"))),
        truck_type: requiredValue(reqMsg.select(t, t("form.vehicle_type"))),
        trailer_type: requiredValue(reqMsg.select(t, t("form.trailer_type"))),
    })
}

// ---------- manager-reys/create-reys ----------
export type CreateReysOpts = {
    /** integratsiyadan kelgan buyurtma: nuqta maydonlari ko'rsatilmaydi */
    isLogisticsOrder: boolean
    /** yangi buyurtma: nuqta majburiy */
    pointsRequired: boolean
    parsePoint: (text: string) => unknown
    isNaqdPaymentType: (paymentTypeId: unknown) => boolean
}
export function createReysResolver(t: TFunction, get: () => CreateReysOpts) {
    return dynamicResolver((values) => {
        const o = get()
        const activity = values?.activity as string
        const isReys = !activity || activity === "1"
        const isGarajOrTamir = activity === "2" || activity === "3"
        const isCity = activity === "4" || activity === "5"
        const isNaqd = !!values?.is_naqd

        const shape: Record<string, z.ZodTypeAny> = {
            activity: requiredValue(reqMsg.select(t, t("table.status"))),
            date: requiredValue(reqMsg.date(t)),
        }
        if (isReys) {
            if (!isNaqd) shape.client = requiredValue(reqMsg.select(t, t("form.cargo_owner")))
            shape.loading = requiredValue(reqMsg.select(t))
            shape.unloading = requiredValue(reqMsg.select(t))
            if (!o.isLogisticsOrder) {
                const pointRule = (label: string) => {
                    const validate: V = (v) =>
                        typeof v !== "string" ||
                        !v.trim() ||
                        !!o.parsePoint(v) ||
                        t("trips.reys_cols.point_invalid")
                    return o.pointsRequired
                        ? requiredValue(reqMsg.input(t, label), validate)
                        : optionalValidated(validate)
                }
                shape.load_point = pointRule(t("trips.reys_cols.point_load"))
                shape.unload_point = pointRule(t("trips.reys_cols.point_unload"))
            }
            if (isNaqd) {
                shape.incomes = lineTuple(values?.incomes, (row, index) => {
                    const first = index === 0
                    const r: Record<string, z.ZodTypeAny> = {
                        payment_type: requiredValue(
                            reqMsg.select(t, first ? t("form.payment_type") : ""),
                        ),
                        amount: requiredValue(
                            reqMsg.number(t, first ? t("form.amount") : undefined),
                            (v) =>
                                Number(v) > 0
                                    ? isWithinMoneyLimit(v) || t("validation.max_amount")
                                    : t("kassa.amount_gt_zero"),
                        ),
                    }
                    if (o.isNaqdPaymentType(row?.payment_type)) {
                        r.cash_receiver = requiredValue(
                            reqMsg.select(t, first ? t("trips.reys_cols.cash_receiver") : ""),
                        )
                    }
                    return formSchema(r)
                })
            }
        }
        if (isCity) {
            shape.loading = requiredValue(reqMsg.select(t, t("form.loading_location")))
        }
        if (isGarajOrTamir) {
            shape.started_at = requiredValue(reqMsg.datetime(t, t("table.start_time")))
        }
        return formSchema(shape)
    })
}
