import type { TFunction } from "i18next"
import type { FieldValues, RegisterOptions } from "react-hook-form"
import { describe, expect, it } from "vitest"
import { z } from "zod"
import { dynamicResolver, formSchema, reqMsg, requiredValue } from "../../required-schema"
import { isWithinMoneyLimit } from "../../money-limit"
import { runNative, runZod, runZodResolver } from "./rhf-oracle"

const t = ((k: string, o?: Record<string, unknown>) =>
    o ? `${k}|${JSON.stringify(o)}` : k) as unknown as TFunction

type Rules = Record<string, RegisterOptions<FieldValues>>
const VALUES = ["", undefined, null, " ", "x", 0, "0", -1, 5, "5", "1e30", 999999999999999]

const setPath = (o: FieldValues, path: string, v: unknown): FieldValues => {
    const c = structuredClone(o)
    const keys = path.split(".")
    let cur = c
    for (const k of keys.slice(0, -1)) cur = cur[k] ??= {}
    cur[keys[keys.length - 1]!] = v
    return c
}

/** eski (native RHF) va yangi (zod) natija: xato matnlari va yuboriladigan payload teng */
async function compare(rules: Rules, good: FieldValues, run: (v: FieldValues) => ReturnType<typeof runZod>) {
    const names = Object.keys(rules)
    const cases: FieldValues[] = [good, { ...good, extra_id: 7 }]
    for (const n of names) for (const v of VALUES) cases.push(setPath(good, n, v))
    for (const c of cases) {
        const a = await runNative(rules, c)
        const b = await run(c)
        expect(b.errors).toEqual(a.errors)
        expect(b.data).toEqual(a.data)
    }
}
const zodRun = (schema: z.ZodTypeAny, names: string[]) => (v: FieldValues) => runZod(schema, v, names)

const num = (label?: string): RegisterOptions<FieldValues> => ({ required: reqMsg.number(t, label) })
const sel = (label?: string): RegisterOptions<FieldValues> => ({ required: reqMsg.select(t, label) })
const date: RegisterOptions<FieldValues> = { required: t("ui.common.select_date") }
const gt0 = (v: unknown) => Number(v) > 0 || t("investors.errors.gt_zero")

describe("kontragent tx (limit bilan)", () => {
    for (const limit of [undefined, 1000]) {
        it(`limit=${limit}`, async () => {
            const validate = (v: unknown) =>
                Number(v) <= 0 ? t("investors.errors.gt_zero")
                : limit !== undefined && Number(v) > limit ? `loan_left: ${limit}`
                : true
            const rules: Rules = { date, amount: { ...num("A"), validate } }
            const schema = formSchema({ date: requiredValue(reqMsg.date(t)), amount: requiredValue(reqMsg.number(t, "A"), validate) })
            await compare(rules, { date: "2026-01-01", amount: 5, comment: "c" }, zodRun(schema, ["date", "amount"]))
        })
    }
})

describe("kontragent cash / entry / supplier pay / debts / add-payments", () => {
    it("date + amount(gt0)", async () => {
        const rules: Rules = { date, amount: { ...num("A"), validate: gt0 } }
        const schema = formSchema({ date: requiredValue(reqMsg.date(t)), amount: requiredValue(reqMsg.number(t, "A"), gt0) })
        await compare(rules, { date: "2026-01-01", amount: 5, id: 3 }, zodRun(schema, ["date", "amount"]))
    })
    it("entry: kind faqat is_manual bo'lsa", async () => {
        for (const manual of [true, false]) {
            const rules: Rules = { date, ...(manual ? { kind: sel("K") } : {}), amount: { ...num("A"), validate: gt0 } }
            const schema = formSchema({
                date: requiredValue(reqMsg.date(t)),
                ...(manual ? { kind: requiredValue(reqMsg.select(t, "K")) } : {}),
                amount: requiredValue(reqMsg.number(t, "A"), gt0),
            })
            await compare(rules, { date: "d", kind: "goods", amount: 5 }, zodRun(schema, Object.keys(rules)))
        }
    })
    it("debts: amount + date (parser yo'q)", async () => {
        const rules: Rules = { amount: num("A"), date }
        const schema = formSchema({ amount: requiredValue(reqMsg.number(t, "A")), date: requiredValue(reqMsg.date(t)) })
        await compare(rules, { amount: "5", date: "d", comment: "" }, zodRun(schema, ["amount", "date"]))
    })
    it("add-payments / expense-edit / vehicle expense", async () => {
        const rules: Rules = { amount: num("A"), payment_type: sel("P"), vehicle: sel("V"), date }
        const schema = formSchema({
            amount: requiredValue(reqMsg.number(t, "A")),
            payment_type: requiredValue(reqMsg.select(t, "P")),
            vehicle: requiredValue(reqMsg.select(t, "V")),
            date: requiredValue(reqMsg.date(t)),
        })
        await compare(rules, { amount: 5, payment_type: 1, vehicle: 2, date: "d" }, zodRun(schema, Object.keys(rules)))
    })
    it("add-cashflow (FormInput comment)", async () => {
        const rules: Rules = { action: sel("a"), comment: { required: reqMsg.input(t, "C") } }
        const schema = formSchema({ action: requiredValue(reqMsg.select(t, "a")), comment: requiredValue(reqMsg.input(t, "C")) })
        await compare(rules, { action: 1, comment: "x" }, zodRun(schema, Object.keys(rules)))
    })
})

describe("investors (shartli maydonlar)", () => {
    for (const kind of ["cash", "vehicle"]) {
        it(`kind=${kind}`, async () => {
            const rules: Rules = {
                date,
                kind: sel("K"),
                ...(kind === "vehicle" ? { vehicle: sel("V") } : {}),
                amount_usd: { ...num("U"), validate: gt0 },
                ...(kind === "cash" ? { rate: { ...num("R"), validate: gt0 } } : {}),
            }
            const resolver = dynamicResolver((values) =>
                formSchema({
                    date: requiredValue(reqMsg.date(t)),
                    kind: requiredValue(reqMsg.select(t, "K")),
                    ...(values.kind === "vehicle" ? { vehicle: requiredValue(reqMsg.select(t, "V")) } : {}),
                    amount_usd: requiredValue(reqMsg.number(t, "U"), gt0),
                    ...(values.kind === "cash" ? { rate: requiredValue(reqMsg.number(t, "R"), gt0) } : {}),
                }),
            )
            const good = { date: "d", kind, vehicle: 1, amount_usd: 5, rate: 2, comment: "" }
            await compare(rules, good, (v) => runZodResolver(resolver, v, Object.keys(rules)))
        })
    }
})

describe("avans / add-finance (pul limiti parseri)", () => {
    it("avans: kassa va kontragent manbasi", async () => {
        const validate = (v: unknown) =>
            Number(String(v ?? "").replace(/\s/g, "")) > 0 ? isWithinMoneyLimit(v) || t("validation.max_amount") : t("kassa.amount_gt_zero")
        for (const kontragent of [false, true]) {
            const rules: Rules = {
                source: sel("S"),
                amount: { ...num("A"), validate },
                ...(!kontragent ? { payment_type: sel("P") } : {}),
                date,
            }
            const schema = formSchema({
                source: requiredValue(reqMsg.select(t, "S")),
                amount: requiredValue(reqMsg.number(t, "A"), validate),
                ...(!kontragent ? { payment_type: requiredValue(reqMsg.select(t, "P")) } : {}),
                date: requiredValue(reqMsg.date(t)),
            })
            await compare(rules, { source: "kassa", amount: "1 000", payment_type: 1, date: "d" }, zodRun(schema, Object.keys(rules)))
        }
    })
    it("add-finance: fuel / order shartlari", async () => {
        const validate = (v: unknown) => isWithinMoneyLimit(v) || t("validation.max_amount")
        for (const isFuel of [false, true])
            for (const orderRequired of [false, true]) {
                const rules: Rules = {
                    ...(isFuel ? { quantity: num("Q") } : {}),
                    amount: { ...num("A"), validate },
                    ...(orderRequired ? { order: sel("O") } : {}),
                    comment: { required: reqMsg.textarea(t, "C") },
                }
                const schema = formSchema({
                    ...(isFuel ? { quantity: requiredValue(reqMsg.number(t, "Q")) } : {}),
                    amount: requiredValue(reqMsg.number(t, "A"), validate),
                    ...(orderRequired ? { order: requiredValue(reqMsg.select(t, "O")) } : {}),
                    comment: requiredValue(reqMsg.textarea(t, "C")),
                })
                await compare(rules, { quantity: 1, amount: 5, order: 3, comment: "c", receipt: null }, zodRun(schema, Object.keys(rules)))
            }
    })
})

describe("sale / receipt (qatorlar massivi)", () => {
    it("receipt: lines.N.product/quantity/unit_price", async () => {
        const rules: Rules = {
            date,
            "lines.0.product": sel(),
            "lines.0.quantity": num(),
            "lines.0.unit_price": num(),
            "lines.1.product": sel(),
            "lines.1.quantity": num(),
            "lines.1.unit_price": num(),
        }
        const schema = formSchema({
            date: requiredValue(reqMsg.date(t)),
            lines: z.array(
                formSchema({
                    product: requiredValue(reqMsg.select(t)),
                    quantity: requiredValue(reqMsg.number(t)),
                    unit_price: requiredValue(reqMsg.number(t)),
                }),
            ),
        })
        const line = { product: 1, quantity: 2, unit_price: 3 }
        await compare(rules, { date: "d", lines: [line, { ...line, lot: 9 }] }, zodRun(schema, Object.keys(rules)))
    })
    it("sale: contragent + date", async () => {
        const rules: Rules = { contragent: sel("C"), date }
        const schema = formSchema({ contragent: requiredValue(reqMsg.select(t, "C")), date: requiredValue(reqMsg.date(t)) })
        await compare(rules, { contragent: 1, date: "d", lines: [{ product: "" }] }, zodRun(schema, Object.keys(rules)))
    })
})
