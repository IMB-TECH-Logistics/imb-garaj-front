import { buttonVariants } from "@/components/ui/button"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { usePost } from "@/hooks/usePost"
import { onApiError } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { Settings } from "lucide-react"
import { useTranslation } from "react-i18next"
import { INVESTOR_PAYOUTS, INVESTOR_SHARES, Shares } from "./api"
import { monthPath, SETTINGS_PATH } from "./paths"
import { SharesTable } from "./shares"

const InvestorSharesPage = () => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const navigate = useNavigate()
    const editable = useHasAction("investor_control")
    const { data } = useGet<Shares>(INVESTOR_SHARES)
    const { mutate: post, isPending } = usePost({
        onSettled: () => qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("kontragent/investor-") }),
        onError: onApiError(t("messages.error")),
    })

    if (!data) return null
    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">{t("nav.investor_shares")}</h1>
                <Link to={SETTINGS_PATH as any} className={buttonVariants({ variant: "outline", size: "sm" })}>
                        <Settings className="mr-1 h-4 w-4" />
                        {t("nav.investor_share_settings", { defaultValue: "Ulush sozlamalari" })}
                    </Link>
            </div>
            <SharesTable
                owners={data.owners}
                months={data.months}
                editable={editable && !isPending}
                onToggle={(month, kontragent, given) => post(INVESTOR_PAYOUTS, { month, kontragent, given })}
                onMonth={(month) => navigate({ to: monthPath(month) as any })}
            />
        </div>
    )
}

export default InvestorSharesPage
