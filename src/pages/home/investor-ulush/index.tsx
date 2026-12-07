import { buttonVariants } from "@/components/ui/button"
import { useGet } from "@/hooks/useGet"
import { Link, useNavigate } from "@tanstack/react-router"
import { Settings } from "lucide-react"
import { useTranslation } from "react-i18next"
import { INVESTOR_SHARES, Shares } from "./api"
import { monthPath, SETTINGS_PATH } from "./paths"
import { SharesTable } from "./shares"

const InvestorSharesPage = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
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
            <SharesTable
                owners={data.owners}
                months={data.months}
                onMonth={(month) => navigate({ to: monthPath(month) as never })}
            />
        </div>
    )
}

export default InvestorSharesPage
