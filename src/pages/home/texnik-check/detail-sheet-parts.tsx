import { Badge } from "@/components/ui/badge"
import { differenceInCalendarDays, parseISO } from "date-fns"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

export const Block = ({
    label,
    children,
    className,
}: {
    label: string
    children: ReactNode
    className?: string | undefined
}) => (
    <div className={`rounded-lg bg-muted/60 p-3 min-w-0 ${className ?? ""}`}>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-sm font-medium break-words">{children}</div>
    </div>
)

export const DaysBadge = ({ expiresAt }: { expiresAt: string | null }) => {
    const { t } = useTranslation()
    if (!expiresAt) return null
    const days = differenceInCalendarDays(parseISO(expiresAt), new Date())
    if (days < 0) {
        return (
            <Badge variant="destructive" className="whitespace-nowrap">
                {t("wh.tech.expired_badge")}
            </Badge>
        )
    }
    return (
        <Badge
            variant={days <= 30 ? "orange" : "secondary"}
            className="whitespace-nowrap"
        >
            {t("wh.tech.days_left", { count: days })}
        </Badge>
    )
}

export const PAY_VARIANT: Record<number, "default" | "secondary" | "destructive" | "orange"> = {
    10: "orange",
    20: "default",
    [-10]: "destructive",
    [-20]: "secondary",
}
