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
    userSchema,
    petrolExpenseSchema,
    driverSchema,
    documentSchema,
    vehicleDocumentsSchema,
    vehicleSettingsSchema,
    vehicleTypeSchema,
} from "../settings-simple"
import { dynamicResolver } from "../../required-schema"
import { runNative, runZod, runZodResolver } from "./rhf-oracle"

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
    const setPath = (o: FieldValues, path: string, v: unknown): FieldValues => {
        const c = structuredClone(o)
        const keys = path.split(".")
        let cur = c
        for (const k of keys.slice(0, -1)) cur = cur[k] ??= {}
        cur[keys[keys.length - 1]!] = v
        return c
    }
    for (const n of names) for (const v of matrix[n] ?? EMPTY_LIKE) cases.push(setPath(good, n, v))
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

    const validateUsername = (v: unknown) =>
        !String(v ?? "").toLowerCase().startsWith("global.") || "validation.reserved_username"
    for (const isEdit of [false, true]) {
        it(`users (isEdit=${isEdit})`, () =>
            compare(
                {
                    first_name: inputReq("form.first_name"),
                    last_name: inputReq("form.last_name"),
                    username: { ...inputReq("auth.username"), validate: validateUsername },
                    ...(isEdit ? {} : { password: inputReq("auth.password") }),
                    role: selectReq("form.user_role"),
                },
                userSchema(t, isEdit, validateUsername),
                { first_name: "A", last_name: "B", username: "ali1", password: "x", role: 2, actions: [], inherits_role: true },
                { username: ["", undefined, null, " ", "ali", "global.x", "GLOBAL.x", "globalx"] },
            ))
    }

    for (const isEdit of [false, true]) {
        it(`driver (isEdit=${isEdit})`, () =>
            compare(
                {
                    first_name: inputReq("form.first_name"),
                    last_name: inputReq("form.last_name"),
                    "driver.relative_contact_1": { maxLength: { value: 255, message: t("settings.driver.max_255") } },
                    "driver.relative_contact_2": { maxLength: { value: 255, message: t("settings.driver.max_255") } },
                    "driver.phone": inputReq("form.phone"),
                    "driver.passport_serial": {
                        ...inputReq("form.passport"),
                        maxLength: { value: 9, message: t("settings.driver.passport_len") },
                    },
                    "driver.pinfl": {
                        ...inputReq("form.jshshir"),
                        maxLength: { value: 14, message: t("settings.driver.digits_14") },
                        minLength: { value: 14, message: t("settings.driver.digits_14") },
                    },
                    "driver.driver_license": inputReq("form.license_number"),
                    "driver.driver_license_date": dateReq,
                    "driver.experience": {
                        min: { value: 0, message: t("anketa.years_range") },
                        max: { value: 60, message: t("anketa.years_range") },
                    },
                    username: { ...inputReq("auth.username"), validate: validateUsername },
                    ...(isEdit ? {} : { password: inputReq("auth.password") }),
                },
                driverSchema(t, isEdit, validateUsername),
                {
                    first_name: "A",
                    last_name: "B",
                    username: "ali",
                    password: "x",
                    driver: {
                        relative_contact_1: "",
                        relative_contact_2: "",
                        phone: "901234567",
                        passport_serial: "AB1234567",
                        pinfl: "12345678901234",
                        driver_license: "AA1",
                        driver_license_date: "2030-01-01",
                        experience: "5",
                        middle_name: "M",
                        license_categories: ["B"],
                    },
                },
                {
                    first_name: ["", undefined, null, " "],
                    "driver.relative_contact_1": ["", undefined, "a".repeat(255), "a".repeat(256)],
                    "driver.passport_serial": ["", undefined, "AB1234567", "AB12345678", "A".repeat(10)],
                    "driver.pinfl": ["", undefined, null, "123", "12345678901234", "123456789012345", 12345678901234],
                    "driver.experience": ["", undefined, null, "0", 0, "60", "61", -1, "-1", "abc", 5],
                    "driver.phone": ["", undefined, null, "901234567", "+998 90 123 45 67"],
                    "driver.driver_license_date": ["", undefined, null, "2030-01-01"],
                    username: ["", undefined, "global.x", "ok"],
                },
            ))
    }

    it("petrol add-expense (miqdor yorlig'i birlik bilan)", () =>
        compare(
            {
                vehicle: selectReq("form.truck"),
                quantity: inputReq("form.quantity (settings.petrol.unit_m3)"),
                amount: inputReq("form.amount"),
            },
            petrolExpenseSchema(t, "settings.petrol.unit_m3"),
            { vehicle: 1, other_vehicle: "", quantity: "10", amount: "5", comment: "", trip: "", order: "", receipt: null, paid_at: null },
        ))

    for (const isPrefilled of [false, true]) {
        for (const isDriverDoc of [false, true]) {
            it(`documents (prefilled=${isPrefilled}, driver=${isDriverDoc})`, () =>
                compare(
                    isPrefilled ? {} : {
                        doc_type: selectReq("documents_page.doc_type"),
                        ...(isDriverDoc ?
                            { driver: selectReq("documents_page.driver") }
                        :   { vehicle: selectReq("documents_page.vehicle") }),
                    },
                    documentSchema(t, isPrefilled, isDriverDoc),
                    { doc_type: isDriverDoc ? "driver_license" : "x", driver: 1, vehicle: 2, expires: "2026-01-01" },
                ))
        }
    }
    it("documents: dynamicResolver doc_type ga qarab tanlaydi", async () => {
        const r = (d: string) =>
            runZodResolver(
                dynamicResolver((v) => documentSchema(t, false, v?.doc_type === "driver_license")),
                { doc_type: d, driver: "", vehicle: "" },
                ["doc_type", "driver", "vehicle"],
            )
        expect(Object.keys((await r("driver_license")).errors)).toEqual(["driver"])
        expect(Object.keys((await r("insurance")).errors)).toEqual(["vehicle"])
    })
    for (const isFixed of [false, true]) {
        it(`vehicle-documents (fixed=${isFixed})`, () =>
            compare(
                isFixed ? {} : { vehicle: selectReq("documents_page.truck_number") },
                vehicleDocumentsSchema(t, isFixed),
                { vehicle: 4, truck_passport: "x" },
            ))
    }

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

describe("userSchema — F14 (YANGI-1): bo'sh yuborishda xatolar sinxron chiqadi", () => {
    it("bo'sh forma: 5 majburiy maydon xatosi, async kutishsiz (safeParse)", () => {
        const validateUsername = (v: unknown) => !String(v ?? "").toLowerCase().startsWith("global.") || "reserved"
        const r = userSchema(t, false, validateUsername).safeParse({
            first_name: "", last_name: "", username: "", password: "", role: undefined, actions: [], inherits_role: true,
        })
        expect(r.success).toBe(false)
        if (!r.success) {
            expect(r.error.issues.map((i) => i.path[0]).sort()).toEqual(["first_name", "last_name", "password", "role", "username"])
        }
    })
})
