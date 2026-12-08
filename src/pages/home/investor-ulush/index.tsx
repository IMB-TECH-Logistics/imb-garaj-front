import { buttonVariants } from "@/components/ui/button"
import { useGet } from "@/hooks/useGet"
import { Link, useNavigate } from "@tanstack/react-router"
import { Settings } from "lucide-react"
import { useTranslation } from "react-i18next"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { INVESTOR_SHARES, Shares } from "./api"
import { monthPath, SETTINGS_PATH } from "./paths"
import { SharesTable } from "./shares"

const InvestorSharesPage = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const label = useMonthLabel()
    const { data } = useGet<Shares>(INVESTOR_SHARES)

    if (!data) return null
    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">{t("nav.investor_shares")}</h1>
                <Link to={SETTINGS_PATH as never} className={buttonVariants({ variant: "outline", size: "sm" })}>
                        <Settings className="mr-1 h-4 w-4" />
                        {t("nav.investor_share_settings", { defaultValue: "Ulush sozlamalari" })}
                    </Link>
            </div>
            {(data.late_warnings ?? []).map((w) => (
                <div
                    key={w.month}
                    className={
                        w.rate_missing
                            ? "rounded-md border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive"
                            : "rounded-md border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm text-amber-700"
                    }
                >
                    {w.rate_missing
                        ? t("investor_shares.late_rate_missing", {
                              defaultValue: "{{month}} oyiga logistikadan kech reys kelgan, lekin USD kursi olinmagan - farq yozilmadi. Qo'lda ko'rib chiqing.",
                              month: label(w.month),
                          })
                        : t("investor_shares.late_warning", {
                        defaultValue: "{{month}} oyi yopilgan, unga logistikadan kech reys kelgan ({{count}} marta). Yopilgan oy raqamlari o'zgarmadi; farq birinchi ochiq oy balansida \"Kech qo'shilgan\" qatori bo'lib turibdi.",
                        month: label(w.month),
                        count: w.count,
                    })}
                </div>
            ))}
            <SharesTable
                owners={data.owners}
                months={data.months}
                onMonth={(month) => navigate({ to: monthPath(month) as never })}
            />
        </div>
    )
}

export default InvestorSharesPage
