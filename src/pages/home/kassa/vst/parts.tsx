import { formatMoney } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { ReactNode } from "react"
import { useTranslation } from "react-i18next"

export type LedgerRow = {
    id: number | null
    date: string
    trip_id: number
    action: number | "settlement"
    category: string | null
    comment: string | null
    amount: string
    balance: string | null
}

export const Line = ({ label, value, strong, sub, accent }: { label: ReactNode; value: number; strong?: boolean | undefined; sub?: boolean | undefined; accent?: boolean | undefined }) => {
    const { t } = useTranslation()
    return (
        <div className={cn("flex items-center justify-between gap-2", sub ? "pl-3 text-sm text-muted-foreground" : "", accent ? "text-primary" : "")}>
            <span className={cn(strong && "font-semibold text-foreground", sub && "text-xs")}>{label}</span>
            <span className={cn("tabular-nums", strong ? "font-semibold" : "", sub ? "text-xs" : "")}>
                {formatMoney(value)} {t("page.som")}
            </span>
        </div>
    )
}

export const Box = ({ children, className }: { children: ReactNode; className?: string | undefined }) => (
    <div className={cn("rounded-lg border bg-card p-3 flex flex-col gap-1.5", className)}>{children}</div>
)

export const n = (v?: string | number | null) => Number(v ?? 0)
