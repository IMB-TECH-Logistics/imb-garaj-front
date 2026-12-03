import { Button } from "@/components/ui/button"
import { ORDER_CASHFLOWS, SETTINTS_PAYMENT_TYPE } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { Plus } from "lucide-react"
import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { PaymentType, OrderCashflow, INCOME_ACTION, TushumRow } from "./tushum-row"

export type { OrderCashflow } from "./tushum-row"
import type { ListResponse } from '@/types/others'

const TushumList = ({ orderId }: { orderId: number }) => {
    const { t } = useTranslation()
    const { data: paymentTypes } = useGet<ListResponse<PaymentType>>(
        SETTINTS_PAYMENT_TYPE,
        { params: { page_size: 10000 } },
    )

    const { data: cashflows, isLoading } = useGet<ListResponse<OrderCashflow>>(
        ORDER_CASHFLOWS,
        {
            params: {
                order: orderId,
                action: INCOME_ACTION,
                page_size: 10000,
            },
            enabled: !!orderId,
        },
    )

    const [draftIds, setDraftIds] = useState<number[]>([])
    const draftCounterRef = useRef(0)
    const addDraft = () =>
        setDraftIds((ids) => [...ids, ++draftCounterRef.current])
    const removeDraft = (id: number) =>
        setDraftIds((ids) => ids.filter((x) => x !== id))

    const rows = cashflows?.results ?? []
    const inheritedCategory = rows[0]?.category ?? null
    const paymentTypeOptions = paymentTypes?.results ?? []

    return (
        <div className="md:col-span-2 flex flex-col gap-3 rounded-lg border bg-card/50 p-3">
            <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{t("page.income_list")}</span>
                <Button
                    type="button"
                    size="sm"
                    onClick={addDraft}
                >
                    <Plus size={14} className="mr-1" />
                    {t("actions.add_income_btn")}
                </Button>
            </div>

            {isLoading && (
                <div className="text-sm text-muted-foreground">
                    {t("messages.loading")}
                </div>
            )}

            {!isLoading && rows.length === 0 && draftIds.length === 0 && (
                <div className="text-sm text-muted-foreground">
                    {t("status.no_record")}
                </div>
            )}

            {rows.map((cf) => (
                <TushumRow
                    key={cf.id}
                    initial={cf}
                    paymentTypes={paymentTypeOptions}
                    orderId={orderId}
                    inheritedCategory={inheritedCategory}
                    onDone={() => {}}
                />
            ))}

            {draftIds.map((draftId) => (
                <TushumRow
                    key={`draft-${draftId}`}
                    initial={null}
                    paymentTypes={paymentTypeOptions}
                    orderId={orderId}
                    inheritedCategory={inheritedCategory}
                    onDone={() => removeDraft(draftId)}
                    onCancelDraft={() => removeDraft(draftId)}
                />
            ))}
        </div>
    )
}

export default TushumList
