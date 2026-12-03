import { cn } from "@/lib/utils"
import { GoogleMap, OverlayView, useJsApiLoader } from "@react-google-maps/api"
import { useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { MapModeSwitch, RouteOverlays } from "./google-route-overlays"
import { ClusterMarker, DriverMarker, EndpointDot, PoiMarker, SpeedTooltip } from "./map-markers"
import { type MarkerCluster, SPREAD_ZOOM, clusterMarkers, separatesAt } from "./marker-clusters"
import { type RouteHover, type RouteMapProps } from "./route-map"
import { MAX_FIT_ZOOM, HIDDEN_WIDTH, REFIT_SETTLE_MS, API_KEY, DEFAULT_CENTER, CONTAINER_STYLE, MapMode, MAP_MODE_KEY, DARK_STYLE, readMapMode, MAP_OPTIONS, toLatLng, aboveTheLine, Pin, MovingPin } from "./google-route-map-parts"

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
    const [refitTick, setRefitTick] = useState(0)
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

    const zoomToCluster = (cluster: MarkerCluster) => {
        if (!map) return
        const bounds = new google.maps.LatLngBounds()
        cluster.members.forEach((m) => bounds.extend({ lat: m.lat, lng: m.lng }))
        map.fitBounds(bounds, 96)
        google.maps.event.addListenerOnce(map, "idle", () => {
            if ((map.getZoom() ?? 0) > SPREAD_ZOOM) map.setZoom(SPREAD_ZOOM)
        })
    }

    useEffect(() => {
        const node = containerRef.current
        if (!node) return
        let hidden = false
        let timer: ReturnType<typeof setTimeout> | undefined
        const observer = new ResizeObserver(([entry]) => {
            if (entry!.contentRect.width < HIDDEN_WIDTH) {
                hidden = true
                clearTimeout(timer)
                return
            }
            if (!hidden) return
            clearTimeout(timer)
            timer = setTimeout(() => {
                hidden = false
                setRefitTick((tick) => tick + 1)
            }, REFIT_SETTLE_MS)
        })
        observer.observe(node)
        return () => {
            clearTimeout(timer)
            observer.disconnect()
        }
    }, [])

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

    useEffect(() => {
        if (!map || !fitSignature) return
        if (bbox && bbox.length === 4) {
            setFitting(true)
            map.setOptions({ maxZoom: MAX_FIT_ZOOM })
            map.fitBounds(
                { west: bbox[0], south: bbox[1], east: bbox[2], north: bbox[3] },
                80,
            )
            const settle = google.maps.event.addListenerOnce(map, "idle", () => {
                map.setOptions({ maxZoom: null })
                setFitting(false)
            })
            return () => {
                settle.remove()
                map.setOptions({ maxZoom: null })
                setFitting(false)
            }
        }
        if (markers && markers.length === 1) {
            map.panTo({ lat: markers[0]!.lat, lng: markers[0]!.lng })
            map.setZoom(13)
        } else if (markers && markers.length > 1) {
            const bounds = new google.maps.LatLngBounds()
            markers.forEach((m) => bounds.extend({ lat: m.lat, lng: m.lng }))
            map.fitBounds(bounds, 96)
        }
        return undefined
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, fitSignature, refitTick])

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

                    {hover && (
                        <Pin
                            lat={hover.lat}
                            lng={hover.lng}
                            pane={OverlayView.FLOAT_PANE}
                            offset={aboveTheLine}
                        >
                            <SpeedTooltip speed={hover.speed} time={hover.time} />
                        </Pin>
                    )}

                    {startPoint && (
                        <Pin
                            lat={startPoint[1]}
                            lng={startPoint[0]}
                        >
                            <EndpointDot variant="start" label={t("actions.start")} />
                        </Pin>
                    )}
                    {endPoint && (
                        <Pin
                            lat={endPoint[1]}
                            lng={endPoint[0]}
                        >
                            <EndpointDot variant="end" label={t("actions.finish")} />
                        </Pin>
                    )}

                    {clustered.clusters.map((c) => (
                        <Pin
                            key={`cluster-${c.id}`}
                            lat={c.lat}
                            lng={c.lng}
                        >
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
                        <Pin
                            key={p.id}
                            lat={p.lat}
                            lng={p.lng}
                            pane={OverlayView.FLOAT_PANE}
                        >
                            <PoiMarker poi={p} />
                        </Pin>
                    ))}
                </GoogleMap>
            )}
        </div>
    )
}
