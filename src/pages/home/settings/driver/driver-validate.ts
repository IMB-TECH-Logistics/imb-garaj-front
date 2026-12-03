import { toast } from "sonner"
import type { TFunction } from "i18next"
import type { UseFormReturn } from "react-hook-form"
import type { DriverFormValues } from "./driver-form-parts"

// Yuborishdan oldingi qo'shimcha tekshiruvlar; false -> yuborilmaydi. values.driver ni (eski xulqdek) joyida tozalaydi.
export const validateDriverValues = (
    values: Omit<DriverFormValues, "photo_file">,
    form: UseFormReturn<DriverFormValues>,
    t: TFunction,
): boolean => {
    const d = values.driver
    if (d) {
        if (d.had_accident !== true) d.accident_note = ""
        if (d.health !== "satisfactory") d.health_note = ""
        if (d.convicted !== true) d.convicted_note = ""
        if (d.license_issued_date && d.driver_license_date && d.license_issued_date >= d.driver_license_date) {
            form.setError("driver.license_issued_date", {
                type: "manual",
                message: t("anketa.issued_after_expiry"),
            })
            toast.error(t("anketa.issued_after_expiry"))
            return false
        }
    }

    const phoneValue = values.driver.phone || ""
    const digitsOnly = phoneValue.replace(/\D/g, "")

    if (digitsOnly.length !== 9) {
        form.setError("driver.phone", {
            type: "manual",
            message: t("settings.driver.phone_12_digits"),
        })
        toast.error(t("toast.error_phone"))
        return false
    }

    for (const key of ["relative_phone_1", "relative_phone_2"] as const) {
        const digits = (values.driver?.[key] || "").replace(/\D/g, "")
        if (digits.length > 0 && digits.length !== 9) {
            form.setError(`driver.${key}`, {
                type: "manual",
                message: t("settings.driver.phone_12_digits"),
            })
            toast.error(t("toast.error_phone"))
            return false
        }
    }
    return true
}
