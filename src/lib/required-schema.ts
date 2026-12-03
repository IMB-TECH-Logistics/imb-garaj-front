import { zodResolver } from "@hookform/resolvers/zod"
import type { TFunction } from "i18next"
import { z } from "zod"

/**
 * FormInput(required) bilan bir xil xato matni: validation.required_field.
 * passthrough — sxemada yo'q maydonlar (id va h.k.) payloaddan tushib qolmasin.
 */
export function requiredText(t: TFunction, label: string) {
    const message = t("validation.required_field", { field: label })
    return z.string({ required_error: message }).min(1, message)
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
export function requiredValue(message: string, validate?: (v: any) => true | string | boolean) {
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
export function optionalValidated(validate: (v: any) => true | string | boolean) {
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
    validate?: (v: any) => true | string | boolean,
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
export function dynamicResolver(build: (values: any) => z.ZodTypeAny): any {
    return (values: any, ctx: any, options: any) =>
        (zodResolver(build(values)) as any)(values, ctx, options)
}
