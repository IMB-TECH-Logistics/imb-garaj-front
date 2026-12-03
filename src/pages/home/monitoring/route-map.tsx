import { cn } from "@/lib/utils"
import "maplibre-gl/dist/maplibre-gl.css"
import { useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import Map, { type MapLayerMouseEvent, type MapLayerTouchEvent, type MapRef, Marker, NavigationControl } from "react-map-gl/maplibre"
import { toast } from "sonner"
import GoogleRouteMap from "./google-route-map"
import { RouteLayers, fitToSelection, localizeMapLabels, PickedPopup, buildSegmentFeatures, buildAreaFeatures, buildArrowFeatures, buildPolylineFeature } from "./route-map-layers"
import { ClusterMarker, DriverMarker, EndpointDot, PoiMarker, SpeedTooltip } from "./map-markers"
import { type MarkerCluster, SPREAD_ZOOM, clusterMarkers, separatesAt } from "./marker-clusters"
import { MAP_STYLE_URL, MAP_PROVIDER, LONG_PRESS_MS, DEFAULT_CENTER, RouteHover, nearestPoint, RouteMapProps, MAPLIBRE_TILE, addArrowImage } from "./route-map-utils"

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
    const [picked, setPicked] = useState<{ lat: number; lng: number } | null>(null)
    const pressTimer = useRef<number | null>(null)
    const cancelPress = () => {
        if (pressTimer.current != null) {
            window.clearTimeout(pressTimer.current)
            pressTimer.current = null
        }
    }
    const startPress = (e: MapLayerMouseEvent | MapLayerTouchEvent) => {
        cancelPress()
        const original = e.originalEvent as MouseEvent | TouchEvent
        if ("touches" in original && original.touches.length > 1) return
        if ("button" in original && original.button !== 0) return
        const { lat, lng } = e.lngLat
        pressTimer.current = window.setTimeout(() => {
            pressTimer.current = null
            setPicked({ lat, lng })
        }, LONG_PRESS_MS)
    }
    useEffect(() => cancelPress, [])
    // Tanlangan nuqta oynasi: oynadan tashqariga bosilganda yoki Esc da yopiladi.
    // Listener oyna ochilgandan keyin qo'shiladi, shu sabab uni ochgan bosish yopib yubormaydi.
    useEffect(() => {
        if (!picked) return
        const onDown = (e: PointerEvent) => {
            const target = e.target as Element | null
            if (target?.closest?.(".maplibregl-popup")) return
            setPicked(null)
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setPicked(null)
        }
        document.addEventListener("pointerdown", onDown, true)
        document.addEventListener("keydown", onKey)
        return () => {
            document.removeEventListener("pointerdown", onDown, true)
            document.removeEventListener("keydown", onKey)
        }
    }, [picked])
    const pickedText = picked ? `${picked.lat.toFixed(6)}, ${picked.lng.toFixed(6)}` : ""
    const copyPicked = () => {
        const done = () => toast.success(t("mon.coords_copied"))
        const fail = () => toast.error(t("mon.coords_copy_failed"))
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(pickedText).then(done, fail)
        } else {
            fail()
        }
    }
    const clustered = useMemo(() => clusterMarkers(markers ?? [], zoom, MAPLIBRE_TILE), [markers, zoom])

    const zoomToCluster = (cluster: MarkerCluster) => {
        const map = mapRef.current
        if (!map) return
        const lngs = cluster.members.map((m) => m.lng)
        const lats = cluster.members.map((m) => m.lat)
        map.fitBounds(
            [
                [Math.min(...lngs), Math.min(...lats)],
                [Math.max(...lngs), Math.max(...lats)],
            ],
            { padding: 96, duration: 600, maxZoom: SPREAD_ZOOM },
        )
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

    const startPoint = points && points.length > 0 ? points[0] : null
    const endPoint =
        points && points.length > 1 ? points[points.length - 1] : null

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

                {startPoint && (
                    <Marker
                        latitude={startPoint[1]}
                        longitude={startPoint[0]}
                        anchor="center"
                    >
                        <EndpointDot variant="start" label={t("actions.start")} />
                    </Marker>
                )}
                {endPoint && (
                    <Marker
                        latitude={endPoint[1]}
                        longitude={endPoint[0]}
                        anchor="center"
                    >
                        <EndpointDot variant="end" label={t("actions.finish")} />
                    </Marker>
                )}

                {clustered.clusters.map((c) => (
                    <Marker key={`cluster-${c.id}`} latitude={c.lat} longitude={c.lng} anchor="center">
                        <ClusterMarker
                            cluster={c}
                            spread={separatesAt(c.members, SPREAD_ZOOM, MAPLIBRE_TILE)}
                            onZoom={() => zoomToCluster(c)}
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

                {picked && (
                    <PickedPopup picked={picked} pickedText={pickedText} onClose={() => setPicked(null)} onCopy={copyPicked} />
                )}
            </Map>

            {/* edge vignette — subtle dark fade for a 'screen' feel */}
            <div className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_at_center,transparent_55%,rgba(8,14,28,0.18)_100%)] mix-blend-multiply dark:[background:radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.45)_100%)]" />
        </div>
    )
}