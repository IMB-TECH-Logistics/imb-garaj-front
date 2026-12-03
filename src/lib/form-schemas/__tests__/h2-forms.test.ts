import type { TFunction } from "i18next"
import type { FieldValues, RegisterOptions } from "react-hook-form"
import { describe, expect, it } from "vitest"
import { isWithinMoneyLimit } from "../../money-limit"
import { reqMsg } from "../../required-schema"
import {
    addDeviceResolver,
    authResolver,
    kassaAdjustResolver,
    kassaAmountOnlyResolver,
    kassaRejectResolver,
    kassaRequestResolver,
    kassaTransferResolver,
    advanceEditResolver,
    advanceReturnResolver,
    itemActionResolver,
    linkDeviceResolver,
    pendingEditResolver,
    reasonResolver,
    salaryRequestResolver,
    tushumRowResolver,
} from "../h2"
import { runNative, runZodResolver } from "./rhf-oracle"

const t = ((k: string, o?: Record<string, unknown>) =>
    o ? `${k}|${JSON.stringify(o)}` : k) as unknown as TFunction

type Rules = Record<string, RegisterOptions<FieldValues>>
const VALUES = ["", undefined, null, " ", "x", 0, "0", -1, 5, "5", 999999999999999]

const setPath = (o: FieldValues, k: string, v: unknown): FieldValues => ({ ...o, [k]: v })

/** Eski (komponentdagi RHF qoidalari) va yangi (resolver) natija teng: xato matni + payload. */
async function compare(rules: Rules, good: FieldValues, resolver: unknown) {
    const names = Object.keys(rules)
    const cases: FieldValues[] = [good, { ...good, extra_id: 7 }]
    for (const n of names) for (const v of VALUES) cases.push(setPath(good, n, v))
    for (const c of cases) {
        const a = await runNative(rules, c)
        const b = await runZodResolver(resolver, c, names)
        expect(b.errors).toEqual(a.errors)
        expect(b.data).toEqual(a.data)
    }
}

const gt0 = (v: unknown) => Number(v) > 0 || t("kassa.amount_gt_zero")
const num = (label?: string): RegisterOptions<FieldValues> => ({ required: reqMsg.number(t, label) })
const amt = (label: string): RegisterOptions<FieldValues> => ({ ...num(label), validate: gt0 })
const sel = (label?: string): RegisterOptions<FieldValues> => ({ required: reqMsg.select(t, label) })
const date: RegisterOptions<FieldValues> = { required: t("ui.common.select_date") }
const area = (label?: string): RegisterOptions<FieldValues> => ({ required: reqMsg.textarea(t, label) })

describe("H2 formalar: RHF qoidasi == zodResolver", () => {
    it("add-device-form", () =>
        compare({ imei: { required: reqMsg.input(t, "IMEI") }, name: {} }, { imei: "123", name: "n" }, addDeviceResolver(t)))
    it("link-device-modal", () =>
        compare({ vehicle: sel(t("form.truck")), imei: sel(t("form.device")) }, { vehicle: 1, imei: "1" }, linkDeviceResolver(t)))
    it("row-extras: salary", () =>
        compare({ amount: amt(t("form.amount")) }, { amount: 5, comment: "c", date: "" }, salaryRequestResolver(t)))
    it("row-extras: advance return", () =>
        compare({ amount: amt(t("trips.row.return_amount")) }, { amount: 5, comment: "" }, advanceReturnResolver(t)))
    it("logistics rad / avans o'chirish izohi", () =>
        compare({ rejected_comment: area(t("trips.pending.reject_reason")) }, { rejected_comment: "x" }, reasonResolver(t, "rejected_comment", t("trips.pending.reject_reason"))))
    for (const vst of [true, false]) {
        it(`advance-change tahrir vst=${vst}`, () => {
            const rules: Rules = {
                ...(vst ? { source: sel(t("trips.kirim.from_label")) } : {}),
                amount: amt(t("trips.row.new_amount")),
                date,
                comment: area(t("trips.row.reason")),
            }
            return compare(rules, { source: "kassa", amount: 5, date: "2026-01-01", payment_type: "", comment: "c" }, advanceEditResolver(t, vst))
        })
        it(`pending-advances tahrir vst=${vst}`, () => {
            const rules: Rules = { ...(vst ? { source: sel(t("trips.kirim.from_label")) } : {}), amount: amt(t("form.amount")) }
            return compare(rules, { source: "kassa", amount: 5, comment: "" }, pendingEditResolver(t, vst))
        })
    }
    it("ombor action-dialog", () =>
        compare({ date }, { date: "2026-01-01", km_driven: "", odometer: "", comment: "" }, itemActionResolver(t)))
    it("tushum-row", () =>
        compare({ comment: { required: reqMsg.input(t, undefined, t("form.comment")) } }, { amount: 5, payment_type: 1, comment: "c" }, tushumRowResolver(t)))

    // kassa: summa > 0 va limit
    const kAmt = (v: unknown) => (Number(v) > 0 ? isWithinMoneyLimit(v) || t("validation.max_amount") : t("kassa.amount_gt_zero"))
    const kassaAmt: RegisterOptions<FieldValues> = { ...num(t("form.amount")), validate: kAmt }
    it("kassa transfer", () =>
        compare({ direction: sel(t("kassa.direction")), amount: kassaAmt }, { direction: "cash_to_card", amount: 5, comment: "" }, kassaTransferResolver(t)))
    it("kassa request", () =>
        compare({ type: sel(t("kassa.request")), checkout_kind: sel(t("kassa.checkout_kind")), amount: kassaAmt }, { type: "1", checkout_kind: "cash", amount: 5, comment: "" }, kassaRequestResolver(t)))
    it("kassa adjust", () =>
        compare({ checkout_kind: sel(t("kassa.checkout_kind")), amount: kassaAmt }, { checkout_kind: "cash", amount: 5, comment: "" }, kassaAdjustResolver(t)))
    it("kassa vst garage", () => compare({ amount: kassaAmt }, { amount: 5, comment: "" }, kassaAmountOnlyResolver(t)))
    it("kassa decision-reject", () =>
        compare({ rejected_comment: { required: t("kassa.reject_comment_required") } }, { rejected_comment: "x" }, kassaRejectResolver(t)))
    it("kassa v2 reverse/reject izoh", () =>
        compare({ comment: area(t("fin.kv2.reason")) }, { comment: "x" }, reasonResolver(t, "comment", t("fin.kv2.reason"))))
    it("auth", () =>
        compare(
            { username: { required: reqMsg.input(t, t("auth.username")) }, password: { required: reqMsg.input(t, t("auth.password")) } },
            { username: "u", password: "p" },
            authResolver(t),
        ))
})
