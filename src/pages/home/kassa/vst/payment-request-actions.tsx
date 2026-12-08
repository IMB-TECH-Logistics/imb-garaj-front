import { Button } from "@/components/ui/button"
import { KASSA_PAYMENT_REQUESTS } from "@/constants/api-endpoints"
import { handleFormError } from "@/lib/show-form-errors"
import { Check, Undo2, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import { isAmountChanged, payBody } from "../v2/modal-utils"
import type { PaymentRequest } from "./types"

type PostFn = (url: string, body: object, opts: { onError: (e: unknown) => void }) => void

export const PaymentRequestActions = ({ row, canPay, canCancel, paying, pay, onReject, onCancel, onAmountChanged }: {
    row: PaymentRequest
    canPay: boolean
    canCancel: boolean
    paying: boolean
    pay: PostFn
    onReject: (row: PaymentRequest) => void
    onCancel: (row: PaymentRequest) => void
    onAmountChanged?: () => void
}) => {
    const { t } = useTranslation()
    return (
            <div className="flex items-center gap-1 justify-end">
                {canPay && (
                    <Button
                        size="sm"
                        className="h-8 gap-1"
                        loading={paying}
                        onClick={() =>
                            // G-105 (G-32): ekranda ko'rilgan summa majburiy yuboriladi; summa o'zgargan bo'lsa ro'yxat yangilanadi
                            pay(`${KASSA_PAYMENT_REQUESTS}/${row.id}/pay`, payBody(row), {
                                onError: (e: unknown) => {
                                    handleFormError(e)
                                    if (isAmountChanged(e)) onAmountChanged?.()
                                },
                            })
                        }
                    >
                        <Check size={16} />
                        {t("vst.gave")}
                    </Button>
                )}
                {canPay && (
                    <Button
                        size="icon"
                        variant="outline"
                        className="h-8 w-8 text-destructive"
                        title={t("vst.reject")}
                        onClick={() => onReject(row)}
                    >
                        <X size={16} />
                    </Button>
                )}
                {canCancel && (
                    <Button
                        size="icon"
                        variant="outline"
                        className="h-8 w-8"
                        title={t("vst.cancel")}
                        onClick={() => onCancel(row)}
                    >
                        <Undo2 size={16} />
                    </Button>
                )}
            </div>
    )
}
