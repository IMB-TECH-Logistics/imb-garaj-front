import { cn } from "@/lib/utils"
import { GoogleMap, useJsApiLoader } from "@react-google-maps/api"
import { useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { MapModeSwitch, RouteOverlays } from "./google-route-overlays"
import { useFitMap, useRefitOnShow } from "./google-route-map-hooks"
import { MapPins } from "./google-route-map-pins"
import { clusterMarkers } from "./marker-clusters"
import { type RouteHover, type RouteMapProps } from "./route-map"
import { API_KEY, DEFAULT_CENTER, CONTAINER_STYLE, MapMode, MAP_MODE_KEY, DARK_STYLE, readMapMode, MAP_OPTIONS, toLatLng } from "./google-route-map-parts"

export default function GoogleRouteMap({
    points,
    bbox,
    markers,
    height = "100%",
    className,
    lineColor,
    segments,
    pois,
    areas,
    arrows,
    onBoundsChange,
}: RouteMapProps) {
    const { t } = useTranslation()
    const { isLoaded, loadError } = useJsApiLoader({
        id: "google-map-script",
        googleMapsApiKey: API_KEY,
        language: "uz",
        region: "UZ",
    })
    const [map, setMap] = useState<google.maps.Map | null>(null)
    const [hover, setHover] = useState<RouteHover | null>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const [fitting, setFitting] = useState(false)
    const [zoom, setZoom] = useState(11)
    const [mapMode, setMapMode] = useState<MapMode>(readMapMode)
    const changeMapMode = (next: MapMode) => {
        setMapMode(next)
        try {
            localStorage.setItem(MAP_MODE_KEY, next)
        } catch {
            return
        }
    }

    const clustered = useMemo(() => clusterMarkers(markers ?? [], zoom), [markers, zoom])

    const refitTick = useRefitOnShow(containerRef)

    const validSegments = (segments ?? []).filter((s) => s.points.length >= 2)
    const arrowPath = !arrows
        ? []
        : validSegments.length > 0
        ? validSegments.flatMap((s) => s.points.map(toLatLng))
        : (points ?? []).map(toLatLng)
    const startPoint = points && points.length > 0 ? points[0] : null
    const endPoint =
        points && points.length > 1 ? points[points.length - 1] : null

    const fitSignature = useMemo(() => {
        if (bbox && bbox.length === 4) return `bbox:${bbox.join(",")}`
        if (markers && markers.length > 0)
            return `markers:${markers.map((m) => m.id).join(",")}`
        return null
    }, [bbox, markers])

    useFitMap({ map, bbox, markers, fitSignature, refitTick, setFitting })

    return (
        <div
            ref={containerRef}
            className={cn(
                "relative overflow-hidden bg-slate-100 dark:bg-slate-950",
                className,
            )}
            style={{ height }}
        >
            {isLoaded && <MapModeSwitch mapMode={mapMode} onChange={changeMapMode} />}
            {loadError && (
                <div className="grid h-full place-items-center text-sm text-muted-foreground">
                    {t("mon.map_load_failed")}
                </div>
            )}
            {isLoaded && (
                <GoogleMap
                    mapContainerStyle={CONTAINER_STYLE}
                    center={DEFAULT_CENTER}
                    zoom={11}
                    options={mapMode === "dark" ? { ...MAP_OPTIONS, styles: DARK_STYLE } : { ...MAP_OPTIONS, styles: null }}
                    mapTypeId={mapMode === "dark" ? "roadmap" : mapMode}
                    onLoad={setMap}
                    onZoomChanged={() => {
                        const next = map?.getZoom()
                        if (next != null) setZoom(next)
                    }}
                    onUnmount={() => setMap(null)}
                    onIdle={() => {
                        const box = map?.getBounds()
                        if (!box || !onBoundsChange) return
                        const ne = box.getNorthEast()
                        const sw = box.getSouthWest()
                        onBoundsChange({ north: ne.lat(), east: ne.lng(), south: sw.lat(), west: sw.lng() })
                    }}
                >
                    <RouteOverlays
                        areas={areas}
                        fitting={fitting}
                        validSegments={validSegments}
                        points={points}
                        lineColor={lineColor}
                        arrowPath={arrowPath}
                        setHover={setHover}
                    />

                    <MapPins map={map} hover={hover} startPoint={startPoint} endPoint={endPoint} clustered={clustered} pois={pois} />
                </GoogleMap>
            )}
        </div>
    )
}
