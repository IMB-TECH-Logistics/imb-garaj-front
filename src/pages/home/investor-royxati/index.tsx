import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import Select from "@/components/ui/select"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { amountText } from "@/pages/home/kontragent/api"
import { AddContragentForm } from "@/pages/home/kontragent/forms"
import { useNavigate } from "@tanstack/react-router"
import { ChevronRight, Plus } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { INVESTOR_LEDGER, INVESTORS_PATH, Ledger } from "./api"
import { balanceTone, rowValue, useColLabel, visibleCols } from "./cols"

const th = "px-4 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap first:text-left"
const td = "px-4 py-3 text-right text-sm tabular-nums whitespace-nowrap first:text-left"

const INVESTOR_CREATE = "investor-create"

const InvestorListPage = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const label = useMonthLabel()
    const colLabel = useColLabel()
    const editable = useHasAction("investor_control")
    const { openModal } = useModal(INVESTOR_CREATE)
    const [picked, setPicked] = useState<string | null>(null)
    const { data } = useGet<Ledger>(INVESTOR_LEDGER)
    if (!data) return null
    const open = (id: number) => navigate({ to: `${INVESTORS_PATH}/${id}` as never })
    const month = picked ?? data.months[0] ?? ""
    const list = data.investors.map((i) => ({ ...i, row: i.rows?.find((r) => r.month === month) }))
    const cols = visibleCols(list.map((i) => i.row))
    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">{t("nav.investor_list", { defaultValue: "Investorlar" })}</h1>
                <div className="flex flex-wrap items-center gap-2">
                    {month && (
                        <Select
                            label=""
                            className="w-48 border border-input"
                            ariaLabel={t("investor_ledger.month", { defaultValue: "Oy" })}
                            value={month}
                            setValue={setPicked}
                            options={data.months.map((m) => ({ value: m, label: label(m) }))}
                        />
                    )}
                    {editable && (
                        <Button onClick={() => openModal()}>
                            <Plus className="mr-1 h-4 w-4" />
                            {t("investor_list.add", { defaultValue: "Investor qo'shish" })}
                        </Button>
                    )}
                </div>
            </div>
            <Card className="min-w-0">
                <CardContent className="overflow-x-auto p-0">
                    <table className="w-full min-w-[980px]">
                        <thead className="border-b bg-muted/50">
                            <tr>
                                <th className={th}>{t("investor_shares.owner")}</th>
                                {cols.map((c) => (
                                    <th key={c.key} className={th}>
                                        {colLabel(c.key)}
                                    </th>
                                ))}
                                <th className="w-10" />
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {list.map((i) => (
                                <tr key={i.id} className="cursor-pointer hover:bg-muted/50" onClick={() => open(i.id)}>
                                    <td className={cn(td, "font-medium")}>{i.name}</td>
                                    {cols.map((c) => {
                                        const v = rowValue(i.row, c.key)
                                        return (
                                            <td key={c.key} className={cn(td, c.key === "balance" && cn("font-semibold", balanceTone(v)), !v && "text-muted-foreground")}>
                                                {v ? amountText(v) : "—"}
                                            </td>
                                        )
                                    })}
                                    <td className="pr-3 text-muted-foreground">
                                        <ChevronRight className="h-4 w-4" />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="border-t bg-muted/50">
                            <tr>
                                <td className={cn(td, "font-semibold")}>{t("investor_hisob.total")}</td>
                                {cols.map((c) => {
                                    const v = list.reduce((s, i) => s + rowValue(i.row, c.key), 0)
                                    return (
                                        <td key={c.key} className={cn(td, "font-semibold")}>
                                            {v ? amountText(v) : "—"}
                                        </td>
                                    )
                                })}
                                <td />
                            </tr>
                        </tfoot>
                    </table>
                </CardContent>
            </Card>
            <p className="text-xs text-muted-foreground">
                {t("investor_ledger.legend_formula", {
                    defaultValue:
                        "Balans = oy boshida + daromadi + ulushga qo'shilguncha − lizing − investorga berildi + investordan olindi. Musbat bo'lsa biz investorga qarzdormiz, minus bo'lsa investor bizga qarzdor. Olinmagan pul keyingi oyga o'tadi.",
                })}
            </p>
            <Modal title={t("investor_list.add", { defaultValue: "Investor qo'shish" })} modalKey={INVESTOR_CREATE}>
                <AddContragentForm fixedType="investor" modalKey={INVESTOR_CREATE} onCreated={open} />
            </Modal>
        </div>
    )
}

export default InvestorListPage
