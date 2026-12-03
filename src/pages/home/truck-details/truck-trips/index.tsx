import { DataTable } from "@/components/ui/datatable"
import { OWNER_TRIP_DAILY_STATISTIC } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useParams, useSearch } from "@tanstack/react-router"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useOrderCols, type TripDailyStatisticType } from "./cols"
import ExpenseDialog from "./expense-dialog"
import { type UrlSearch } from "@/lib/router-search"
import { buildTrips } from "./build-trips"
import { TripSection } from "./trip-section"

const VehicleTrips = () => {
    const { t } = useTranslation()
    const params = useParams({ strict: false })
    const search = useSearch({ strict: false }) as UrlSearch
    const [expenseTrip, setExpenseTrip] = useState<{ id: number; total: number | null } | null>(null)

    const { data, isLoading } = useGet<TripDailyStatisticType[]>(OWNER_TRIP_DAILY_STATISTIC, {
        params: {
            vehicle_id: params.id,
            from_date: search?.from_date,
            to_date: search?.to_date,
        },
    })

    const columns = useOrderCols({
        onExpenseClick: (tripId, totalExpense) =>
            setExpenseTrip({ id: tripId, total: totalExpense ?? null }),
    })

    const trips = buildTrips(data, t)

    if (isLoading) {
        return (
            <div className="mt-4">
                <DataTable loading columns={columns} data={[]} viewAll />
            </div>
        )
    }

    return (
        <div className="space-y-6 mt-4">
            {trips.map((trip, index) => (
                <TripSection key={trip.id} trip={trip} index={index} columns={columns} />
            ))}
            {!isLoading && trips.length === 0 && (
                <p className="text-center text-muted-foreground py-8">{t("page.not_found")}</p>
            )}

            <ExpenseDialog
                tripId={expenseTrip?.id ?? null}
                totalExpense={expenseTrip?.total ?? null}
                open={expenseTrip !== null}
                onClose={() => setExpenseTrip(null)}
            />
        </div>
    )
}

export default VehicleTrips
