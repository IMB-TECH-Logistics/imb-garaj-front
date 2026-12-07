import { buttonVariants } from "@/components/ui/button"
import { Link, useSearch } from "@tanstack/react-router"
import { ArrowLeft } from "lucide-react"
import { useHasAction } from "@/constants/useUser"
import { useDelete } from "@/hooks/useDelete"
import { useGet } from "@/hooks/useGet"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { onApiError, useKontragents } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Asset, AssetMonths, INVESTOR_ASSET_MONTHS, INVESTOR_ASSETS, INVESTOR_SHARES, Shares } from "./api"
import { AssetTabs } from "./asset-tabs"
import { MonthBar } from "./month-bar"
import { OwnersTable } from "./owners-table"

const InvestorShareSettingsPage = () => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const qc = useQueryClient()
    const editable = useHasAction("investor_control")
    const search = useSearch({ strict: false }) as { month?: string }
    const [month, setMonth] = useState(() => (search.month && /^\d{4}-\d{2}$/.test(search.month) ? search.month : format(new Date(), "yyyy-MM")))
    const { data: info } = useGet<AssetMonths>(INVESTOR_ASSET_MONTHS, { params: { month } })
    const { data: assets = [] } = useGet<Asset[]>(INVESTOR_ASSETS, { params: { month } })
    const { data: investors = [] } = useKontragents("investor")
    const options = {
        onSettled: () => qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("kontragent/investor-") }),
        onError: onApiError(t("messages.error")),
    }
    const { mutate: patch } = usePatch(options)
    const { mutate: post, isPending } = usePost(options)
    const { mutate: remove } = useDelete(options)
    const change = (id: number, body: Partial<Asset>) => patch(`${INVESTOR_ASSETS}/${id}`, body)
    const version = info?.version ?? null
    const ownList = !!version && version === month
    const { data: shares } = useGet<Shares>(INVESTOR_SHARES)
    const lockedBy = (shares?.months ?? []).filter((m) => m.closed && m.version === version).map((m) => m.month)
    const canEdit = editable && ownList && lockedBy.length === 0

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Link to={"/investor-ulush" as never} className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label={t("actions.back")}>
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                    <h1 className="text-xl font-semibold">{t("nav.investor_share_settings", { defaultValue: "Ulush sozlamalari" })}</h1>
                </div>
                <MonthBar
                    month={month}
                    version={version}
                    versions={info?.versions ?? []}
                    editable={editable}
                    busy={isPending}
                    onMonth={setMonth}
                    onCreate={(m) => {
                        post(INVESTOR_ASSET_MONTHS, { month: m })
                        setMonth(m)
                    }}
                />
            </div>
                <OwnersTable
                    owners={info?.owners ?? []}
                    title={t("investor_shares.owners_of_month", { defaultValue: "{{month}}: investorlar ulushi", month: label(month) })}
                />
                {editable && lockedBy.length > 0 && (
                    <p className="text-sm text-muted-foreground">
                        {t("investor_shares.locked_hint", {
                            defaultValue: "Bu ro'yxat yopilgan oyda ({{months}}) ishlatilgan, uni o'zgartirib bo'lmaydi. Yangi o'zgarish uchun keyingi oyga alohida ro'yxat oching.",
                            months: lockedBy.map((m) => label(m)).join(", "),
                        })}
                    </p>
                )}
                {editable && !ownList && version && (
                    <p className="text-sm text-muted-foreground">
                        {t("investor_shares.readonly_hint", {
                            defaultValue: "Bu oyda {{version}} ro'yxati amal qiladi. O'zgartirish uchun shu ro'yxat oyini tanlang yoki shu oy uchun alohida ro'yxat oching.",
                            version: label(version),
                        })}
                    </p>
                )}
                <AssetTabs
                    assets={assets}
                    owners={investors}
                    editable={canEdit}
                    onChange={change}
                    onDelete={(r) => remove(`${INVESTOR_ASSETS}/${r.id}`)}
                />
        </div>
    )
}

export default InvestorShareSettingsPage
