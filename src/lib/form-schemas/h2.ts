import type { TFunction } from "i18next"
import { isWithinMoneyLimit } from "../money-limit"
import { dynamicResolver, formSchema, reqMsg, requiredValue } from "../required-schema"

/**
 * H2 (CLEAN-43): zodResolver siz qolgan, RHF qoidasi BOR formalar. Har sxema eski
 * RHF qoidalari (FormInput/FormNumberInput/FormCombobox/FormDatePicker/FormTextarea
 * `required` + registerOptions.validate) bilan bir xil xato matni va payload beradi —
 * isboti __tests__/h2-forms.test.ts (rhf-oracle).
 * Shartli maydonlar (faqat `vst` da ko'rinadigan "source") — shart bo'yicha sxemaga qo'shiladi:
 * ko'rinmagan (mount bo'lmagan) maydon RHF da ham tekshirilmaydi.
 */

type V = (v: unknown) => true | string | boolean
const gt0 = (t: TFunction): V => (v) => Number(v) > 0 || t("kassa.amount_gt_zero")

/** monitoring/add-device-form.tsx */
export const addDeviceResolver = (t: TFunction) =>
    dynamicResolver(() => formSchema({ imei: requiredValue(reqMsg.input(t, "IMEI")) }))

/** monitoring/link-device-modal.tsx */
export const linkDeviceResolver = (t: TFunction) =>
    dynamicResolver(() =>
        formSchema({
            vehicle: requiredValue(reqMsg.select(t, t("form.truck"))),
            imei: requiredValue(reqMsg.select(t, t("form.device"))),
        }),
    )

/** Summa (required + > 0): row-extras Salary/AdvanceReturn, pending-advances, advance-change */
export const amountGt0 = (t: TFunction, label: string) => requiredValue(reqMsg.number(t, label), gt0(t))

/** row-extras.tsx SalaryRequestModal */
export const salaryRequestResolver = (t: TFunction) =>
    dynamicResolver(() => formSchema({ amount: amountGt0(t, t("form.amount")) }))

/** row-extras.tsx AdvanceReturnModal */
export const advanceReturnResolver = (t: TFunction) =>
    dynamicResolver(() => formSchema({ amount: amountGt0(t, t("trips.row.return_amount")) }))

/** Majburiy izoh (FormTextarea required): logistics-advance-row (rad), advance-change (o'chirish) */
export const reasonResolver = (t: TFunction, field: string, label: string) =>
    dynamicResolver(() => formSchema({ [field]: requiredValue(reqMsg.textarea(t, label)) }))

/** advance-change-modals.tsx tahrir formasi; source faqat vst da ko'rinadi */
export const advanceEditResolver = (t: TFunction, vst: boolean) =>
    dynamicResolver(() =>
        formSchema({
            ...(vst ? { source: requiredValue(reqMsg.select(t, t("trips.kirim.from_label"))) } : {}),
            amount: amountGt0(t, t("trips.row.new_amount")),
            date: requiredValue(reqMsg.date(t)),
            comment: requiredValue(reqMsg.textarea(t, t("trips.row.reason"))),
        }),
    )

/** pending-advances.tsx tahrir formasi */
export const pendingEditResolver = (t: TFunction, vst: boolean) =>
    dynamicResolver(() =>
        formSchema({
            ...(vst ? { source: requiredValue(reqMsg.select(t, t("trips.kirim.from_label"))) } : {}),
            amount: amountGt0(t, t("form.amount")),
        }),
    )

/** ombor/items/action-dialog.tsx */
export const itemActionResolver = (t: TFunction) =>
    dynamicResolver(() => formSchema({ date: requiredValue(reqMsg.date(t)) }))

/** buxgalteriya/tushum-row.tsx (izoh: FormInput required, label yo'q, placeholder bor) */
export const tushumRowResolver = (t: TFunction) =>
    dynamicResolver(() =>
        formSchema({ comment: requiredValue(reqMsg.input(t, undefined, t("form.comment"))) }),
    )

/** Kassa summasi (required + > 0 + limit): kassa/transfer, request, adjust, vst/garage */
export const kassaAmount = (t: TFunction, label: string) =>
    requiredValue(reqMsg.number(t, label), (v) =>
        Number(v) > 0 ? isWithinMoneyLimit(v) || t("validation.max_amount") : t("kassa.amount_gt_zero"),
    )

/** kassa/transfer-modal.tsx */
export const kassaTransferResolver = (t: TFunction) =>
    dynamicResolver(() =>
        formSchema({
            direction: requiredValue(reqMsg.select(t, t("kassa.direction"))),
            amount: kassaAmount(t, t("form.amount")),
        }),
    )

/** kassa/request-modal.tsx */
export const kassaRequestResolver = (t: TFunction) =>
    dynamicResolver(() =>
        formSchema({
            type: requiredValue(reqMsg.select(t, t("kassa.request"))),
            checkout_kind: requiredValue(reqMsg.select(t, t("kassa.checkout_kind"))),
            amount: kassaAmount(t, t("form.amount")),
        }),
    )

/** kassa/adjust-modal.tsx */
export const kassaAdjustResolver = (t: TFunction) =>
    dynamicResolver(() =>
        formSchema({
            checkout_kind: requiredValue(reqMsg.select(t, t("kassa.checkout_kind"))),
            amount: kassaAmount(t, t("form.amount")),
        }),
    )

/** kassa/vst/garage-modal.tsx */
export const kassaAmountOnlyResolver = (t: TFunction) =>
    dynamicResolver(() => formSchema({ amount: kassaAmount(t, t("form.amount")) }))

/** kassa/decision-reject-modal.tsx (registerOptions.required matni label o'rniga) */
export const kassaRejectResolver = (t: TFunction) =>
    dynamicResolver(() =>
        formSchema({ rejected_comment: requiredValue(t("kassa.reject_comment_required")) }),
    )

/** routes/_auth/auth.lazy.tsx */
export const authResolver = (t: TFunction) =>
    dynamicResolver(() =>
        formSchema({
            username: requiredValue(reqMsg.input(t, t("auth.username"))),
            password: requiredValue(reqMsg.input(t, t("auth.password"))),
        }),
    )
