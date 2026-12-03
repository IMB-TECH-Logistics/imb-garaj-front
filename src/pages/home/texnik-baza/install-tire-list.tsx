import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"
import type { AvailableTire } from "./install-types"
import { fmtKm } from "./utils"

type Props = {
    list: AvailableTire[]
    isLoading: boolean
    lotId: number | null
    onPick: (id: number) => void
}

const InstallTireList = ({ list, isLoading, lotId, onPick }: Props) => {
    const { t } = useTranslation()
    return (
        <div className="max-h-60 overflow-y-auto rounded-md border divide-y">
            {isLoading ?
                <Skeleton className="h-16 w-full" />
            : !list.length ?
                <p className="p-4 text-center text-sm text-muted-foreground">
                    {t("tb.no_available")}
                </p>
            :   list.map((item) => (
                    <button
                        key={item.lot_id}
                        type="button"
                        onClick={() => onPick(item.lot_id)}
                        className={cn(
                            "flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-accent",
                            item.lot_id === lotId && "bg-primary/10",
                        )}
                    >
                        <div className="min-w-0">
                            <div className="font-mono font-medium">
                                {item.factory_number ?? "—"}
                            </div>
                            <div className="truncate text-xs text-muted-foreground">
                                {item.product_name}
                            </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                            <Badge
                                variant={
                                    item.condition === "new" ?
                                        "default"
                                    :   "secondary"
                                }
                            >
                                {item.condition === "new" ?
                                    t("tb.condition_new")
                                :   t("tb.condition_used")}
                            </Badge>
                            <span className="text-xs tabular-nums text-muted-foreground">
                                {fmtKm(item.km_total)}
                                {item.km_limit ?
                                    ` / ${fmtKm(item.km_limit)}`
                                :   ""}{" "}
                                km
                            </span>
                        </div>
                    </button>
                ))
            }
        </div>
    )
}

export default InstallTireList
