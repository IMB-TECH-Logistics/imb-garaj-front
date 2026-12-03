import { Card, CardContent } from "@/components/ui/card"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { usePatch } from "@/hooks/usePatch"
import { cn } from "@/lib/utils"
import { num, onApiError } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { ChevronDown, Info } from "lucide-react"
import { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { OverheadItem } from "./api"
import { Money } from "./index"

export const InfoTip = ({ text }: { text?: ReactNode | undefined }) =>
    text ?
        <TooltipProvider delayDuration={100}>
            <Tooltip>
                <TooltipTrigger asChild>
                    <span
                        role="img"
                        aria-label="info"
                        className="inline-flex shrink-0 cursor-help text-muted-foreground hover:text-foreground"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <Info className="h-3.5 w-3.5" />
                    </span>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs text-xs leading-snug">{text}</TooltipContent>
            </Tooltip>
        </TooltipProvider>
    :   null

export const Row = ({
    label,
    value,
    strong,
    tone,
    sub,
    hint,
    open,
    onClick,
}: {
    label: ReactNode
    value: string | number | undefined
    strong?: boolean | undefined
    tone?: "total" | "head" | undefined
    sub?: boolean | undefined
    hint?: ReactNode | undefined
    open?: boolean | undefined
    onClick?: (() => void) | undefined
}) => {
    const Tag = onClick ? "button" : "div"
    return (
        <Tag
            type={onClick ? "button" : undefined}
            onClick={onClick}
            className={cn(
                "flex w-full items-center justify-between gap-4 px-4 border-b last:border-b-0 text-left",
                sub ? "py-1.5 text-xs bg-muted/10" : "py-2 text-sm",
                tone === "total" && "bg-green-500/10",
                tone === "head" && "bg-muted/40",
                onClick && "hover:bg-muted/30 transition-colors",
            )}
        >
            <span
                className={cn(
                    "flex flex-col",
                    sub && "pl-4 text-muted-foreground",
                    strong && "font-semibold text-foreground",
                )}
            >
                <span className="flex items-center gap-1.5">
                    {label}
                    <InfoTip text={hint} />
                    {onClick && (
                        <ChevronDown
                            className={cn("w-3.5 h-3.5 transition-transform", open && "rotate-180")}
                        />
                    )}
                </span>
            </span>
            {value !== undefined && <Money value={value} strong={strong} />}
        </Tag>
    )
}

export const Items = ({ items }: { items: OverheadItem[] }) => {
    const { t } = useTranslation()
    if (!items.length)
        return (
            <p className="pl-12 pr-4 py-1.5 text-xs text-muted-foreground border-b">
                {t("fin_report.tf.no_items")}
            </p>
        )
    return (
        <div className="border-b bg-muted/10">
            {items.map((i) => (
                <div
                    key={i.id}
                    className="flex items-center justify-between gap-3 pl-12 pr-4 py-1 text-xs"
                >
                    <span className="min-w-0 truncate text-muted-foreground">
                        {format(new Date(i.date), "dd.MM.yyyy")} · {i.category}
                        {i.comment ? ` · ${i.comment}` : ""}
                    </span>
                    <Money value={-num(i.amount)} />
                </div>
            ))}
        </div>
    )
}

export const Section = ({
    n,
    title,
    note,
    right,
    children,
}: {
    n?: number | undefined
    title: ReactNode
    note?: ReactNode | undefined
    right?: ReactNode | undefined
    children: ReactNode
}) => (
    <Card>
        <CardContent className="p-0">
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b">
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                    {n ? `${n}. ` : ""}
                    {title}
                    <InfoTip text={note} />
                </span>
                {right}
            </div>
            {children}
        </CardContent>
    </Card>
)

export const useSave = () => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    return usePatch({
        onSuccess: () => {
            toast.success(t("fin_report.recalculated"))
            qc.invalidateQueries({
                predicate: (q) => String(q.queryKey[0]).startsWith("kontragent"),
            })
        },
        onError: onApiError(t("messages.error")),
    })
}
