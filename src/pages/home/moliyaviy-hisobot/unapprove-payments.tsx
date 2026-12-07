import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import type { ErrorLike } from "@/lib/api-error"
import { format } from "date-fns"
import { useTranslation } from "react-i18next"
import { Money } from "./index"

/** G-30: tasdiqni bekor qilishda shu davrda kontragentga qilingan to'lov (be 409 `payments_exist`). */
export type UnapprovePayment = {
    kontragent: number
    name: string
    date: string
    amount: string
    pending: boolean
}

/** 409 + `requires_confirm` bo'lsa to'lovlar ro'yxati, aks holda null (oddiy xato). */
export const paymentsWarning = (e: unknown): UnapprovePayment[] | null => {
    const res = (e as ErrorLike | undefined)?.response
    const data = res?.data as
        | { code?: string; requires_confirm?: boolean; payments?: UnapprovePayment[] }
        | undefined
    if (res?.status !== 409 || data?.code !== "payments_exist" || !data.requires_confirm) return null
    return Array.isArray(data.payments) ? data.payments : []
}

export const UnapprovePaymentsDialog = ({
    payments,
    onCancel,
    onConfirm,
}: {
    payments: UnapprovePayment[] | null
    onCancel: () => void
    onConfirm: () => void
}) => {
    const { t } = useTranslation()
    return (
        <Dialog open={payments !== null} onOpenChange={(o) => !o && onCancel()}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t("fin_report.dist.payments_warn_title")}</DialogTitle>
                    <DialogDescription>{t("fin_report.dist.payments_warn_desc")}</DialogDescription>
                </DialogHeader>
                <ul className="max-h-64 overflow-auto divide-y text-sm" data-testid="unapprove-payments">
                    {(payments ?? []).map((p, i) => (
                        <li key={`${p.kontragent}-${p.date}-${i}`} className="flex items-center justify-between gap-3 py-1.5">
                            <span className="min-w-0 truncate">
                                {p.name}
                                <span className="ml-2 text-xs text-muted-foreground">
                                    {format(new Date(p.date), "dd.MM.yyyy")}
                                    {p.pending && ` · ${t("fin_report.dist.payments_warn_pending")}`}
                                </span>
                            </span>
                            <Money value={p.amount} />
                        </li>
                    ))}
                </ul>
                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={onCancel}>
                        {t("actions.cancel")}
                    </Button>
                    <Button variant="destructive" onClick={onConfirm}>
                        {t("fin_report.dist.payments_warn_confirm")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
