import type { TFunction } from "i18next"
import type { FieldValues, RegisterOptions } from "react-hook-form"
import { describe, expect, it } from "vitest"
import { isWithinMoneyLimit } from "../../money-limit"
import { reqMsg } from "../../required-schema"
import {
    bankApproveResolver,
    bankExpenseResolver,
    bankIncomeResolver,
    kassaV2LegacyIncomeResolver,
    kassaV2RequestResolver,
    kassaV2VstIncomeResolver,
    vstRequestResolver,
} from "../h3"
import { runNative, runZodResolver } from "./rhf-oracle"

const t = ((k: string, o?: Record<string, unknown>) =>
    o ? `${k}|${JSON.stringify(o)}` : k) as unknown as TFunction

type Rules = Record<string, RegisterOptions<FieldValues>>
const VALUES = ["", undefined, null, " ", "x", 0, "0", -1, 5, "5", 999999999999999, [], [1], "investor", "other", "__other__"]

/**
 * Eski xulq (komponent JSX dagi `required`/registerOptions) har holat uchun `rulesFor(values)` da
 * qayta yozilgan: ko'rinadigan (mount bo'lgan) maydonlar qoidasi. Har holatda har maydon VALUES
 * bo'yicha o'zgartiriladi (shart maydonlari ham — mount to'plami qiymatga qarab o'zgaradi).
 */
async function compare(
    rulesFor: (v: FieldValues) => Rules,
    goods: FieldValues[],
    fields: string[],
    resolver: unknown,
    expectErrors = true,
) {
    const cases: FieldValues[] = []
    for (const g of goods) {
        cases.push(g, { ...g, extra_id: 7 })
        for (const f of fields) for (const v of VALUES) cases.push({ ...g, [f]: v })
    }
    let withErrors = 0
    for (const c of cases) {
        const rules = rulesFor(c)
        const names = Object.keys(rules)
        const a = await runNative(rules, c)
        const b = await runZodResolver(resolver, c, names)
        expect(b.errors, JSON.stringify(c)).toEqual(a.errors)
        expect(b.data, JSON.stringify(c)).toEqual(a.data)
        if (Object.keys(a.errors).length) withErrors++
    }
    if (expectErrors) expect(withErrors).toBeGreaterThan(0)
}

const gt0 = (v: unknown) => Number(v) > 0 || t("kassa.amount_gt_zero")
const num = (label: string): RegisterOptions<FieldValues> => ({ required: reqMsg.number(t, label) })
const amt = (label: string): RegisterOptions<FieldValues> => ({ ...num(label), validate: gt0 })
const kAmt = (v: unknown) => (Number(v) > 0 ? isWithinMoneyLimit(v) || t("validation.max_amount") : t("kassa.amount_gt_zero"))
const kassaAmt: RegisterOptions<FieldValues> = { ...num(t("form.amount")), validate: kAmt }
const sel = (label?: string): RegisterOptions<FieldValues> => ({ required: reqMsg.select(t, label) })
const dt = (label: string): RegisterOptions<FieldValues> => ({ required: reqMsg.datetime(t, label) })
const area = (label: string): RegisterOptions<FieldValues> => ({ required: reqMsg.textarea(t, label) })

describe("H3 formalar: RHF qoidasi == zodResolver (shartli maydonlar)", () => {
    // kassa/v2/request-modal: garage/legacyGarage/lockedKind
    for (const lockedKind of [false, true])
        for (const legacyGarage of [false, true]) {
            it(`kassa v2 request locked=${lockedKind} legacy=${legacyGarage}`, () => {
                const rulesFor = (v: FieldValues): Rules => {
                    const garage = v.kind === "garaj_xarajat"
                    const et = v.expense_type
                    return {
                        ...(!lockedKind ? { kind: sel(t("fin.kv2.request_type")) } : {}),
                        ...(!garage && !lockedKind ? { trip: sel(t("fin.kv2.driver_open_turnover")) } : {}),
                        ...(garage && legacyGarage ? { expense_type: sel(t("form.expense_type")) } : {}),
                        ...(garage && (!legacyGarage || (et && et !== "ombor")) ? { vehicle: sel(t("vst.vehicle_short")) } : {}),
                        ...(garage && et === "ombor" ? { warehouse: sel(t("fin.kv2.warehouse")) } : {}),
                        amount: amt(t("form.amount")),
                        comment: {},
                    }
                }
                const base = { amount: 5, comment: "", product: "", trip: 1, vehicle: 2, warehouse: "w", expense_type: null }
                const goods = [
                    { ...base, kind: "qoshimcha" },
                    { ...base, kind: "oylik" },
                    { ...base, kind: "garaj_xarajat", expense_type: "texnik_korik" },
                    { ...base, kind: "garaj_xarajat", expense_type: "ombor" },
                    { ...base, kind: "garaj_xarajat", expense_type: null },
                    { ...base, kind: "qaytarish" },
                ]
                return compare(rulesFor, goods, ["kind", "trip", "expense_type", "vehicle", "warehouse", "amount", "product"], kassaV2RequestResolver(t, { lockedKind, legacyGarage }))
            })
        }

    // kassa/v2/income-modals LegacyIncomeModal
    for (const out of [false, true])
        for (const editing of [false, true]) {
            it(`kassa v2 legacy income out=${out} editing=${editing}`, () => {
                const rulesFor = (v: FieldValues): Rules => ({
                    ...(out && !editing ? { kind: sel(t("fin.kv2.expense_kind")) } : {}),
                    ...(out && v.kind === "office" ? { category: sel(t("fin.kv2.office_category")) } : {}),
                    ...(out && v.kind === "vehicle" ? { vehicles: sel(t("fin.kv2.expense_vehicles")) } : {}),
                    amount: amt(t("form.amount")),
                    date: dt(t("form.date")),
                    comment: {},
                })
                const base = { amount: 5, source: "", comment: "", date: "2026-01-01T10:00", vehicles: [1], category: 3 }
                const goods = ["office", "vehicle", ""].map((kind) => ({ ...base, kind }))
                return compare(rulesFor, goods, ["kind", "category", "vehicles", "amount", "date", "comment"], kassaV2LegacyIncomeResolver(t, { out, editing }))
            })
        }

    // kassa/v2/income-modals VstIncomeModal
    it("kassa v2 vst income", () => {
        const OTHER = "__other__"
        const rulesFor = (v: FieldValues): Rules => ({
            income_type: sel(t("fin.kv2.income_type")),
            ...(v.income_type === "investor" ? { source: sel(t("fin.kv2.received_from")) } : {}),
            amount: amt(t("form.amount")),
            date: dt(t("form.date")),
            comment: v.income_type === "other" || (v.income_type === "investor" && v.source === OTHER) ? area(t("form.comment")) : {},
        })
        const base = { amount: 5, source: "", comment: "", date: "2026-01-01T10:00" }
        const goods = [
            { ...base, income_type: "vst" },
            { ...base, income_type: "investor", source: "3" },
            { ...base, income_type: "investor", source: OTHER },
            { ...base, income_type: "other" },
            { ...base, income_type: "" },
        ]
        return compare(rulesFor, goods, ["income_type", "source", "amount", "date", "comment"], kassaV2VstIncomeResolver(t, OTHER))
    })

    // kassa/vst/request-modal
    it("kassa vst request", () => {
        const rulesFor = (v: FieldValues): Rules => ({
            recipient_type: sel(t("vst.recipient")),
            ...(v.recipient_type === "1" ? { driver: sel(t("vst.driver")) } : { category: sel(t("vst.category")), vehicle: {} }),
            amount: kassaAmt,
            payer_type: sel(t("vst.who_pays")),
            ...(v.payer_type === "2" ? { payer: sel(t("vst.payer")) } : {}),
            comment: {},
        })
        const base = { driver: 1, category: 2, vehicle: "", amount: 5, payer: 3, comment: "" }
        const goods = [
            { ...base, recipient_type: "1", payer_type: "2" },
            { ...base, recipient_type: "2", payer_type: "1" },
            { ...base, recipient_type: "2", payer_type: "2" },
            { ...base, recipient_type: "1", payer_type: "1" },
        ]
        return compare(rulesFor, goods, ["recipient_type", "driver", "category", "vehicle", "amount", "payer_type", "payer"], vstRequestResolver(t))
    })

    // bank/expense-modal
    it("bank expense", () => {
        const rulesFor = (v: FieldValues): Rules => ({
            expense_type: sel(t("bank_page.expense_type")),
            ...(v.expense_type === "bank_zapravka" ? { petrol_station: sel(t("bank_page.station")) } : {}),
            ...(v.expense_type === "bank_kontr_out" ? { kontragent: sel(t("bank_page.income_type_kontragent")) } : {}),
            ...(v.expense_type === "bank_xarajat" ? { category: {}, source: {} } : {}),
            ...(v.expense_type === "bank_xizmat" ? { source: {} } : {}),
            amount: kassaAmt,
            date: {},
            comment: {},
        })
        const base = { petrol_station: 1, kontragent: 2, category: null, source: "", amount: 5, date: "2026-01-01", comment: "" }
        const goods = ["bank_zapravka", "bank_kontr_out", "bank_xizmat", "bank_kassaga", "bank_xarajat"].map((e) => ({ ...base, expense_type: e }))
        return compare(rulesFor, goods, ["expense_type", "petrol_station", "kontragent", "category", "amount"], bankExpenseResolver(t))
    })

    // bank/income-modal
    it("bank income", () => {
        const rulesFor = (v: FieldValues): Rules => ({
            income_type: sel(t("bank_page.income_type")),
            ...(v.income_type === "bank_kontragent" ? { kontragent: sel(t("bank_page.income_type_kontragent")) } : {}),
            ...(v.income_type === "bank_boshqa" ? { source: {} } : {}),
            amount: kassaAmt,
            date: {},
            comment: {},
        })
        const base = { kontragent: 2, source: "", amount: 5, date: "2026-01-01", comment: "" }
        const goods = ["bank_reys", "bank_kontragent", "bank_boshqa"].map((e) => ({ ...base, income_type: e }))
        return compare(rulesFor, goods, ["income_type", "kontragent", "amount"], bankIncomeResolver(t))
    })

    // bank/requests-tab ApproveForm
    for (const editable of [false, true])
        it(`bank approve amount_editable=${editable}`, () =>
            compare(
                (): Rules => (editable ? { amount: amt(t("bank_page.req.amount_paid")), date: {} } : {}),
                [{ amount: 5, date: "2026-01-01" }],
                ["amount", "date"],
                bankApproveResolver(t, editable),
                editable,
            ))
})
