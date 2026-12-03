import { format } from "date-fns"
import { formatNumberRu } from "@/lib/number-format"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    MANAGERS_TRIPS,
    MONITORING_TRIP_TRACK,
} from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useNavigate, useParams } from "@tanstack/react-router"
import { ArrowLeft } from "lucide-react"
import RouteMap from "./route-map"
import type { RoutePolyline } from "./types"
import type { TFunction } from "i18next"
import { useTranslation } from "react-i18next"
import type { ApiError } from "@/lib/api-error"

type TripDetail = {
    id: number
    driver_name?: string | null | undefined
    start?: string | null | undefined
    end?: string | null | undefined
    start_mileage?: number | undefined
    end_mileage?: number | undefined
    vehicle?: number | undefined
    vehicle_number?: string | null | undefined
}

export default function TripTrackPage() {
    const params = useParams({ strict: false }) as { id: string }
    const navigate = useNavigate()
    const tripId = Number(params.id)

    const polyline = useGet<RoutePolyline>(
        `${MONITORING_TRIP_TRACK}/${tripId}/track`,
        { params: { max_points: 2000 }, enabled: !Number.isNaN(tripId) },
    )

    // Reys tafsiloti (haydovchi, probeg) faqat "Meneger - Reyslar" ruxsati bilan ko'rsatiladi va so'raladi (G-81).
    const canSeeTripDetail = useHasAction([
        "manager_flights_view",
        "manager_flights_control",
    ])

    const trip = useGet<TripDetail>(`${MANAGERS_TRIPS}/${tripId}`, {
        enabled: !Number.isNaN(tripId) && canSeeTripDetail,
        options: { retry: false },
    })

    const polylineData = polyline.data

    const km = polylineData
        ? (polylineData.distance_m / 1000).toFixed(2)
        : "—"
    const totalMileage =
        trip.data?.start_mileage != null && trip.data?.end_mileage != null
            ? trip.data.end_mileage - trip.data.start_mileage
            : null

    const { t } = useTranslation()

    if (Number.isNaN(tripId) || (trip.error as ApiError | null)?.response?.status === 404) {
        return (
            <div className="flex flex-col items-center justify-center gap-4 py-20 text-muted-foreground">
                <p className="text-lg font-medium">{t("page.not_found")}</p>
                <Button variant="outline" onClick={() => navigate({ to: "/monitoring" })}>
                    <ArrowLeft size={16} className="mr-2" />
                    {t("page.back_to_list")}
                </Button>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("page.back_to_list")}
                    title={t("page.back_to_list")}
                    onClick={() => navigate({ to: "/monitoring" })}
                    icon={<ArrowLeft className="h-4 w-4" />}
                />
                <div className="flex flex-col">
                    <div className="flex items-baseline gap-2">
                        <h1 className="text-xl font-semibold">
                            {t("page.trips")}
                        </h1>
                        <span className="text-sm text-muted-foreground tabular-nums">
                            #{tripId}
                        </span>
                    </div>
                    {canSeeTripDetail && (
                        <p className="text-xs text-muted-foreground">
                            {trip.data?.driver_name ?? "—"}
                            {trip.data?.start
                                ? ` · ${formatDate(trip.data.start)}`
                                : ""}
                            {trip.data?.end
                                ? ` → ${formatDate(trip.data.end)}`
                                : trip.data?.start
                                ? ` → ${t("mon.trip_track.ongoing")}`
                                : ""}
                        </p>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_340px]">
                <Card className="overflow-hidden">
                    <CardContent className="p-0">
                        <RouteMap
                            height="calc(100vh - 200px)"
                            points={polylineData?.points}
                            bbox={polylineData?.bbox ?? null}
                            gradient
                        />
                    </CardContent>
                </Card>

                <div className="flex flex-col gap-3">
                    <Card>
                        <CardHeader className="py-3">
                            <CardTitle className="text-sm font-semibold">
                                {t("table.distance_km")}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-3xl font-semibold tabular-nums">
                                    {km}
                                </span>
                                <span className="text-sm text-muted-foreground">
                                    {t("mon.units.km")}
                                </span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="py-3">
                            <CardTitle className="text-sm font-semibold">
                                {t("page.details")}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-2 pt-0">
                            {canSeeTripDetail && (
                                <>
                                    <Row
                                        label={t("form.driver")}
                                        value={trip.data?.driver_name ?? "—"}
                                    />
                                    <Row
                                        label={t("form.truck")}
                                        value={trip.data?.vehicle_number ?? "—"}
                                    />
                                </>
                            )}
                            <Row
                                label={t("table.start_time")}
                                value={formatStamp(polylineData?.first_at)}
                            />
                            <Row
                                label={t("table.end_time")}
                                value={formatStamp(polylineData?.last_at)}
                            />
                            <Row
                                label={t("table.points")}
                                value={formatNumberRu(polylineData?.count ?? 0, 0)}
                            />
                            <Row
                                label={t("table.duration")}
                                value={formatDuration(
                                    polylineData?.first_at ?? null,
                                    polylineData?.last_at ?? null,
                                    t,
                                )}
                            />
                            {canSeeTripDetail && totalMileage != null && (
                                <Row
                                    label={t("table.mileage_km")}
                                    value={`${totalMileage}`}
                                />
                            )}
                            {canSeeTripDetail && trip.data?.start_mileage != null && (
                                <Row
                                    label={t("table.start_mileage")}
                                    value={`${trip.data.start_mileage}`}
                                />
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between gap-3 border-b py-1.5 last:border-b-0">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className="truncate text-sm font-medium tabular-nums">
                {value}
            </span>
        </div>
    )
}

function formatDate(raw: string | null | undefined): string {
    if (!raw) return "—"
    const d = new Date(raw)
    if (Number.isNaN(d.getTime())) return raw
    return format(d, "dd/MM/yyyy")
}

function formatStamp(raw: string | null | undefined): string {
    if (!raw) return "—"
    const d = new Date(raw)
    if (Number.isNaN(d.getTime())) return raw
    return format(d, "dd/MM HH:mm")
}

function formatDuration(from: string | null, to: string | null, t: TFunction): string {
    if (!from || !to) return "—"
    const a = new Date(from).getTime()
    const b = new Date(to).getTime()
    if (Number.isNaN(a) || Number.isNaN(b)) return "—"
    const seconds = Math.max(0, Math.floor((b - a) / 1000))
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    if (h === 0) return t("mon.duration.m_short", { m })
    return t("mon.duration.hm_short", { h, m })
}
