import { Card, CardContent } from "@/components/ui/card"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { amountText } from "@/pages/home/kontragent/api"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { HistoryRow, INVESTOR_ASSET_HISTORY } from "./api"

const th = "px-3 py-2 text-left text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-3 py-2 text-left text-sm tabular-nums whitespace-nowrap"

export const PlateHistory = () => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const [plate, setPlate] = useState("")
    const [query, setQuery] = useState("")
    const { data = [], isFetching } = useGet<HistoryRow[]>(INVESTOR_ASSET_HISTORY, { params: { plate: query }, enabled: !!query })
    return (
        <Card className="min-w-0">
            <CardContent className="flex flex-col gap-3 p-3">
                <h2 className="text-base font-semibold">{t("investor_shares.history", { defaultValue: "Mashina tarixi: qaysi oyda kimda bo'lgan" })}</h2>
                <form
                    className="flex flex-wrap items-center gap-2"
                    onSubmit={(e) => {
                        e.preventDefault()
                        setQuery(plate.trim())
                    }}
                >
                    <input
                        value={plate}
                        onChange={(e) => setPlate(e.target.value)}
                        placeholder={t("investor_shares.plate_placeholder", { defaultValue: "Raqami, masalan 40 116 DCA" })}
                        className="h-9 w-64 rounded-md border bg-background px-2 text-sm"
                    />
                    <button type="submit" className="h-9 rounded-md border px-3 text-sm hover:bg-muted">
                        {t("actions.search")}
                    </button>
                </form>
                {query && (
                    <table className="w-full min-w-[560px]">
                        <thead className="border-y bg-muted/50">
                            <tr>
                                <th className={th}>{t("investor_shares.period", { defaultValue: "Davr" })}</th>
                                <th className={th}>{t("investor_shares.plate")}</th>
                                <th className={th}>{t("investor_shares.owner")}</th>
                                <th className={cn(th, "text-right")}>{t("investor_shares.value")}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {data.map((r) => (
                                <tr key={`${r.month}-${r.kind}-${r.plate}`}>
                                    <td className={td}>
                                        {label(r.month)} — {r.until ? label(r.until) : t("investor_shares.now", { defaultValue: "hozirgacha" })}
                                    </td>
                                    <td className={td}>{r.plate}</td>
                                    <td className={cn(td, "font-medium")}>{r.name}</td>
                                    <td className={cn(td, "text-right")}>{amountText(r.value_usd)}</td>
                                </tr>
                            ))}
                            {!data.length && !isFetching && (
                                <tr>
                                    <td colSpan={4} className="p-4 text-center text-sm text-muted-foreground">
                                        {t("investor_shares.empty")}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </CardContent>
        </Card>
    )
}
