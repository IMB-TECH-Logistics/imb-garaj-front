import { formatDate } from "@/lib/format-date"
import { CalendarDays, Truck, User2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import {
    DimensionEmpty,
    DimensionListSkeleton,
    DimensionRow,
} from "./dimension-row"
import type { TripTracking } from "./types"

type Props = {
    items: TripTracking[]
    loading?: boolean | undefined
    activeId?: number | null | undefined
    onSelect?: ((trip: TripTracking) => void) | undefined
}

export default function TripList({
    items,
    loading,
    activeId,
    onSelect,
}: Props) {
    const { t } = useTranslation()
    if (loading && items.length === 0) return <DimensionListSkeleton />
    if (!loading && items.length === 0) {
        return (
            <DimensionEmpty
                title={t("mon.trip_list.empty_title")}
                hint={t("mon.trip_list.empty_hint")}
            />
        )
    }

    return (
        <ul className="flex flex-col gap-1.5">
            {items.map((trip, i) => (
                <DimensionRow
                    key={trip.id}
                    index={i}
                    active={trip.id === activeId}
                    secondsSince={trip.seconds_since}
                    onClick={() => onSelect?.(trip)}
                    primary={t("mon.trip_n", { id: trip.id })}
                    secondary={
                        <>
                            {trip.driver_name && (
                                <span className="inline-flex items-center gap-1 truncate">
                                    <User2 className="h-3 w-3 shrink-0" />
                                    <span className="truncate">
                                        {trip.driver_name}
                                    </span>
                                </span>
                            )}
                            {trip.vehicle_number && (
                                <span className="inline-flex items-center gap-1">
                                    <Truck className="h-3 w-3" />
                                    <span className="font-mono tracking-wide">
                                        {trip.vehicle_number}
                                    </span>
                                </span>
                            )}
                            {trip.start && (
                                <span className="inline-flex items-center gap-1 font-mono">
                                    <CalendarDays className="h-3 w-3" />
                                    {formatDate(trip.start)}
                                    {trip.end ? ` → ${formatDate(trip.end)}` : ""}
                                </span>
                            )}
                        </>
                    }
                />
            ))}
        </ul>
    )
}
