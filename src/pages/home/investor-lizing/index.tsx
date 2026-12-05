import { Card, CardContent } from "@/components/ui/card"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { Asset, AssetMonths, INVESTOR_ASSET_MONTHS, INVESTOR_ASSETS, INVESTOR_SHARES, Shares } from "@/pages/home/investor-ulush/api"
import { MonthBar } from "@/pages/home/investor-ulush/month-bar"
import { amountText, num, onApiError, useKontragents } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { useSearch } from "@tanstack/react-router"
import { format } from "date-fns"
import { useState } from "react"
import { useTranslation } from "react-i18next"

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-3 py-2 text-right text-sm tabular-nums whitespace-nowrap"
const left = "text-left"
const field = "h-9 rounded-md border border-transparent bg-transparent px-2 text-sm outline-none hover:border-input focus:border-ring disabled:hover:border-transparent"

const InvestorLeasingPage = () => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const qc = useQueryClient()
    const editable = useHasAction("investor_control")
    const search = useSearch({ strict: false }) as { month?: string }
    const [month, setMonth] = useState(() => (search.month && /^\d{4}-\d{2}$/.test(search.month) ? search.month : format(new Date(), "yyyy-MM")))
    const { data: info } = useGet<AssetMonths>(INVESTOR_ASSET_MONTHS, { params: { month } })
    const { data: assets = [] } = useGet<Asset[]>(INVESTOR_ASSETS, { params: { month } })
    const { data: investors = [] } = useKontragents("investor")
    const { data: shares } = useGet<Shares>(INVESTOR_SHARES)
    const options = {
        onSettled: () => qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("kontragent/investor-") }),
        onError: onApiError(t("messages.error")),
    }
    const { mutate: patch } = usePatch(options)
    const { mutate: post, isPending } = usePost(options)
    const version = info?.version ?? null
    const lockedBy = (shares?.months ?? []).filter((m) => m.closed && m.version === version).map((m) => m.month)
    const canEdit = editable && !!version && version === month && lockedBy.length === 0
    const names = new Map(investors.map((i) => [i.id, i.name]))
    const kinds: Record<string, string> = {
        truck: t("investor_shares.trucks", { defaultValue: "Mashina" }),
        trailer: t("investor_shares.trailers", { defaultValue: "Tirkama" }),
        other: t("investor_shares.others", { defaultValue: "Boshqa" }),
    }
    const groups = [...new Set(assets.map((a) => a.kontragent))]
        .map((k) => ({ id: k, name: names.get(k) ?? "—", rows: assets.filter((a) => a.kontragent === k) }))
        .sort((a, b) => a.name.localeCompare(b.name))
    const sum = (rows: Asset[]) => rows.reduce((s, r) => s + num(r.leasing ?? 0), 0)

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">{t("nav.investor_leasing", { defaultValue: "Lizing" })}</h1>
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
            <p className="text-sm text-muted-foreground">
                {t("investor_leasing.hint", {
                    defaultValue: "Har bir mashina va tirkamaning oylik lizingi (so'm). Investor ulushiga ta'sir qilmaydi — har oy investorning Oldi-berdi balansidan ayiriladi.",
                })}
            </p>
            {editable && lockedBy.length > 0 && (
                <p className="text-sm text-muted-foreground">
                    {t("investor_shares.locked_hint", {
                        defaultValue: "Bu ro'yxat yopilgan oyda ({{months}}) ishlatilgan, uni o'zgartirib bo'lmaydi. Yangi o'zgarish uchun keyingi oyga alohida ro'yxat oching.",
                        months: lockedBy.map((m) => label(m)).join(", "),
                    })}
                </p>
            )}
            {editable && version && version !== month && (
                <p className="text-sm text-muted-foreground">
                    {t("investor_shares.readonly_hint", {
                        defaultValue: "Bu oyda {{version}} ro'yxati amal qiladi. O'zgartirish uchun shu ro'yxat oyini tanlang yoki shu oy uchun alohida ro'yxat oching.",
                        version: label(version),
                    })}
                </p>
            )}
            <Card className="min-w-0">
                <CardContent className="overflow-x-auto p-0">
                    <table className="w-full min-w-[640px]">
                        <thead className="border-b bg-muted/50">
                            <tr>
                                <th className={cn(th, left)}>{t("investor_shares.owner")}</th>
                                <th className={cn(th, left)}>{t("investor_shares.plate")}</th>
                                <th className={cn(th, left)}>{t("investor_shares.model")}</th>
                                <th className={cn(th, left)}>{t("office_fund.type", { defaultValue: "Turi" })}</th>
                                <th className={th}>{t("investor_shares.leasing", { defaultValue: "Lizing (oylik, so'm)" })}</th>
                            </tr>
                        </thead>
                        {groups.map((g) => (
                            <tbody key={g.id} className="divide-y border-b">
                                {g.rows.map((r, i) => (
                                    <tr key={r.id}>
                                        <td className={cn(td, left, "font-medium")}>{i === 0 ? g.name : ""}</td>
                                        <td className={cn(td, left)}>{r.plate}</td>
                                        <td className={cn(td, left, "text-muted-foreground")}>{r.model || "—"}</td>
                                        <td className={cn(td, left, "text-muted-foreground")}>{kinds[r.kind] ?? r.kind}</td>
                                        <td className={td}>
                                            <input
                                                key={`${r.id}-${r.leasing}`}
                                                disabled={!canEdit}
                                                aria-label={`${r.plate} ${t("investor_ledger.leasing", { defaultValue: "Lizing" })}`}
                                                inputMode="numeric"
                                                className={cn(field, "w-36 text-right tabular-nums")}
                                                defaultValue={amountText(r.leasing ?? 0)}
                                                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                                                onBlur={(e) => {
                                                    const value = num(e.target.value.replace(/\D/g, ""))
                                                    if (value !== num(r.leasing ?? 0)) patch(`${INVESTOR_ASSETS}/${r.id}`, { leasing: String(value) })
                                                    e.target.value = amountText(value)
                                                }}
                                            />
                                        </td>
                                    </tr>
                                ))}
                                <tr className="bg-muted/30">
                                    <td className={cn(td, left, "text-muted-foreground")} colSpan={4}>
                                        {g.name}: {t("investor_hisob.total")}
                                    </td>
                                    <td className={cn(td, "pr-5 font-semibold")}>{amountText(sum(g.rows))}</td>
                                </tr>
                            </tbody>
                        ))}
                        <tfoot className="bg-muted/50">
                            <tr>
                                <td className={cn(td, left, "py-2.5 font-semibold")} colSpan={4}>
                                    {t("investor_hisob.total")}
                                </td>
                                <td className={cn(td, "py-2.5 pr-5 font-semibold")}>{amountText(sum(assets))}</td>
                            </tr>
                        </tfoot>
                    </table>
                </CardContent>
            </Card>
        </div>
    )
}

export default InvestorLeasingPage
