import { TrendingDown } from "lucide-react"
import { useTranslation } from "react-i18next"

// Investor ko'rsatkichlari uchun haqiqiy hisobot so'rovi hali yo'q (GARAJ-03-BIZ-81).
// Soxta (namuna) raqam ko'rsatilmaydi — aniq «ma'lumot yo'q» holati.
export default function InvestorDashboard() {
    const { t } = useTranslation()
    return (
        <div className="flex h-full min-h-[40vh] flex-col items-center justify-center gap-2 p-6 text-center">
            <TrendingDown className="size-8 text-muted-foreground" />
            <div className="text-sm font-semibold">{t("fin.investor.empty_title")}</div>
            <p className="max-w-md text-xs text-muted-foreground">{t("fin.investor.empty_text")}</p>
        </div>
    )
}
