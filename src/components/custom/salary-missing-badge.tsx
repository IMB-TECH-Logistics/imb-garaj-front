import { Badge } from "@/components/ui/badge"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

type Props = {
    /** Reys yuklash joyi — tarif sahifasi shu yo'nalish (viloyat) filtri bilan ochiladi. */
    fromPlace?: number | null | undefined
    /** Backenddan kelgan aniq sabab (masalan "Yo'nalish uchun tarif kiritilmagan"). */
    reason?: string | null | undefined
}

/** G-97/G-10: «oylik 0 — tarif kiritilmagan» belgisi; bosilsa tarif sahifasi narxsiz yo'nalishlar bilan ochiladi. */
export function SalaryMissingBadge({ fromPlace, reason }: Props) {
    const { t } = useTranslation()
    const hint = [reason, t("form.salary_missing_hint")].filter(Boolean).join(". ")
    return (
        <Link
            to="/driver-salaries"
            search={{
                sf_unpriced: "1",
                ...(fromPlace ? { sf_viloyat: String(fromPlace) } : {}),
            } as never}
            onClick={(e) => e.stopPropagation()}
            title={hint}
        >
            <Badge variant="destructive" className="w-fit whitespace-nowrap cursor-pointer">
                {t("form.salary_missing")}
            </Badge>
        </Link>
    )
}
