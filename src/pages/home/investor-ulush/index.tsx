import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { onApiError, useKontragents } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { Asset, INVESTOR_ASSETS, INVESTOR_PAYOUTS, INVESTOR_SHARES, Shares } from "./api"
import { AssetsTable } from "./assets-table"
import { OwnersTable } from "./owners-table"
import { SharesTable } from "./shares"

const InvestorSharesPage = () => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const editable = useHasAction("investor_control")
    const { data } = useGet<Shares>(INVESTOR_SHARES)
    const { data: assets = [] } = useGet<Asset[]>(INVESTOR_ASSETS)
    const { data: investors = [] } = useKontragents("investor")
    const options = {
        onSettled: () => qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("kontragent/investor-") }),
        onError: onApiError(t("messages.error")),
    }
    const { mutate: patch } = usePatch(options)
    const { mutate: post, isPending } = usePost(options)
    const change = (id: number, body: Partial<Asset>) => patch(`${INVESTOR_ASSETS}/${id}`, body)

    if (!data) return null
    return (
        <Tabs defaultValue="shares" className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">{t("nav.investor_shares")}</h1>
                <TabsList>
                    <TabsTrigger value="shares">{t("investor_shares.tab_months")}</TabsTrigger>
                    <TabsTrigger value="settings">{t("investor_shares.tab_settings")}</TabsTrigger>
                </TabsList>
            </div>
            <TabsContent value="shares" className="mt-0">
                <SharesTable
                    owners={data.owners}
                    months={data.months}
                    editable={editable && !isPending}
                    onToggle={(month, kontragent, given) => post(INVESTOR_PAYOUTS, { month, kontragent, given })}
                />
            </TabsContent>
            <TabsContent value="settings" className="mt-0 flex flex-col gap-4">
                <OwnersTable owners={data.owners} />
                {(["truck", "trailer"] as const).map((kind) => (
                    <AssetsTable
                        key={kind}
                        title={t(`investor_shares.${kind}s`)}
                        rows={assets.filter((a) => a.kind === kind)}
                        owners={investors}
                        editable={editable}
                        onChange={change}
                    />
                ))}
            </TabsContent>
        </Tabs>
    )
}

export default InvestorSharesPage
