import { cn } from "@/lib/utils"
import "maplibre-gl/dist/maplibre-gl.css"
import { useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import Map, { type MapRef, NavigationControl } from "react-map-gl/maplibre"
import GoogleRouteMap from "./google-route-map"
import { RouteLayers, fitToSelection, localizeMapLabels, PickedPopup, buildSegmentFeatures, buildAreaFeatures, buildArrowFeatures, buildPolylineFeature } from "./route-map-layers"
import { RouteMapMarkers } from "./route-map-markers"
import { clusterBounds, copyCoords, useLongPress, usePickedDismiss, type Picked } from "./route-map-hooks"
import { type MarkerCluster, SPREAD_ZOOM, clusterMarkers } from "./marker-clusters"
import { MAP_STYLE_URL, MAP_PROVIDER, DEFAULT_CENTER, RouteHover, nearestPoint, RouteMapProps, MAPLIBRE_TILE, addArrowImage } from "./route-map-utils"

export { AREA_COLOR, nearestPoint } from "./route-map-utils"
export type { MapPoint, ColoredSegment, RouteHover, LiveMarker, MapPoi, RouteMapProps, MapBounds } from "./route-map-utils"
export default function RouteMap(props: RouteMapProps) {
    return MAP_PROVIDER === "google" ? (
        <GoogleRouteMap {...props} />
    ) : (
        <MapLibreRouteMap {...props} />
    )
}

function MapLibreRouteMap({
    points,
    bbox,
    markers,
    height = "100%",
    className,
    gradient = false,
    lineColor,
    segments,
    pois,
    areas,
    arrows,
    onBoundsChange,
}: RouteMapProps) {
    const { t } = useTranslation()
    const mapRef = useRef<MapRef | null>(null)
    const [zoom, setZoom] = useState(11)
    const [picked, setPicked] = useState<Picked | null>(null)
    const { cancelPress, startPress } = useLongPress(setPicked)
    usePickedDismiss(picked, setPicked)
    const pickedText = picked ? `${picked.lat.toFixed(6)}, ${picked.lng.toFixed(6)}` : ""
    const copyPicked = () => copyCoords(pickedText, t)
    const clustered = useMemo(() => clusterMarkers(markers ?? [], zoom, MAPLIBRE_TILE), [markers, zoom])

    const zoomToCluster = (cluster: MarkerCluster) => {
        const map = mapRef.current
        if (!map) return
        map.fitBounds(clusterBounds(cluster), { padding: 96, duration: 600, maxZoom: SPREAD_ZOOM })
    }

    const reportBounds = () => {
        const map = mapRef.current
        if (!map || !onBoundsChange) return
        const b = map.getBounds()
        onBoundsChange({ north: b.getNorth(), south: b.getSouth(), east: b.getEast(), west: b.getWest() })
    }

    const [hover, setHover] = useState<RouteHover | null>(null)
    const validSegments = useMemo(
        () => (segments ?? []).filter((s) => s.points.length >= 2),
        [segments],
    )

    const segmentFeatures = useMemo(() => buildSegmentFeatures(validSegments), [validSegments])
    const areaFeatures = useMemo(() => buildAreaFeatures(areas), [areas])
    const arrowFeatures = useMemo(() => buildArrowFeatures(arrows, validSegments, points), [arrows, validSegments, points])
    const polylineFeature = useMemo(() => buildPolylineFeature(points), [points])

    // Only re-fit when the *set* of things to frame changes (a new bbox, or a
    // different roster/selection of markers). Live tracking refreshes marker
    // coordinates on every tick — refitting on those would constantly yank the
    // user's pan/zoom, so coordinate-only updates intentionally don't re-fit.
    const fitSignature = useMemo(() => {
        if (bbox && bbox.length === 4) return `bbox:${bbox.join(",")}`
        if (markers && markers.length > 0)
            return `markers:${markers.map((m) => m.id).join(",")}`
        return null
    }, [bbox, markers])

    useEffect(() => {
        const map = mapRef.current
        if (!map || !fitSignature) return
        fitToSelection(map, bbox, markers)
        // fitSignature collapses bbox/markers into a stable key; refitting only
        // when it changes is the intended behavior.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fitSignature])

    return (
        <div
            className={cn(
                "relative overflow-hidden bg-slate-100 dark:bg-slate-950",
                className,
            )}
            style={{ height }}
        >
            <Map
                ref={mapRef}
                initialViewState={{
                    latitude: DEFAULT_CENTER.lat,
                    longitude: DEFAULT_CENTER.lng,
                    zoom: 11,
                }}
                mapStyle={MAP_STYLE_URL}
                style={{ width: "100%", height: "100%" }}
                interactiveLayerIds={segmentFeatures ? ["route-seg-hit"] : []}
                cursor={(hover ? "pointer" : undefined) as string}
                onMouseMove={(e) => {
                    const feature = e.features?.[0]
                    const segment = feature ? validSegments[feature.properties?.idx] : undefined
                    setHover(segment ? nearestPoint(segment, e.lngLat.lng, e.lngLat.lat) : null)
                }}
                onMouseLeave={() => {
                    setHover(null)
                    cancelPress()
                }}
                onMouseDown={startPress}
                onMouseUp={cancelPress}
                onTouchStart={startPress}
                onTouchEnd={cancelPress}
                onTouchCancel={cancelPress}
                onDragStart={cancelPress}
                onZoomStart={cancelPress}
                onContextMenu={(e) => {
                    e.preventDefault()
                    cancelPress()
                    setPicked({ lat: e.lngLat.lat, lng: e.lngLat.lng })
                }}
                onZoomEnd={(e) => setZoom(e.viewState.zoom)}
                onMoveEnd={reportBounds}
                onLoad={(e) => {
                    const map = e.target
                    addArrowImage(map)
                    setZoom(map.getZoom())
                    localizeMapLabels(map)
                }}
            >
                <NavigationControl
                    position="bottom-right"
                    showCompass={false}
                />

                <RouteLayers
                    areaFeatures={areaFeatures}
                    segmentFeatures={segmentFeatures}
                    polylineFeature={polylineFeature}
                    arrowFeatures={arrowFeatures}
                    gradient={gradient}
                    lineColor={lineColor}
                />

                <RouteMapMarkers points={points} clustered={clustered} hover={hover} pois={pois} onZoomCluster={zoomToCluster} />

                {picked && (
                    <PickedPopup picked={picked} pickedText={pickedText} onClose={() => setPicked(null)} onCopy={copyPicked} />
                )}
            </Map>

            {/* edge vignette — subtle dark fade for a 'screen' feel */}
            <div className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_at_center,transparent_55%,rgba(8,14,28,0.18)_100%)] mix-blend-multiply dark:[background:radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.45)_100%)]" />
        </div>
    )
}
