import {
    MONITORING_STATUS_GPS_TIMELINE,
    MONITORING_STATUS_ROWS,
    MONITORING_STATUS_TIMELINE,
} from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useEffect, useMemo } from "react"
import { LIVE_REFRESH_MS } from "./monitoring-model"
import { type ApiStatusSegment, type ApiVehicleRow, ROW_KIND_STATUS } from "./status/data"
import type { useMonitoringData } from "./use-monitoring-data"

type MonitoringHistory = ReturnType<typeof useMonitoringData>["history"]

export function useReplayStatuses(selectedTracker: { vehicle?: number | null | undefined } | null, history: MonitoringHistory) {
    const replayTimeline = useGet<ApiStatusSegment[]>(MONITORING_STATUS_TIMELINE, {
        params: {
            vehicle: selectedTracker?.vehicle ?? undefined,
            from_date: history.range?.from,
            to_date: history.range?.to,
        },
        enabled: selectedTracker?.vehicle != null && !!history.range,
        options: {
            refetchInterval: history.live ? LIVE_REFRESH_MS : false,
            refetchIntervalInBackground: false,
        },
    })
    const replayGpsTimeline = useGet<ApiStatusSegment[]>(MONITORING_STATUS_GPS_TIMELINE, {
        params: {
            vehicle: selectedTracker?.vehicle ?? undefined,
            from_date: history.range?.from,
            to_date: history.range?.to,
        },
        enabled: selectedTracker?.vehicle != null && !!history.range,
        options: {
            refetchInterval: history.live ? LIVE_REFRESH_MS : false,
            refetchIntervalInBackground: false,
        },
    })
    const replayRows = useGet<ApiVehicleRow[]>(MONITORING_STATUS_ROWS, {
        params: {
            vehicle: selectedTracker?.vehicle ?? undefined,
            from_date: history.range?.from,
            to_date: history.range?.to,
        },
        enabled: selectedTracker?.vehicle != null && !!history.range,
        options: {
            refetchInterval: history.live ? LIVE_REFRESH_MS : false,
            refetchIntervalInBackground: false,
        },
    })
    const replaySegments = replayGpsTimeline.data?.length
        ? replayGpsTimeline.data
        : replayTimeline.data
    const rowStatuses = useMemo(
        () =>
            (replayRows.data ?? []).flatMap((row, i) => {
                const common = {
                    order: row.order_id,
                    from: row.from_place,
                    to: row.to_place,
                    routeKm: row.km,
                    fuel: row.fuel,
                    kind: row.kind,
                    externalId: row.external_id,
                    rowKey: row.order_id != null ? `o${row.order_id}` : `${row.kind}:${row.start}:${i}`,
                }
                if (row.kind === "reys" && row.stages.length) {
                    return row.stages.map((stage) => ({
                        ...common,
                        status: stage.status,
                        start: Date.parse(stage.start),
                        end: Date.parse(stage.end),
                    }))
                }
                return [{
                    ...common,
                    status: row.kind === "reys" ? 6 : ROW_KIND_STATUS[row.kind],
                    start: Date.parse(row.start),
                    end: Date.parse(row.end),
                }]
            }),
        [replayRows.data],
    )
    const legacyStatuses = useMemo(
        () =>
            (replaySegments ?? []).map((s) => ({
                status: s.status,
                start: Date.parse(s.start),
                end: Date.parse(s.end),
                order: (s as { order_id?: number | null | undefined }).order_id ?? null,
                from: (s as { from_place?: string | null | undefined }).from_place ?? null,
                to: (s as { to_place?: string | null | undefined }).to_place ?? null,
                routeKm: (s as { route_km?: number | null | undefined }).route_km ?? null,
            })),
        [replaySegments],
    )
    const replayStatuses = replayRows.data ? rowStatuses : legacyStatuses
    const setHistoryStatuses = history.setStatusSegments
    useEffect(() => {
        setHistoryStatuses(replayStatuses)
    }, [replayStatuses, setHistoryStatuses])
    return replayStatuses
}
