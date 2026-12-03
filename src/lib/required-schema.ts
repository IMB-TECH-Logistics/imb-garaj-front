import { zodResolver } from "@hookform/resolvers/zod"
import type { FieldValues, Resolver } from "react-hook-form"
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

/**
 * RHF `required` semantikasi: undefined, null, "" va bo'sh massiv — bo'sh;
 * bo'sh joy, 0 va false — to'ldirilgan hisoblanadi.
 */
/**
 * `validate` — RHF `registerOptions.validate` kabi: required o'tgandan keyingina
 * ishlaydi; true o'tadi, string xato matni, false (matnsiz) xato.
 */
export function requiredValue(message: string, validate?: (v: unknown) => true | string | boolean) {
    return z.any().superRefine((v, ctx) => {
        const empty =
            v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0)
        if (empty) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message })
            return
        }
        if (validate) {
            const r = validate(v)
            if (r !== true) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, message: typeof r === "string" ? r : "" })
            }
        }
    })
}

/** required bo'lmagan maydon uchun validate (bo'sh qiymatda ham RHF validate ishlaydi). */
export function optionalValidated(validate: (v: unknown) => true | string | boolean) {
    return z.any().superRefine((v, ctx) => {
        const r = validate(v)
        if (r !== true) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: typeof r === "string" ? r : "" })
        }
    })
}

/** FormInput / FormNumberInput required matni. */
export function requiredField(
    t: TFunction,
    label: string,
    validate?: (v: unknown) => true | string | boolean,
) {
    return requiredValue(t("validation.required_field", { field: label }), validate)
}

/** FormCombobox required matni. */
export function requiredSelect(t: TFunction, label?: string) {
    return requiredValue(
        label ? t("ui.common.select_item", { label }) : t("ui.common.select_value"),
    )
}

/** FormDatePicker required matni. */
export function requiredDate(t: TFunction) {
    return requiredValue(t("ui.common.select_date"))
}

/** Sxemada yo'q maydonlar (id va h.k.) payloadda saqlanadi. */
export function formSchema<S extends z.ZodRawShape>(shape: S) {
    return z.object(shape).passthrough()
}

/** Sxema qiymatlarga bog'liq bo'lsa (shartli maydonlar): har yuborishda qayta quriladi. */
export type FormResolver = <V extends FieldValues>(
    ...args: Parameters<Resolver<V>>
) => ReturnType<Resolver<V>>

export function dynamicResolver(build: (values: FieldValues) => z.ZodTypeAny): FormResolver {
    return (values, ctx, options) =>
        (zodResolver(build(values)) as unknown as Resolver<typeof values>)(values, ctx, options)
}

/** FormTextarea(required) + trim tekshiruvi (resolve-alert kabi): bo'sh joyli matn ham xato. */
export function requiredTrimmedText(t: TFunction, label: string) {
    const message = t("validation.required_field", { field: label })
    return z
        .string({ required_error: message, invalid_type_error: message })
        .min(1, message)
        .refine((v) => !!v.trim(), message)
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
    datetime: (t: TFunction, label?: string) =>
        label ? t("ui.common.select_item", { label }) : t("ui.common.select_datetime"),
    textarea: (t: TFunction, label?: string) =>
        label ? t("validation.required_field", { field: label }) : t("validation.required"),
}
