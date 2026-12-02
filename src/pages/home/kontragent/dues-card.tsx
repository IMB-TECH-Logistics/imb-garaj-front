import { Card, CardContent } from "@/components/ui/card"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useVstFinance } from "@/hooks/use-vst-finance"
import { DUE_GIVEN, Due, DueGiven, REPORT_DUES } from "@/pages/home/moliyaviy-hisobot/dues-api"
import { DuesTable, netGroups } from "@/pages/home/moliyaviy-hisobot/dues"
import { useTranslation } from "react-i18next"
import { num, som } from "./api"

export const DuesCard = ({ kontragentId }: { kontragentId: number }) => {
    const { t } = useTranslation()
    const vst = useVstFinance()
    const allowed = useHasAction(["fin_report_view", "fin_report_control"]) && !vst
    const { data: dues = [] } = useGet<Due[]>(REPORT_DUES, { enabled: allowed })
    const { data: given = [] } = useGet<DueGiven[]>(DUE_GIVEN, { enabled: allowed })
    const own = dues.filter((d) => d.kontragent === kontragentId)
    const receive = own.filter((d) => d.direction === "receive")
    if (!allowed || !receive.length) return null
    const sum = (k: "amount" | "deducted" | "paid") => receive.reduce((s, r) => s + num(r[k]), 0)
    const stats = [
        ["net.should", sum("amount") - sum("deducted")],
        ["paid_sum", sum("paid")],
        ["left", receive.reduce((s, r) => s + Math.max(num(r.left), 0), 0)],
    ] as const
    return (
        <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {stats.map(([key, value]) => (
                    <Card key={key}>
                        <CardContent className="flex flex-col gap-1 p-4">
                            <span className="text-sm text-muted-foreground">
                                {t("fin_report.dues.receive")} · {t(`fin_report.dues.${key}`)}
                            </span>
                            <span className="text-2xl font-semibold tabular-nums">{som(value)}</span>
                        </CardContent>
                    </Card>
                ))}
            </div>
            <DuesTable
                direction="receive"
                rows={receive}
                withMonth
                editable={false}
                onPay={() => undefined}
                onDelete={() => undefined}
                net={netGroups(own, given)}
            />
        </div>
    )
}
