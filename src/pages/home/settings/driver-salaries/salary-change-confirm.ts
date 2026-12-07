import { useConfirm } from "@/hooks/useConfirm"
import { formatMoney } from "@/lib/format-money"
import type { TFunction } from "i18next"
import { useTranslation } from "react-i18next"

/** G-27: backend tasdiq.py bayroqlari (tanada). */
export const PREVIEW_FIELD = "preview_salary_change"
export const CONFIRM_FIELD = "confirm_salary_change"

/** Oldindan ko'rish javobi: to'lanmagan oyliklarga ta'sir. */
export type SalaryImpact = {
    count: number
    old_total: number | string
    new_total: number | string
    zero_filled?: number | undefined
    message?: string | undefined
}

type Post = (url: string, payload: Record<string, unknown>) => Promise<unknown>

const isImpact = (v: unknown): v is SalaryImpact =>
    !!v && typeof v === "object" && typeof (v as SalaryImpact).count === "number"

/** Tasdiq matni: «N ta to'lanmagan oylik X dan Y ga o'zgaradi» (+ 0 dan to'ldiriladiganlar). */
export const impactDescription = (t: TFunction, impact: SalaryImpact) =>
    [
        t("page.vt_salary_change_desc", {
            count: impact.count,
            from: formatMoney(Number(impact.old_total) || 0),
            to: formatMoney(Number(impact.new_total) || 0),
        }),
        impact.zero_filled ? t("page.vt_salary_change_zero", { count: impact.zero_filled }) : "",
    ].filter(Boolean).join(" ")

/**
 * G-27: tarif saqlash — avval oldindan ko'rish (saqlanmaydi), to'lanmagan oyliklar o'zgarsa
 * «N ta oylik X dan Y ga o'zgaradi» tasdig'i, so'ng tasdiq bayrog'i bilan haqiqiy saqlash.
 * Bekor qilinsa `false` (hech narsa saqlanmaydi).
 */
export const useSalaryChangeSave = () => {
    const { t } = useTranslation()
    const confirm = useConfirm()
    return async (post: Post, url: string, payload: Record<string, unknown>): Promise<boolean> => {
        const preview = await post(url, { ...payload, [PREVIEW_FIELD]: true })
        if (isImpact(preview) && preview.count > 0) {
            const ok = await confirm({
                title: t("page.vt_salary_change_title"),
                description: impactDescription(t, preview),
            })
            if (!ok) return false
        }
        await post(url, { ...payload, [CONFIRM_FIELD]: true })
        return true
    }
}
