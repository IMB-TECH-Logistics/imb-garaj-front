import DownloadAsExcel from "@/components/download-as-excel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { KASSA_PAYER_REPORTS } from "@/constants/api-endpoints"
import { formatMoney } from "@/lib/format-money"
import { Check, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import type { PayerReportListRow } from "./types"
import type { ListResponse } from "@/types/others"

const REPORT_STATUS_VARIANT: Record<number, "secondary" | "default" | "destructive" | "orange"> = {
    10: "secondary",
    20: "orange",
    30: "default",
    [-10]: "destructive",
}

type Props = {
    reports: ListResponse<PayerReportListRow> | undefined
    hasApprove: boolean
    profileId: number | undefined
    onOpen: (id: number) => void
    onApprove: (id: number) => void
    onReject: (id: number) => void
}

export const PayerReportList = ({ reports, hasApprove, profileId, onOpen, onApprove, onReject }: Props) => {
    const { t } = useTranslation()
    return (
        <>
            {!!reports?.results?.length && (
                <div className="rounded-lg border bg-card p-2">
                    <p className="text-sm font-medium mb-1 px-1">{t("vst.reports")}</p>
                    <div className="max-h-40 overflow-auto divide-y">
                        {reports.results.map((r) => (
                            <div key={r.id} className="flex items-center justify-between gap-2 px-1 py-1.5 text-sm">
                                <button
                                    type="button"
                                    className="text-left hover:underline"
                                    onClick={() => onOpen(r.id)}
                                >
                                    #{r.id} · {r.payer_name} · {r.from_date} – {r.to_date}
                                </button>
                                <div className="flex items-center gap-2">
                                    <span className="font-medium">{formatMoney(Number(r.total))}</span>
                                    <Badge variant={REPORT_STATUS_VARIANT[r.status] ?? "secondary"}>{r.status_display}</Badge>
                                    <DownloadAsExcel url={`${KASSA_PAYER_REPORTS}/${r.id}/excel`} name={`${t("vst.report")}_${r.id}`} />
                                    {hasApprove && r.status === 20 && r.payer !== profileId && (
                                        <>
                                            <Button
                                                size="icon"
                                                className="h-8 w-8"
                                                title={t("vst.approve")}
                                                onClick={() => onApprove(r.id)}
                                            >
                                                <Check size={16} />
                                            </Button>
                                            <Button
                                                size="icon"
                                                variant="outline"
                                                className="h-8 w-8 text-destructive"
                                                title={t("vst.reject")}
                                                onClick={() => onReject(r.id)}
                                            >
                                                <X size={16} />
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </>
    )
}
