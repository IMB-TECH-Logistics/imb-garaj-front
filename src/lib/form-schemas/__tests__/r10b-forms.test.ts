import type { z } from "zod"
import type { TFunction } from "i18next"
import type { FieldValues, RegisterOptions } from "react-hook-form"
import { describe, expect, it } from "vitest"
import { isWithinMoneyLimit } from "../../money-limit"
import { dynamicResolver } from "../../required-schema"
import {
    createReysResolver,
    financeTruckSchema,
    finishedResolver,
    managersTripResolver,
    rentAddSchema,
    rentEditSchema,
    techExpenseResolver,
    transferResolver,
    tripOrdersResolver,
    tripSchema,
} from "../r10b"
import { runNative, runZod, runZodResolver } from "./rhf-oracle"

// eski qoidalar shu yerda MUSTAQIL (komponentlardagi matnlar bilan) yozilgan
const t = ((k: string, o?: Record<string, unknown>) =>
    o ? `${k}|${JSON.stringify(o)}` : k) as unknown as TFunction

type Rules = Record<string, RegisterOptions<FieldValues>>
const VALUES = ["", undefined, null, " ", "x", 0, "0", -1, 5, "5", 3.5, "1e30", "12.5,7.3", "41.3, 69.2"]

const setPath = (o: FieldValues, path: string, v: unknown): FieldValues => {
    const c = structuredClone(o)
    const keys = path.split(".")
    let cur = c
    for (const k of keys.slice(0, -1)) cur = cur[k] ??= {}
    cur[keys[keys.length - 1]!] = v
    return c
}

type Runner = (v: FieldValues, names: string[]) => ReturnType<typeof runZod>

async function compare(rules: Rules, good: FieldValues, run: Runner, extra: FieldValues[] = []) {
    const names = Object.keys(rules)
    const cases: FieldValues[] = [good, { ...good, extra_id: 7 }, ...extra]
    for (const n of names) for (const v of VALUES) cases.push(setPath(good, n, v))
    let withErrors = 0
    for (const c of cases) {
        const a = await runNative(rules, c)
        const b = await run(c, names)
        expect(b.errors).toEqual(a.errors)
        expect(b.data).toEqual(a.data)
        if (Object.keys(a.errors).length) withErrors++
    }
    // oracle haqiqatan ham xatolarni ushlayotganiga ishonch
    expect(withErrors).toBeGreaterThan(0)
}
const viaSchema = (schema: z.ZodTypeAny): Runner => (v, names) => runZod(schema, v, names)
const viaResolver = (resolver: unknown): Runner => (v, names) => runZodResolver(resolver, v, names)

const sel = (label?: string): RegisterOptions<FieldValues> => ({
    required: label ? t("ui.common.select_item", { label }) : t("ui.common.select_value"),
})
const num = (label?: string): RegisterOptions<FieldValues> => ({
    required: label ? t("validation.required_field", { field: label }) : t("validation.required"),
})
const date: RegisterOptions<FieldValues> = { required: t("ui.common.select_date") }
const inp = (label: string): RegisterOptions<FieldValues> => ({
    required: t("validation.required_field", { field: label }),
})
const gt0 = (msg: string) => (v: unknown) => Number(v) > 0 || msg

describe("ombor/transfer-modal (qator xabari unit_name ga bog'liq)", () => {
    const stock = [
        { product: 1, unit_name: "kg" },
        { product: 2, unit_name: "dona" },
    ]
    const lines = [
        { product: 1, quantity: "1" },
        { product: 2, quantity: "2" },
        { product: 9, quantity: "3" },
    ]
    const good = { from_tenant: 1, date: "2026-01-01", comment: "c", lines }
    const rulesFor = (ls: typeof lines): Rules => {
        const r: Rules = { from_tenant: sel(t("wh.transfer.from")), date }
        ls.forEach((l, i) => {
            r[`lines.${i}.product`] = sel(t("wh.product"))
            const row = stock.find((s) => s.product === Number(l.product))
            r[`lines.${i}.quantity`] = num(
                row ? `${t("form.quantity")} (${row.unit_name})` : t("form.quantity"),
            )
        })
        return r
    }
    it("3 qatorli (ma'lum, ma'lum, noma'lum mahsulot)", async () => {
        const resolver = transferResolver(t, () => stock)
        await compare(rulesFor(lines), good, viaResolver(resolver))
    })
    it("qator yo'q va bitta qator", async () => {
        const resolver = transferResolver(t, () => stock)
        await compare(rulesFor([]), { ...good, lines: [] }, viaResolver(resolver))
        await compare(rulesFor(lines.slice(0, 1)), { ...good, lines: lines.slice(0, 1) }, viaResolver(resolver))
    })
    it("mahsulot almashsa yorliq o'zgaradi (product bo'sh -> yorliqsiz)", async () => {
        const resolver = transferResolver(t, () => stock)
        const v = { ...good, lines: [{ product: "", quantity: "" }] }
        const a = await runNative(rulesFor([{ product: "" as never, quantity: "" }]), v)
        const b = await runZodResolver(resolver, v, Object.keys(rulesFor([{ product: "" as never, quantity: "" }])))
        expect(b.errors).toEqual(a.errors)
        expect(b.errors["lines.0.quantity"]).toBe(t("validation.required_field", { field: t("form.quantity") }))
    })
})

describe("texnik-check/add-expense", () => {
    const base = { vehicle: 3, category: 1, date: "2026-01-01", comment: "", items: [{ product: 1, lot: 2, quantity: "1", odometer: "" }] }
    it("oddiy (ombor emas): amount>0", async () => {
        const rules: Rules = {
            vehicle: sel(t("form.vehicle")),
            amount: { ...num(t("form.amount")), validate: gt0(t("fleet.texnik.err_amount_positive")) },
            date,
        }
        await compare(rules, { ...base, amount: "5" }, viaResolver(techExpenseResolver(t, () => false)))
    })
    it("ombor: xizmat qatorlari (ichma-ich massiv)", async () => {
        const services = [{ comment: "a", amount: "5" }, { comment: "b", amount: "7" }]
        const rules: Rules = {
            vehicle: sel(t("form.vehicle")),
            date,
            "services.0.comment": { validate: (v: unknown) => !!String(v ?? "").trim() },
            "services.0.amount": { validate: (v: unknown) => Number(v) > 0 },
            "services.1.comment": { validate: (v: unknown) => !!String(v ?? "").trim() },
            "services.1.amount": { validate: (v: unknown) => Number(v) > 0 },
        }
        await compare(rules, { ...base, services }, viaResolver(techExpenseResolver(t, () => true)))
        await compare(
            { vehicle: rules.vehicle!, date },
            { ...base, services: [] },
            viaResolver(techExpenseResolver(t, () => true)),
        )
    })
})

describe("kontragent rent-add-form / rent-edit-form", () => {
    const v = (x: unknown) => Number(x) > 0 || t("investors.errors.gt_zero")
    it("add", async () => {
        const rules: Rules = {
            vehicle: sel(t("fin_report.vehicle")),
            part: sel(t("fin_report.rent_card.part")),
            monthly_usd: { ...num(t("fin_report.rent_card.monthly_usd")), validate: v },
        }
        await compare(
            rules,
            { vehicle: 4, part: "head", monthly_usd: 100, vat_percent: 12, since: "", price_usd: "", price_rate: "" },
            viaSchema(rentAddSchema(t)),
        )
    })
    it("edit", async () => {
        const rules: Rules = { monthly_usd: { ...num(t("fin_report.rent_card.monthly_usd")), validate: v } }
        await compare(
            rules,
            { price_usd: "", price_rate: "", monthly_usd: 100, vat_percent: 12, since: "" },
            viaSchema(rentEditSchema(t)),
        )
    })
})

describe("managers-trips/finished (RHF min qoidasi bilan)", () => {
    for (const showEnd of [true, false]) {
        for (const startMileage of [0, 1000]) {
            it(`showEnd=${showEnd} start_mileage=${startMileage}`, async () => {
                const rules: Rules = {
                    ...(showEnd ? { end: date } : {}),
                    end_mileage: {
                        ...num(t("table.end_mileage")),
                        min: { value: startMileage, message: t("trips.finish.min_end_mileage", { value: startMileage }) },
                    },
                    end_fuel: num(t("trips.finish.remaining_fuel", { unit: "litr" })),
                }
                const resolver = finishedResolver(t, () => ({ showEnd, startMileage, fuelUnit: "litr" }))
                await compare(rules, { end: "2026-01-01", end_mileage: 5000, end_fuel: 10, id: 5 }, viaResolver(resolver), [
                    { end: "2026-01-01", end_mileage: 999, end_fuel: 10 },
                    { end: "2026-01-01", end_mileage: "1000", end_fuel: 0 },
                    { end: "2026-01-01", end_mileage: "999.5", end_fuel: "x" },
                ])
            })
        }
    }
})

describe("managers-trips/create", () => {
    for (const showStart of [true, false]) {
        for (const isEdit of [true, false]) {
            it(`showStart=${showStart} isEdit=${isEdit}`, async () => {
                const startLabel = `${t("table.start_mileage")} (123)`
                const rules: Rules = {
                    driver: sel(t("form.driver")),
                    ...(showStart ? { start: date } : {}),
                    start_mileage: num(startLabel),
                    ...(isEdit ? { end_mileage: num(t("table.end_mileage")) } : {}),
                }
                const resolver = managersTripResolver(t, () => ({ showStart, isEdit, startMileageLabel: startLabel }))
                await compare(
                    rules,
                    { driver: 2, start: "2026-01-01", start_mileage: 10, end_mileage: 20, advance: "", id: 9 },
                    viaResolver(resolver),
                )
            })
        }
    }
})

describe("trip/create", () => {
    it("vehicle/driver/start/end", async () => {
        const rules: Rules = {
            vehicle: sel(t("form.truck")),
            driver: sel(t("form.driver")),
            start: date,
            end: date,
        }
        await compare(rules, { vehicle: 1, driver: 2, start: "2026-01-01", end: "2026-01-02" }, viaSchema(tripSchema(t)))
    })
})

describe("trip-orders/create (index + expense)", () => {
    for (const n of [1, 2]) {
        it(`${n} ta to'lov qatori`, async () => {
            const incomes = Array.from({ length: n }, () => ({ payment_type: 1, amount: "5" }))
            const rules: Rules = {
                type: sel(t("form.order_type")),
                date,
                client: sel(t("form.cargo_owner")),
                loading: sel(t("form.loading_address")),
                unloading: sel(t("form.unloading_address")),
                cargo_type: sel(t("form.cargo_type")),
            }
            incomes.forEach((_, i) => {
                rules[`incomes.${i}.payment_type`] = sel(t("form.payment_type"))
                rules[`incomes.${i}.amount`] = num(t("table.amount"))
            })
            await compare(
                rules,
                { type: 1, date: "2026-01-01", client: 2, loading: 3, unloading: 4, cargo_type: 5, trip: 8, incomes },
                viaResolver(tripOrdersResolver(t)),
            )
        })
    }
})

describe("finance/create", () => {
    it("transport", async () => {
        const rules: Rules = {
            truck_number: inp(t("form.truck_number_plate")),
            truck_passport: inp(t("form.tech_passport_num")),
            driver: sel(t("form.driver")),
            fuel: sel(t("form.fuel_type")),
            truck_type: sel(t("form.vehicle_type")),
            trailer_type: sel(t("form.trailer_type")),
        }
        await compare(
            rules,
            { truck_number: "01A", truck_passport: "AS1", driver: 1, fuel: "diesel", truck_type: 2, trailer_type: 3, trailer_number: "" },
            viaSchema(financeTruckSchema(t)),
        )
    })
})

describe("manager-reys/create-reys (faoliyat/naqd/nuqta shartlari)", () => {
    const parsePoint = (s: string) => {
        const m = /^\s*(-?\d+(\.\d+)?)\s*,\s*(-?\d+(\.\d+)?)\s*$/.exec(s)
        return m ? [Number(m[1]), Number(m[3])] : null
    }
    const isNaqdPaymentType = (id: unknown) => id === 7
    const pointValidate = (v: string) => !v?.trim() || !!parsePoint(v) || t("trips.reys_cols.point_invalid")

    const incomesRules = (rows: { payment_type: unknown }[]): Rules => {
        const r: Rules = {}
        rows.forEach((row, i) => {
            const first = i === 0
            r[`incomes.${i}.payment_type`] = sel(first ? t("form.payment_type") : "")
            r[`incomes.${i}.amount`] = {
                ...num(first ? t("form.amount") : undefined),
                validate: (v: unknown) =>
                    Number(v) > 0 ? isWithinMoneyLimit(v) || t("validation.max_amount") : t("kassa.amount_gt_zero"),
            }
            if (isNaqdPaymentType(row.payment_type)) {
                r[`incomes.${i}.cash_receiver`] = sel(first ? t("trips.reys_cols.cash_receiver") : "")
            }
        })
        return r
    }

    const goodBase = {
        loading: 1, unloading: 2, load_point: "41.3, 69.2", unload_point: "41.1, 69.0", trip: 4,
        cargo_type: 1, date: "2026-01-01", started_at: "2026-01-01 10:00", finished_at: "",
        client: 3, direction: null, salary_amount: 150000, driver: null, trailer_number: null,
        images: [],
    }
    const rows = [
        { payment_type: 7, amount: "5", cash_receiver: "driver" },
        { payment_type: 8, amount: "6", cash_receiver: "driver" },
    ]

    const scenarios: { name: string; activity: unknown; is_naqd: boolean; isLogisticsOrder: boolean; pointsRequired: boolean }[] = []
    for (const activity of ["1", undefined, "", "2", "3", "4", "5", "9"])
        for (const is_naqd of [false, true])
            for (const isLogisticsOrder of [false, true])
                for (const pointsRequired of [false, true])
                    scenarios.push({ name: `a=${String(activity)} naqd=${is_naqd} log=${isLogisticsOrder} req=${pointsRequired}`, activity, is_naqd, isLogisticsOrder, pointsRequired })

    for (const s of scenarios) {
        it(s.name, async () => {
            const activity = s.activity as string
            const isReys = !activity || activity === "1"
            const rules: Rules = { activity: sel(t("table.status")), date }
            if (isReys) {
                if (!s.is_naqd) rules.client = sel(t("form.cargo_owner"))
                rules.loading = sel()
                rules.unloading = sel()
                if (!s.isLogisticsOrder) {
                    for (const [name, label] of [["load_point", t("trips.reys_cols.point_load")], ["unload_point", t("trips.reys_cols.point_unload")]] as const) {
                        rules[name] = { ...(s.pointsRequired ? inp(label) : {}), validate: pointValidate }
                    }
                }
                if (s.is_naqd) Object.assign(rules, incomesRules(rows))
            }
            if (activity === "4" || activity === "5") rules.loading = sel(t("form.loading_location"))
            if (activity === "2" || activity === "3") {
                rules.started_at = { required: t("ui.common.select_item", { label: t("table.start_time") }) }
            }
            const resolver = createReysResolver(t, () => ({
                isLogisticsOrder: s.isLogisticsOrder,
                pointsRequired: s.pointsRequired,
                parsePoint,
                isNaqdPaymentType,
            }))
            const good = { ...goodBase, activity: s.activity, is_naqd: s.is_naqd, incomes: rows }
            // nuqta maydonlariga raqam yozilmaydi (eski validate ham .trim() da yiqilardi)
            const values = VALUES.filter((v) => typeof v !== "number")
            const names = Object.keys(rules)
            const cases: FieldValues[] = [good]
            for (const n of names)
                for (const v of n.endsWith("_point") ? values : VALUES) cases.push(setPath(good, n, v))
            for (const c of cases) {
                const a = await runNative(rules, c)
                const b = await runZodResolver(resolver, c, names)
                expect(b.errors).toEqual(a.errors)
                expect(b.data).toEqual(a.data)
            }
        })
    }
})

it("dynamicResolver import butunligi", () => {
    expect(typeof dynamicResolver).toBe("function")
})
