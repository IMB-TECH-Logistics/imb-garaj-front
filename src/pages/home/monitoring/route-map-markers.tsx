import { useTranslation } from "react-i18next"
import { Marker } from "react-map-gl/maplibre"
import { ClusterMarker, DriverMarker, EndpointDot, PoiMarker, SpeedTooltip } from "./map-markers"
import { type MarkerCluster, SPREAD_ZOOM, separatesAt } from "./marker-clusters"
import { MAPLIBRE_TILE, type LiveMarker, type MapPoi, type MapPoint, type RouteHover } from "./route-map-utils"

type Props = {
    points: MapPoint[] | undefined
    clustered: { clusters: MarkerCluster[]; singles: LiveMarker[] }
    hover: RouteHover | null
    pois: MapPoi[] | undefined
    onZoomCluster: (cluster: MarkerCluster) => void
}

export function RouteMapMarkers({ points, clustered, hover, pois, onZoomCluster }: Props) {
    const { t } = useTranslation()
    const startPoint = points && points.length > 0 ? points[0] : null
    const endPoint = points && points.length > 1 ? points[points.length - 1] : null
    return (
        <>
            {startPoint && (
                <Marker latitude={startPoint[1]} longitude={startPoint[0]} anchor="center">
                    <EndpointDot variant="start" label={t("actions.start")} />
                </Marker>
            )}
            {endPoint && (
                <Marker latitude={endPoint[1]} longitude={endPoint[0]} anchor="center">
                    <EndpointDot variant="end" label={t("actions.finish")} />
                </Marker>
            )}

            {clustered.clusters.map((c) => (
                <Marker key={`cluster-${c.id}`} latitude={c.lat} longitude={c.lng} anchor="center">
                    <ClusterMarker
                        cluster={c}
                        spread={separatesAt(c.members, SPREAD_ZOOM, MAPLIBRE_TILE)}
                        onZoom={() => onZoomCluster(c)}
                    />
                </Marker>
            ))}

            {clustered.singles.map((m) => (
                <Marker
                    key={m.id}
                    latitude={m.lat}
                    longitude={m.lng}
                    anchor="center"
                    onClick={(e) => {
                        e.originalEvent.stopPropagation()
                        m.onClick?.()
                    }}
                >
                    <DriverMarker marker={m} />
                </Marker>
            ))}

            {hover && (
                <Marker latitude={hover.lat} longitude={hover.lng} anchor="bottom" offset={[0, -10]}>
                    <SpeedTooltip speed={hover.speed} time={hover.time} />
                </Marker>
            )}

            {pois?.map((p) => (
                <Marker key={p.id} latitude={p.lat} longitude={p.lng} anchor="center">
                    <PoiMarker poi={p} />
                </Marker>
            ))}
        </>
    )
}
