import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import { Asset, AssetKind, AssetMonths, INVESTOR_ASSET_MONTHS, INVESTOR_ASSETS, INVESTOR_PAYOUTS, INVESTOR_SHARES, Shares } from "./api"
import { AssetsTable } from "./assets-table"
import { PlateHistory } from "./history"
import { MonthBar } from "./month-bar"
import { OwnersTable } from "./owners-table"
import { SharesTable } from "./shares"

const KINDS: AssetKind[] = ["truck", "trailer", "other"]

const InvestorSharesPage = () => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const qc = useQueryClient()
    const editable = useHasAction("investor_control")
    const [tab, setTab] = useState("shares")
    const [month, setMonth] = useState(() => format(new Date(), "yyyy-MM"))
    const { data } = useGet<Shares>(INVESTOR_SHARES)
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
    const canEdit = editable && ownList

    if (!data) return null
    return (
        <Tabs value={tab} onValueChange={setTab} className="flex min-w-0 flex-col gap-4">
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
                    onToggle={(m, kontragent, given) => post(INVESTOR_PAYOUTS, { month: m, kontragent, given })}
                    onMonth={(m) => {
                        setMonth(m)
                        setTab("settings")
                    }}
                />
            </TabsContent>
            <TabsContent value="settings" className="mt-0 flex flex-col gap-4">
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
                <OwnersTable
                    owners={info?.owners ?? []}
                    title={t("investor_shares.owners_of_month", { defaultValue: "{{month}}: investorlar ulushi", month: label(month) })}
                />
                {editable && !ownList && version && (
                    <p className="text-sm text-muted-foreground">
                        {t("investor_shares.readonly_hint", {
                            defaultValue: "Bu oyda {{version}} ro'yxati amal qiladi. O'zgartirish uchun shu ro'yxat oyini tanlang yoki shu oy uchun alohida ro'yxat oching.",
                            version: label(version),
                        })}
                    </p>
                )}
                {KINDS.map((kind) => {
                    const rows = assets.filter((a) => a.kind === kind)
                    if (kind === "other" && !rows.length && !canEdit) return null
                    return (
                        <AssetsTable
                            key={kind}
                            title={t(`investor_shares.${kind}s`, { defaultValue: "Boshqalar" })}
                            rows={rows}
                            owners={investors}
                            editable={canEdit}
                            onChange={change}
                            onAdd={(body) => post(INVESTOR_ASSETS, { ...body, kind, month })}
                            onDelete={(r) => remove(`${INVESTOR_ASSETS}/${r.id}`)}
                        />
                    )
                })}
                <PlateHistory />
            </TabsContent>
        </Tabs>
    )
}

export default InvestorSharesPage
