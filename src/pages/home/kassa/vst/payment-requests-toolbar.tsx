import { ParamCombobox } from "@/components/as-params/combobox"
import ParamDateRange from "@/components/as-params/date-picker-range"
import ParamInput from "@/components/as-params/input"
import { Badge } from "@/components/ui/badge"
import { formatMoney } from "@/lib/format-money"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

export const PaymentRequestsToolbar = ({ switcher, count, payers }: {
    switcher: ReactNode
    count: number | undefined
    payers: { id: number; name: string }[] | undefined
}) => {
    const { t } = useTranslation()
    return (
            <div className="flex flex-wrap justify-between items-center gap-3 mb-3">
                <div className="flex items-center gap-2 flex-wrap">
                    {switcher}
                    <Badge>{formatMoney(count)}</Badge>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    <ParamInput searchKey="pr_search" placeholder={t("actions.search")} className="w-44" />
                    <ParamCombobox
                        paramName="pr_type"
                        isSearch={false}
                        label={t("vst.recipient")}
                        options={[
                            { id: "1", name: t("vst.to_driver_short") },
                            { id: "2", name: t("vst.to_expense") },
                        ]}
                        addButtonProps={{ className: "!bg-background dark:!bg-secondary min-w-32 justify-start" }}
                    />
                    <ParamCombobox
                        paramName="pr_payer"
                        isSearch={false}
                        label={t("vst.payer")}
                        options={payers ?? []}
                        addButtonProps={{ className: "!bg-background dark:!bg-secondary min-w-32 justify-start" }}
                    />
                    <ParamCombobox
                        paramName="pr_status"
                        isSearch={false}
                        label={t("table.status")}
                        options={[
                            { id: "10", name: t("vst.st_pending") },
                            { id: "20", name: t("vst.st_paid") },
                            { id: "-10", name: t("vst.st_rejected") },
                            { id: "-20", name: t("vst.st_canceled") },
                        ]}
                        addButtonProps={{ className: "!bg-background dark:!bg-secondary min-w-32 justify-start" }}
                    />
                    <ParamDateRange from="from_date" to="to_date" />
                </div>
            </div>
    )
}
