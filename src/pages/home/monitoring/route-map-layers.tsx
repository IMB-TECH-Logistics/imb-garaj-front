import { useTranslation } from "react-i18next"
import { Layer, type MapRef, Popup, Source } from "react-map-gl/maplibre"
import type { Map as MapLibreMap } from "maplibre-gl"
import { ARROW_IMAGE, AREA_COLOR, LOCALIZED_TEXT_FIELD, type ColoredSegment, type LiveMarker, type MapPoint, type RouteMapProps } from "./route-map-utils"

export function buildSegmentFeatures(valid: ColoredSegment[]) {
    if (valid.length === 0) return null
    return {
        type: "FeatureCollection" as const,
        features: valid.map((s, idx) => ({
            type: "Feature" as const,
            properties: { color: s.color, idx },
            geometry: {
                type: "LineString" as const,
                coordinates: s.points,
            },
        })),
    }
}

export function buildAreaFeatures(areas: MapPoint[][] | undefined) {
    const valid = (areas ?? []).filter((a) => a.length >= 3)
    if (valid.length === 0) return null
    return {
        type: "FeatureCollection" as const,
        features: valid.map((a) => ({
            type: "Feature" as const,
            properties: {},
            geometry: {
                type: "Polygon" as const,
                coordinates: [[...a, a[0]!]],
            },
        })),
    }
}

export function buildArrowFeatures(arrows: boolean | undefined, validSegments: ColoredSegment[], points: MapPoint[] | undefined) {
    if (!arrows) return null
    const lines = validSegments.length > 0 ? validSegments.map((seg) => seg.points) : points && points.length >= 2 ? [points] : []
    if (lines.length === 0) return null
    return {
        type: "FeatureCollection" as const,
        features: lines.map((coordinates) => ({
            type: "Feature" as const,
            properties: {},
            geometry: { type: "LineString" as const, coordinates },
        })),
    }
}

export function buildPolylineFeature(points: MapPoint[] | undefined) {
    if (!points || points.length < 2) return null
    return {
        type: "Feature" as const,
        properties: {},
        geometry: {
            type: "LineString" as const,
            coordinates: points,
        },
    }
}

type LayersProps = {
    areaFeatures: ReturnType<typeof buildAreaFeatures>
    segmentFeatures: ReturnType<typeof buildSegmentFeatures>
    polylineFeature: ReturnType<typeof buildPolylineFeature>
    arrowFeatures: ReturnType<typeof buildArrowFeatures>
    gradient: boolean
    lineColor?: string | undefined
}

export function RouteLayers({ areaFeatures, segmentFeatures, polylineFeature, arrowFeatures, gradient, lineColor }: LayersProps) {
    return (
        <>
                {areaFeatures && (
                    <Source key="areas" id="areas" type="geojson" data={areaFeatures}>
                        <Layer
                            id="areas-fill"
                            type="fill"
                            paint={{ "fill-color": AREA_COLOR, "fill-opacity": 0.22 }}
                        />
                        <Layer
                            id="areas-line"
                            type="line"
                            paint={{ "line-color": AREA_COLOR, "line-width": 2.5 }}
                            layout={{ "line-join": "round" }}
                        />
                    </Source>
                )}

                {segmentFeatures ? (
                    <Source
                        key="route-segments"
                        id="route-segments"
                        type="geojson"
                        data={segmentFeatures}
                    >
                        <Layer
                            id="route-seg-casing"
                            type="line"
                            paint={{
                                "line-color": "#0b1220",
                                "line-width": 8,
                                "line-opacity": 0.45,
                            }}
                            layout={{
                                "line-cap": "round",
                                "line-join": "round",
                            }}
                        />
                        <Layer
                            id="route-seg-stroke"
                            type="line"
                            paint={{
                                "line-color": ["get", "color"],
                                "line-width": 4,
                            }}
                            layout={{
                                "line-cap": "round",
                                "line-join": "round",
                            }}
                        />
                        <Layer
                            id="route-seg-hit"
                            type="line"
                            paint={{
                                "line-color": "#000000",
                                "line-width": 16,
                                "line-opacity": 0,
                            }}
                        />
                    </Source>
                ) : polylineFeature ? (
                    <Source
                        key="route-line"
                        id="route-line"
                        type="geojson"
                        data={polylineFeature}
                        lineMetrics={gradient && !lineColor}
                    >
                        <Layer
                            id="route-line-casing"
                            type="line"
                            paint={{
                                "line-color": "#0b1220",
                                "line-width": 8,
                                "line-opacity": 0.45,
                            }}
                            layout={{
                                "line-cap": "round",
                                "line-join": "round",
                            }}
                        />
                        <Layer
                            id="route-line-stroke"
                            type="line"
                            paint={
                                lineColor
                                    ? {
                                          "line-color": lineColor,
                                          "line-width": 4,
                                      }
                                    : gradient
                                    ? {
                                          "line-color": "#10b981",
                                          "line-width": 4,
                                          "line-gradient": [
                                              "interpolate",
                                              ["linear"],
                                              ["line-progress"],
                                              0,
                                              "#22d3ee",
                                              0.5,
                                              "#10b981",
                                              1,
                                              "#f43f5e",
                                          ],
                                      }
                                    : {
                                          "line-color": "#10b981",
                                          "line-width": 4,
                                      }
                            }
                            layout={{
                                "line-cap": "round",
                                "line-join": "round",
                            }}
                        />
                    </Source>
                ) : null}

                {arrowFeatures && (
                    <Source key="route-arrows" id="route-arrows" type="geojson" data={arrowFeatures}>
                        <Layer
                            id="route-arrows-layer"
                            type="symbol"
                            layout={{
                                "symbol-placement": "line",
                                "symbol-spacing": 90,
                                "icon-image": ARROW_IMAGE,
                                "icon-size": 1,
                                "icon-allow-overlap": true,
                                "icon-ignore-placement": true,
                                "icon-rotation-alignment": "map",
                            }}
                        />
                    </Source>
                )}
        </>
    )
}

type PickedPopupProps = {
    picked: { lat: number; lng: number }
    pickedText: string
    onClose: () => void
    onCopy: () => void
}

export function PickedPopup({ picked, pickedText, onClose, onCopy }: PickedPopupProps) {
    const { t } = useTranslation()
    return (
                    <Popup
                        latitude={picked.lat}
                        longitude={picked.lng}
                        anchor="bottom"
                        closeOnClick={false}
                        onClose={onClose}
                        maxWidth="260px"
                    >
                        <div className="flex flex-col gap-1.5 pr-3 text-xs text-slate-900">
                            <span className="font-medium text-slate-500">{t("mon.picked_point")}</span>
                            <code className="select-all font-mono text-[13px]">{pickedText}</code>
                            <div className="flex gap-1.5">
                                <button
                                    type="button"
                                    className="rounded bg-slate-900 px-2 py-1 font-medium text-white hover:bg-slate-700"
                                    onClick={onCopy}
                                >
                                    {t("mon.copy_coords")}
                                </button>
                                <a
                                    href={`https://www.google.com/maps?q=${picked.lat.toFixed(6)},${picked.lng.toFixed(6)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="rounded border border-slate-300 px-2 py-1 font-medium text-slate-700 hover:bg-slate-100"
                                >
                                    Google Maps
                                </a>
                            </div>
                        </div>
                    </Popup>
    )
}

export function fitToSelection(map: MapRef, bbox: RouteMapProps["bbox"], markers: LiveMarker[] | undefined) {
    if (bbox && bbox.length === 4) {
        map.fitBounds(
            [
                [bbox[0], bbox[1]],
                [bbox[2], bbox[3]],
            ],
            { padding: 80, duration: 700, maxZoom: 14 },
        )
        return
    }
    if (markers && markers.length === 1) {
        map.flyTo({
            center: [markers[0]!.lng, markers[0]!.lat],
            zoom: 13,
            duration: 700,
        })
    } else if (markers && markers.length > 1) {
        const lngs = markers.map((m) => m.lng)
        const lats = markers.map((m) => m.lat)
        map.fitBounds(
            [
                [Math.min(...lngs), Math.min(...lats)],
                [Math.max(...lngs), Math.max(...lats)],
            ],
            { padding: 96, duration: 700, maxZoom: 12 },
        )
    }
}

export function localizeMapLabels(map: MapLibreMap) {
    const layers = map.getStyle().layers ?? []
    for (const layer of layers) {
        if (layer.type !== "symbol") continue
        const hasText = (layer.layout as { "text-field"?: unknown } | undefined)?.["text-field"]
        if (!hasText) continue
        map.setLayoutProperty(
            layer.id,
            "text-field",
            LOCALIZED_TEXT_FIELD,
        )
    }
}
