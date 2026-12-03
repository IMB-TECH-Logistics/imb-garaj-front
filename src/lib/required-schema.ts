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
