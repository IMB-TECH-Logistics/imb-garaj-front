import { cn } from "@/lib/utils"
import { PolygonF, PolylineF } from "@react-google-maps/api"
import { useTranslation } from "react-i18next"
import { AREA_COLOR, type ColoredSegment, type MapPoint, type RouteHover, nearestPoint } from "./route-map"
import { MAP_MODES, type MapMode, ROUTE_COLOR, toLatLng } from "./google-route-map-parts"

export function MapModeSwitch({ mapMode, onChange }: { mapMode: MapMode; onChange: (next: MapMode) => void }) {
    const { t } = useTranslation()
    return (
            <div className="absolute bottom-7 left-2 z-[500] flex items-center gap-0.5 rounded-lg border bg-background/95 p-0.5 shadow-md backdrop-blur">
                {MAP_MODES.map((m) => (
                    <button
                        key={m.value}
                        type="button"
                        onClick={() => onChange(m.value)}
                        className={cn(
                            "h-7 rounded-md px-2.5 text-xs font-medium transition",
                            mapMode === m.value
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "text-muted-foreground hover:bg-accent hover:text-foreground",
                        )}
                    >
                        {t(m.labelKey)}
                    </button>
                ))}
            </div>
    )
}

type OverlaysProps = {
    areas?: MapPoint[][] | undefined
    fitting: boolean
    validSegments: ColoredSegment[]
    points?: MapPoint[] | undefined
    lineColor?: string | undefined
    arrowPath: google.maps.LatLngLiteral[]
    setHover: (hover: RouteHover | null) => void
}

export function RouteOverlays({ areas, fitting, validSegments, points, lineColor, arrowPath, setHover }: OverlaysProps) {
    return (
        <>
                {areas?.map((a, i) => (
                    <PolygonF
                        key={`area-${i}`}
                        paths={a.map(toLatLng)}
                        options={{
                            strokeColor: AREA_COLOR,
                            strokeOpacity: 1,
                            strokeWeight: 2.5,
                            fillColor: AREA_COLOR,
                            fillOpacity: 0.22,
                            clickable: false,
                        }}
                    />
                ))}

                {fitting
                    ? null
                    : validSegments.length > 0
                    ? validSegments.map((s, i) => (
                          <PolylineF
                              key={i}
                              path={s.points.map(toLatLng)}
                              options={{
                                  strokeColor: s.color,
                                  strokeOpacity: s.opacity ?? 1,
                                  strokeWeight: 4,
                              }}
                          />
                      ))
                    : points &&
                      points.length >= 2 && (
                          <PolylineF
                              path={points.map(toLatLng)}
                              options={{
                                  strokeColor: lineColor ?? ROUTE_COLOR,
                                  strokeWeight: 4,
                              }}
                          />
                      )}

                {!fitting && arrowPath.length >= 2 && (
                    <PolylineF
                        key={`arrows-${arrowPath.length}`}
                        path={arrowPath}
                        options={{
                            strokeOpacity: 0,
                            clickable: false,
                            zIndex: 5,
                            icons: ["#111827", "#ffffff"].map((color, i) => ({
                                icon: {
                                    path: "M 0,4 L 0,-3.5 M -2,-1.2 L 0,-3.8 L 2,-1.2",
                                    scale: 1.7,
                                    strokeColor: color,
                                    strokeOpacity: 1,
                                    strokeWeight: i === 0 ? 4 : 1.6,
                                },
                                offset: "40px",
                                repeat: "90px",
                            })),
                        }}
                    />
                )}

                {validSegments.map(
                    (s, i) =>
                        s.speeds && (
                            <PolylineF
                                key={`hit-${i}`}
                                path={s.points.map(toLatLng)}
                                options={{
                                    strokeOpacity: 0,
                                    strokeWeight: 16,
                                    zIndex: 10,
                                }}
                                onMouseMove={(e) => {
                                    const at = e.latLng
                                    if (at) setHover(nearestPoint(s, at.lng(), at.lat()))
                                }}
                                onMouseOut={() => setHover(null)}
                            />
                        ),
                )}
        </>
    )
}
