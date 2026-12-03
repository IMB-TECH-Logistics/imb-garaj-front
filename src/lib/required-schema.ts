import type { TFunction } from "i18next"
import { z } from "zod"

/**
 * FormInput(required) bilan bir xil xato matni: validation.required_field.
 * passthrough — sxemada yo'q maydonlar (id va h.k.) payloaddan tushib qolmasin.
 */
export function requiredText(t: TFunction, label: string) {
    const message = t("validation.required_field", { field: label })
    return z.string({ required_error: message, invalid_type_error: message }).min(1, message)
}

export function nameSchema(t: TFunction, label: string) {
    return z.object({ name: requiredText(t, label) }).passthrough()
}

/** FormCombobox(required) bilan bir xil: ui.common.select_item. "" / null / undefined = xato. */
export function requiredSelect(t: TFunction, label: string) {
    const message = t("ui.common.select_item", { label })
    return z.any().refine((v) => v !== "" && v !== null && v !== undefined, message)
}

/** FormTextarea(required) + trim tekshiruvi (resolve-alert kabi): bo'sh joyli matn ham xato. */
export function requiredTrimmedText(t: TFunction, label: string) {
    const message = t("validation.required_field", { field: label })
    return z
        .string({ required_error: message, invalid_type_error: message })
        .min(1, message)
        .refine((v) => !!v.trim(), message)
}

/**
 * RHF built-in qoidasining aynan nusxasi: avval `required` (""/null/undefined = xato),
 * keyin `validate` (true/undefined = o'tdi, string = xato matni, false = bo'sh matnli xato).
 * Summa parserlari (Number(v) ...) validate ichida eskicha qoladi.
 */
export type FieldValidate = (v: unknown) => string | boolean | undefined
export function rhfField(required: string | false, validate?: FieldValidate) {
    return z.any().superRefine((v, ctx) => {
        if (required && (v === "" || v === null || v === undefined)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: required })
            return
        }
        const r = validate?.(v)
        if (r === undefined || r === true) return
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: r === false ? "" : r })
    })
}

/** Majburiylik matnlari: komponentlardagi bilan bir xil. */
export const reqMsg = {
    input: (t: TFunction, label?: string, placeholder?: string) =>
        t("validation.required_field", { field: label || placeholder || t("validation.required") }),
    number: (t: TFunction, label?: string) =>
        label ? t("validation.required_field", { field: label }) : t("validation.required"),
    select: (t: TFunction, label?: string) =>
        label ? t("ui.common.select_item", { label }) : t("ui.common.select_value"),
    date: (t: TFunction) => t("ui.common.select_date"),
    textarea: (t: TFunction, label?: string) =>
        label ? t("validation.required_field", { field: label }) : t("validation.required"),
}

export const rhfObject = <T extends z.ZodRawShape>(shape: T) => z.object(shape).passthrough()
