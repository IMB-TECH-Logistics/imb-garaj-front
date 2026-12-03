import { ParamCombobox } from "@/components/as-params/combobox"
import ParamDateRange from "@/components/as-params/date-picker-range"
import DownloadAsExcel from "@/components/download-as-excel"
import { Button } from "@/components/ui/button"
import { KASSA_PAYER_REPORTS } from "@/constants/api-endpoints"
import { handleFormError } from "@/lib/show-form-errors"
import { FileCheck2 } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

type Props = {
    switcher: ReactNode
    isPayerOnly: boolean
    payers: { id: number; name: string }[] | undefined
    payerId: string | number | undefined
    previewParams: { payer: string | number | undefined; from_date: string; to_date: string }
    fromDate: string
    toDate: string
    unreportedCount: number
    submitting: boolean
    submit: (url: string, body: object, opts: { onError: (e: unknown) => void }) => void
}

export const PayerReportToolbar = ({
    switcher, isPayerOnly, payers, payerId, previewParams, fromDate, toDate, unreportedCount, submitting, submit,
}: Props) => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="flex items-center gap-2 flex-wrap">{switcher}</div>
            <div className="flex items-center gap-2 flex-wrap">
                {!isPayerOnly && (
                    <ParamCombobox
                        paramName="rp_payer"
                        isSearch={false}
                        label={t("vst.payer")}
                        options={payers ?? []}
                        addButtonProps={{ className: "!bg-background dark:!bg-secondary min-w-36 justify-start" }}
                    />
                )}
                <ParamDateRange from="from_date" to="to_date" />
                {payerId && (
                    <DownloadAsExcel
                        url={`${KASSA_PAYER_REPORTS}/preview/excel`}
                        name={t("vst.report_tab")}
                        params={previewParams}
                    />
                )}
                {payerId && (
                    <Button
                        className="gap-1"
                        disabled={!unreportedCount}
                        loading={submitting}
                        onClick={() =>
                            submit(
                                KASSA_PAYER_REPORTS,
                                { payer: payerId, from_date: fromDate, to_date: toDate },
                                { onError: (e: unknown) => handleFormError(e) },
                            )
                        }
                    >
                        <FileCheck2 size={16} />
                        {t("vst.submit_report")}
                    </Button>
                )}
            </div>
        </div>
    )
}
