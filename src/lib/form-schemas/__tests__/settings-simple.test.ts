import type { TFunction } from "i18next"
import type { FieldValues, RegisterOptions } from "react-hook-form"
import { describe, expect, it } from "vitest"
import {
    cashFlowSchema,
    customerSchema,
    expenseTypeSchema,
    garageAreaSchema,
    paymentTypeSchema,
    petrolStationSchema,
    productSchema,
    proposalEditSchema,
    regionSchema,
    roleSchema,
    tariffSchema,
    topUpSchema,
    trailerSchema,
    vehicleSettingsSchema,
    vehicleTypeSchema,
} from "../settings-simple"
import { runNative, runZod } from "./rhf-oracle"

const t = ((k: string, o?: Record<string, unknown>) =>
    o ? `${k}|${JSON.stringify(o)}` : k) as unknown as TFunction

// Komponentlardagi (eski) qoidalar: FormInput / FormNumberInput / FormCombobox / FormDatePicker
const inputReq = (label: string): RegisterOptions<FieldValues> => ({
    required: t("validation.required_field", { field: label }),
})
const selectReq = (label: string): RegisterOptions<FieldValues> => ({
    required: t("ui.common.select_item", { label }),
})
const dateReq: RegisterOptions<FieldValues> = { required: t("ui.common.select_date") }

const EMPTY_LIKE = ["", undefined, null, " ", "x", 0, 5, "5", [], ["a"]]

/** har bir maydon uchun: boshqa maydonlar to'g'ri, shu maydon qiymat matritsasi bo'yicha aylanadi */
async function compare(
    rules: Record<string, RegisterOptions<FieldValues>>,
    schema: Parameters<typeof runZod>[1] extends never ? never : Parameters<typeof runZod>[0],
    good: FieldValues,
    matrix: Record<string, unknown[]> = {},
) {
    const names = Object.keys(rules)
    const cases: FieldValues[] = [good, { ...good, extra_id: 7 }]
    for (const n of names) for (const v of matrix[n] ?? EMPTY_LIKE) cases.push({ ...good, [n]: v })
    cases.push(Object.fromEntries(names.map((n) => [n, ""])))
    for (const c of cases) {
        const a = await runNative(rules, c)
        const b = await runZod(schema, c, names)
        expect({ c, ...b }).toEqual({ c, ...a })
    }
}

describe("oddiy formalar: eski RHF qoidalari == zodResolver", () => {
    it("garage-areas", () =>
        compare({ name: inputReq("form.name") }, garageAreaSchema(t), { name: "A", coordinates: "1,2", radius_m: 300 }))
    it("roles", () =>
        compare({ name: inputReq("form.user_role") }, roleSchema(t), { name: "A", actions: ["x"] }))
    it("payment-type", () =>
        compare(
            { name: inputReq("form.payment_type"), method: selectReq("form.method") },
            paymentTypeSchema(t),
            { id: 1, name: "A", method: 2 },
        ))
    it("vehicle-types", () =>
        compare(
            { name: inputReq("form.name"), type: selectReq("table.type") },
            vehicleTypeSchema(t),
            { name: "A", type: "truck" },
        ))
    for (const label of ["form.amount", "form.give_salary", "page.vt_prastoy_daily"]) {
        it(`driver-salaries tariff (${label})`, () =>
            compare(
                { amount: inputReq(label), valid_from: dateReq },
                tariffSchema(t, label),
                { amount: "1000", valid_from: "2026-12-01" },
            ))
    }
    it("petrol top-up (required + validate > 0)", () =>
        compare(
            {
                amount: {
                    required: t("validation.required_field", { field: "form.amount" }),
                    validate: (v) => Number(v) > 0 || t("settings.petrol.amount_gt_zero"),
                },
            },
            topUpSchema(t),
            { amount: "100", comment: "", paid_at: null },
            { amount: ["", undefined, null, " ", "x", 0, "0", -5, "-5", 5, "5", "1.5"] },
        ))
    it("petrol edit-cashflow", () =>
        compare({ amount: inputReq("form.amount") }, cashFlowSchema(t), { amount: "10", quantity: "", comment: "" }))
    it("customers", () =>
        compare({ name: inputReq("form.company_name") }, customerSchema(t), { name: "A", code: "", percent: 5 }))
    it("trailer", () =>
        compare({ trailer_number: inputReq("form.trailer_number") }, trailerSchema(t), { trailer_number: "T1", vehicle: null }))
    it("expenses-types", () =>
        compare(
            {
                name: inputReq("form.expense_name"),
                type: selectReq("form.applies_to"),
                flow_type: selectReq("form.direction"),
            },
            expenseTypeSchema(t),
            { name: "A", type: 1, flow_type: 2, report_line: "none" },
        ))
    it("regions", () =>
        compare({ name: inputReq("form.name") }, regionSchema(t), { name: "A", country: "1", parent: null }))
    it("product-catalog", () =>
        compare(
            {
                name: inputReq("form.name"),
                unit: selectReq("form.unit"),
                min_quantity: inputReq("wh.min_quantity"),
            },
            productSchema(t),
            { name: "A", unit: 3, min_quantity: "1" },
        ))
    it("route-configs proposal EditForm", () =>
        compare({ price: inputReq("form.amount") }, proposalEditSchema(t), { price: 100, valid_from: "" }))

    for (const bank of [false, true]) {
        it(`petrol add-petrol (bank=${bank})`, () =>
            compare(
                {
                    name: inputReq("form.name"),
                    inn: {
                        validate: (v) =>
                            !v || /^(\d{9}|\d{14})$/.test(String(v).trim()) || t("settings.petrol.inn_invalid"),
                    },
                    address: inputReq("form.address"),
                    ...(bank ? { fuel_type: selectReq("settings.petrol.fuel_type") } : {}),
                },
                petrolStationSchema(t, bank),
                { name: "A", inn: "", address: "B", fuel_type: "methane", latitude: 1, longitude: 2, has_contract: false },
                {
                    inn: ["", undefined, null, "123", "312993579", " 312993579 ", "12345678901234", "abc", 312993579],
                },
            ))
    }

    it("vehicles/add-vehicle (year + stir validate)", () => {
        const y = new Date().getFullYear()
        return compare(
            {
                truck_number: inputReq("form.vehicle_number"),
                truck_type: selectReq("form.vehicle_type"),
                year: {
                    validate: (v: string | number) => {
                        if (v === "" || v === null || v === undefined) return true
                        const maxYear = new Date().getFullYear() + 1
                        const year = Number(v)
                        return (
                            (year >= 1950 && year <= maxYear) ||
                            t("settings.vehicles.year_range", { min: 1950, max: maxYear })
                        )
                    },
                },
                stir: {
                    validate: (v: string) => {
                        if (!v) return true
                        if (!/^\d+$/.test(v)) return t("validation.numbers_only")
                        if (v.length !== 9 && v.length !== 14) return t("settings.vehicles.stir_len")
                        return true
                    },
                },
            },
            vehicleSettingsSchema(t),
            { truck_number: "01A", truck_type: 2, year: "2020", stir: "", fuel: "methane" },
            {
                year: ["", undefined, null, 1949, 1950, "1950", y, y + 1, y + 2, "abc", 0],
                stir: ["", undefined, null, "123", "123456789", "12345678901234", "12345678a", "1234567890"],
            },
        )
    })

    it("oracle ishlaydi: eski qoida bo'sh qiymatda xato beradi, to'g'rida payload qaytaradi", async () => {
        const bad = await runNative({ name: inputReq("form.name") }, { name: "" })
        expect(bad.errors.name).toBe('validation.required_field|{"field":"form.name"}')
        const ok = await runNative({ name: inputReq("form.name") }, { name: "A", id: 3 })
        expect(ok).toEqual({ errors: {}, data: { name: "A", id: 3 } })
    })

    it("xato matni: bo'sh nom aynan required_field", async () => {
        const r = await runZod(garageAreaSchema(t), { name: "" }, ["name"])
        expect(r.errors.name).toBe('validation.required_field|{"field":"form.name"}')
    })
})
