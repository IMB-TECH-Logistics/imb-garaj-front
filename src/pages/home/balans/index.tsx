import { todayDate } from "@/lib/today-iso"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { num } from "@/pages/home/kontragent/api"
import { addMonths, format, startOfMonth } from "date-fns"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { URL, Sheet, M, ManualCell, SectionTable } from "./balans-parts"

const thisMonth = () => format(startOfMonth(todayDate()), "yyyy-MM-dd")

export default function BalancePage() {
    const { t } = useTranslation()
    const canEdit = useHasAction("fin_report_control")
    const [date, setDate] = useState(thisMonth)
    const shift = (n: number) => setDate(format(addMonths(startOfMonth(new Date(date)), n), "yyyy-MM-dd"))
    const { data, isLoading, isError } = useGet<Sheet>(URL, { params: { date } })
    const diff = data?.difference
    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <p className="text-sm text-muted-foreground">{t("balans.subtitle")}</p>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center rounded-md border">
                        <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => shift(-1)} title={t("balans.prev_month")}>
                            <ChevronLeft size={16} />
                        </Button>
                        <Input type="date" wrapperClassName="h-9 w-36" className="h-9 border-0 shadow-none text-center focus-visible:ring-0" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
                        <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => shift(1)} title={t("balans.next_month")}>
                            <ChevronRight size={16} />
                        </Button>
                    </div>
                    <Button size="sm" variant="outline" className="h-9" onClick={() => setDate(thisMonth())}>
                        {t("balans.this_month")}
                    </Button>
                    
                </div>
            </div>

            {isError ? (
                <Card><CardContent className="p-6 text-destructive">{t("messages.error")}</CardContent></Card>
            ) : isLoading || !data ? (
                <Card><CardContent className="p-6 text-muted-foreground">…</CardContent></Card>
            ) : (
                <>
                    <div className="grid gap-3 sm:grid-cols-3">
                        <Card><CardContent className="p-4">
                            <div className="text-xs text-muted-foreground">{t("balans.aktiv")}</div>
                            <div className="text-lg"><M v={data.aktiv.total.total} strong /></div>
                        </CardContent></Card>
                        <Card><CardContent className="p-4">
                            <div className="text-xs text-muted-foreground">{t("balans.majburiyat")}</div>
                            <div className="text-lg"><M v={data.majburiyat.total.total} strong /></div>
                        </CardContent></Card>
                        <Card className={cn(diff !== null && num(diff) !== 0 && "border-destructive")}><CardContent className="p-4">
                            <div className="text-xs text-muted-foreground">{t("balans.kapital_formula")}</div>
                            <div className="text-lg"><M v={data.kapital.total} strong /></div>
                            <div className="text-xs text-muted-foreground">{t("balans.kapital_cash", { rate: num(data.bank_to_cash) * 100 })}</div>
                        </CardContent></Card>
                    </div>

                    <div className="grid gap-4 xl:grid-cols-2 items-start">
                        <SectionTable title={t("balans.aktiv_long")} section={data.aktiv} date={date} canEdit={canEdit} />
                        <SectionTable title={t("balans.majburiyat_long")} section={data.majburiyat} date={date} canEdit={canEdit} />
                    </div>

                    <Card>
                        <CardContent className="p-0 overflow-x-auto">
                            <table className="w-full text-sm">
                                <tbody>
                                    <tr className="border-b font-semibold">
                                        <td className="px-3 py-2">
                                            <div>{t("balans.kapital_formula")}</div>
                                            <div className="text-xs font-normal text-muted-foreground">{t("balans.kapital_cash", { rate: num(data.bank_to_cash) * 100 })}</div>
                                        </td>
                                        <td className="p-3 text-right w-40"><M v={data.kapital.bank} strong /></td>
                                        <td className="p-3 text-right w-40"><M v={data.kapital.naqd} strong /></td>
                                        <td className="p-3 text-right w-44"><M v={data.kapital.total} strong /></td>
                                    </tr>
                                    <tr className="border-b">
                                        <td className="px-3 py-2">
                                            <div>{t("balans.expected")}</div>
                                            <div className="text-xs text-muted-foreground">{t("balans.expected_hint")}</div>
                                        </td>
                                        <td />
                                        <td />
                                        <td className="px-1.5 py-1.5 text-right">
                                            <ManualCell
                                                row={{ key: "expected_equity", label: "", source: "", bank: null, naqd: null, total: data.expected_equity ?? 0, manual: true, note: "", details: [] }}
                                                field="other"
                                                date={date}
                                                canEdit={canEdit}
                                            />
                                        </td>
                                    </tr>
                                    <tr className={cn("font-semibold", diff !== null && num(diff) !== 0 ? "text-destructive" : "text-green-600")}>
                                        <td className="px-3 py-2">{t("balans.difference")}</td>
                                        <td />
                                        <td />
                                        <td className="px-3 py-2 text-right">
                                            {diff === null ? <span className="text-muted-foreground font-normal">{t("balans.no_expected")}</span> : <M v={diff ?? null} strong />}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    )
}
