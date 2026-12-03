import { OverlayView } from "@react-google-maps/api"
import { useTranslation } from "react-i18next"
import { ClusterMarker, DriverMarker, EndpointDot, PoiMarker, SpeedTooltip } from "./map-markers"
import { type MarkerCluster, SPREAD_ZOOM, type clusterMarkers, separatesAt } from "./marker-clusters"
import { type MapPoint, type RouteHover, type RouteMapProps } from "./route-map"
import { MovingPin, Pin, aboveTheLine } from "./google-route-map-parts"

type PinsProps = Pick<RouteMapProps, "pois"> & {
    map: google.maps.Map | null
    hover: RouteHover | null
    startPoint?: MapPoint | null | undefined
    endPoint?: MapPoint | null | undefined
    clustered: ReturnType<typeof clusterMarkers>
}

export function MapPins({ map, hover, startPoint, endPoint, clustered, pois }: PinsProps) {
    const { t } = useTranslation()

    const zoomToCluster = (cluster: MarkerCluster) => {
        if (!map) return
        const bounds = new google.maps.LatLngBounds()
        cluster.members.forEach((m) => bounds.extend({ lat: m.lat, lng: m.lng }))
        map.fitBounds(bounds, 96)
        google.maps.event.addListenerOnce(map, "idle", () => {
            if ((map.getZoom() ?? 0) > SPREAD_ZOOM) map.setZoom(SPREAD_ZOOM)
        })
    }

    return (
        <>
            {hover && (
                <Pin lat={hover.lat} lng={hover.lng} pane={OverlayView.FLOAT_PANE} offset={aboveTheLine}>
                    <SpeedTooltip speed={hover.speed} time={hover.time} />
                </Pin>
            )}

            {startPoint && (
                <Pin lat={startPoint[1]} lng={startPoint[0]}>
                    <EndpointDot variant="start" label={t("actions.start")} />
                </Pin>
            )}
            {endPoint && (
                <Pin lat={endPoint[1]} lng={endPoint[0]}>
                    <EndpointDot variant="end" label={t("actions.finish")} />
                </Pin>
            )}

            {clustered.clusters.map((c) => (
                <Pin key={`cluster-${c.id}`} lat={c.lat} lng={c.lng}>
                    <ClusterMarker
                        cluster={c}
                        spread={separatesAt(c.members, SPREAD_ZOOM)}
                        onZoom={() => zoomToCluster(c)}
                    />
                </Pin>
            ))}

            {clustered.singles.map((m) =>
                m.id === "replay" ? (
                    <MovingPin key={m.id} map={map} lat={m.lat} lng={m.lng}>
                        <DriverMarker marker={m} />
                    </MovingPin>
                ) : (
                    <Pin key={m.id} lat={m.lat} lng={m.lng}>
                        <DriverMarker marker={m} />
                    </Pin>
                ),
            )}

            {pois?.map((p) => (
                <Pin key={p.id} lat={p.lat} lng={p.lng} pane={OverlayView.FLOAT_PANE}>
                    <PoiMarker poi={p} />
                </Pin>
            ))}
        </>
    )
}
