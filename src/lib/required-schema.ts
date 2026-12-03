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
