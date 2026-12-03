import type { TFunction } from "i18next"
import type { FieldValues } from "react-hook-form"
import { dynamicResolver, formSchema, reqMsg, requiredValue } from "../required-schema"
import { kassaAmount } from "./h2"

/**
 * H3 (CLEAN-43 qoldiqi): shartli/ichma-ich maydonli formalar. Har sxema eski RHF qoidalari
 * (FormCombobox/FormSelect/FormMultiCombobox/FormDateTimePicker/FormNumberInput/FormTextarea
 * `required` + registerOptions.validate) bilan bir xil xato matni va payload beradi —
 * isboti __tests__/h3-forms.test.ts (rhf-oracle, har shart kombinatsiyasi).
 * Shartli maydon faqat ko'rinadigan (mount bo'lgan) holatda tekshiriladi: RHF ham mount bo'lmagan
 * maydonni tekshirmaydi. Shart qiymatlardan (yuborish paytida) yoki prop'dan olinadi.
 * setError (cross-field, trim) tekshiruvlari komponentda joyida qoladi — ular resolver'dan keyin ishlaydi.
 */

const gt0 = (t: TFunction) => (v: unknown) => Number(v) > 0 || t("kassa.amount_gt_zero")
const amountGt0 = (t: TFunction, label: string) => requiredValue(reqMsg.number(t, label), gt0(t))
const sel = (t: TFunction, label?: string) => requiredValue(reqMsg.select(t, label))

type Shape = Record<string, ReturnType<typeof requiredValue>>
const when = (cond: unknown, shape: Shape): Shape => (cond ? shape : {})
const build = (...parts: Shape[]) => formSchema(Object.assign({}, ...parts))

/** kassa/v2/request-modal.tsx — editing: prop'dan, kind/expense_type: qiymatdan */
export const kassaV2RequestResolver = (
    t: TFunction,
    o: { lockedKind: boolean; legacyGarage: boolean },
) =>
    dynamicResolver((v: FieldValues) => {
        const garage = v.kind === "garaj_xarajat"
        const expenseType = v.expense_type
        return build(
            when(!o.lockedKind, { kind: sel(t, t("fin.kv2.request_type")) }),
            when(!garage && !o.lockedKind, { trip: sel(t, t("fin.kv2.driver_open_turnover")) }),
            when(garage && o.legacyGarage, { expense_type: sel(t, t("form.expense_type")) }),
            when(garage && (!o.legacyGarage || (expenseType && expenseType !== "ombor")), {
                vehicle: sel(t, t("vst.vehicle_short")),
            }),
            when(garage && expenseType === "ombor", { warehouse: sel(t, t("fin.kv2.warehouse")) }),
            { amount: amountGt0(t, t("form.amount")) },
        )
    })

/** kassa/v2/income-modals.tsx LegacyIncomeModal */
export const kassaV2LegacyIncomeResolver = (t: TFunction, o: { out: boolean; editing: boolean }) =>
    dynamicResolver((v: FieldValues) =>
        build(
            when(o.out && !o.editing, { kind: sel(t, t("fin.kv2.expense_kind")) }),
            when(o.out && v.kind === "office", { category: sel(t, t("fin.kv2.office_category")) }),
            when(o.out && v.kind === "vehicle", { vehicles: sel(t, t("fin.kv2.expense_vehicles")) }),
            {
                amount: amountGt0(t, t("form.amount")),
                date: requiredValue(reqMsg.datetime(t, t("form.date"))),
            },
        ),
    )

/** kassa/v2/income-modals.tsx VstIncomeModal; other — "boshqa manba" belgisi (OTHER) */
export const kassaV2VstIncomeResolver = (t: TFunction, other: string) =>
    dynamicResolver((v: FieldValues) => {
        const needComment = v.income_type === "other" || (v.income_type === "investor" && v.source === other)
        return build(
            { income_type: sel(t, t("fin.kv2.income_type")) },
            when(v.income_type === "investor", { source: sel(t, t("fin.kv2.received_from")) }),
            {
                amount: amountGt0(t, t("form.amount")),
                date: requiredValue(reqMsg.datetime(t, t("form.date"))),
            },
            when(needComment, { comment: requiredValue(reqMsg.textarea(t, t("form.comment"))) }),
        )
    })

/** kassa/vst/request-modal.tsx */
export const vstRequestResolver = (t: TFunction) =>
    dynamicResolver((v: FieldValues) =>
        build(
            { recipient_type: sel(t, t("vst.recipient")) },
            v.recipient_type === "1"
                ? { driver: sel(t, t("vst.driver")) }
                : { category: sel(t, t("vst.category")) },
            { amount: kassaAmount(t, t("form.amount")), payer_type: sel(t, t("vst.who_pays")) },
            when(v.payer_type === "2", { payer: sel(t, t("vst.payer")) }),
        ),
    )

/** bank/expense-modal.tsx */
export const bankExpenseResolver = (t: TFunction) =>
    dynamicResolver((v: FieldValues) =>
        build(
            { expense_type: sel(t, t("bank_page.expense_type")) },
            when(v.expense_type === "bank_zapravka", { petrol_station: sel(t, t("bank_page.station")) }),
            when(v.expense_type === "bank_kontr_out", {
                kontragent: sel(t, t("bank_page.income_type_kontragent")),
            }),
            { amount: kassaAmount(t, t("form.amount")) },
        ),
    )

/** bank/income-modal.tsx */
export const bankIncomeResolver = (t: TFunction) =>
    dynamicResolver((v: FieldValues) =>
        build(
            { income_type: sel(t, t("bank_page.income_type")) },
            when(v.income_type === "bank_kontragent", {
                kontragent: sel(t, t("bank_page.income_type_kontragent")),
            }),
            { amount: kassaAmount(t, t("form.amount")) },
        ),
    )

/** bank/requests-tab.tsx ApproveForm: summa faqat amount_editable bo'lganda ko'rinadi (limitsiz, faqat > 0) */
export const bankApproveResolver = (t: TFunction, amountEditable: boolean) =>
    dynamicResolver(() =>
        build(when(amountEditable, { amount: amountGt0(t, t("bank_page.req.amount_paid")) })),
    )
