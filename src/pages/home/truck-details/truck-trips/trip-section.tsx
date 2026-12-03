import { DataTable } from "@/components/ui/datatable"
import type { ColumnDef } from "@tanstack/react-table"
import { useTranslation } from "react-i18next"
import type { TripRow } from "./cols"
import { isUnpriced, type BuiltTrip } from "./build-trips"

export const TripSection = ({
    trip,
    index,
    columns,
}: {
    trip: BuiltTrip
    index: number
    columns: ColumnDef<TripRow>[]
}) => {
    const { t } = useTranslation()
    return (
        <div>
            <h3 className="text-left text-sm font-semibold text-muted-foreground mb-2">
                {index + 1}. {t("page.turnover_detail")} ({trip.minDate || trip.start || "—"} —{" "}
                {trip.maxDate || trip.end || t("status.on_road")})
                {trip.orderCount === 0 && trip.hiddenOrderCount > 0 && (
                    <span className="ml-2 font-normal opacity-70">
                        · {trip.hiddenOrderCount} {t("status.archived")}
                    </span>
                )}
            </h3>
            <DataTable
                columns={columns}
                data={trip.rows}
                viewAll
                rowColor={(row: TripRow) =>
                    row.is_summary ? "!bg-slate-200 dark:!bg-slate-700 hover:!bg-slate-200 dark:hover:!bg-slate-700 [&>td]:!py-1 [&>td]:!h-6"
                    : isUnpriced(row) ? "!bg-amber-100 dark:!bg-amber-900/40 hover:!bg-amber-100 dark:hover:!bg-amber-900/40"
                    : ""}
            />
        </div>
    )
}
