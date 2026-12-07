import { toTashkentInput } from "@/lib/today-iso"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { errorText } from "./api"

export const useAmountRules = () => {
    const { t } = useTranslation()
    return { validate: (v: unknown) => Number(v) > 0 || t("kassa.amount_gt_zero") }
}

export const toLocalInput = (iso: string) => {
    return toTashkentInput(iso)
}

export const onErr = (e: unknown) => toast.error(errorText(e))

// G-32: kassir ekranda ko'rgan summa to'lash so'roviga qo'shiladi — bazadagidan farq qilsa server 400 "Summa o'zgargan, yangilang" qaytaradi
export const payBody = (request: { amount: string | null }, payDate?: string | null) => ({ ...(request.amount !== null ? { amount: request.amount } : {}), ...(payDate ? { date: payDate } : {}) })

export const isAmountChanged = (e: unknown) => {
    const data = (e as { response?: { data?: { amount?: unknown } } } | undefined)?.response?.data
    return typeof data?.amount === "string" || (Array.isArray(data?.amount) && data.amount.length > 0)
}
