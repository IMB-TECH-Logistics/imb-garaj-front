import "maplibre-gl/dist/maplibre-gl.css"
import type { ExpressionSpecification, Map as MapLibreMap } from "maplibre-gl"

export const MAP_STYLE_URL =
    import.meta.env.VITE_MAP_STYLE_URL ||
    "https://tiles.openfreemap.org/styles/positron"

export const LOCALIZED_TEXT_FIELD: ExpressionSpecification = [
    "coalesce",
    ["get", "name:latin"],
    ["get", "name:en"],
    ["get", "name"],
]

export const MAP_PROVIDER = import.meta.env.VITE_MAP_PROVIDER

export const LONG_PRESS_MS = 600

export const DEFAULT_CENTER = { lat: 41.31115, lng: 69.27969 }

export const AREA_COLOR = "#dc2626"

export type MapPoint = [number, number] // [lng, lat]

export type ColoredSegment = {
    points: MapPoint[]
    color: string
    /** km/h at each point; enables the speed tooltip on hover. */
    speeds?: number[]
    /** epoch ms at each point, shown next to the speed. */
    times?: number[]
    opacity?: number
}

export type RouteHover = { lat: number; lng: number; speed: number; time?: number }

export function nearestPoint(segment: ColoredSegment, lng: number, lat: number): RouteHover | null {
    if (!segment.speeds) return null
    const scale = Math.cos((lat * Math.PI) / 180)
    let best = 0
    let bestDistance = Infinity
    segment.points.forEach(([pLng, pLat], i) => {
        const d = ((pLng - lng) * scale) ** 2 + (pLat - lat) ** 2
        if (d < bestDistance) {
            bestDistance = d
            best = i
        }
    })
    const [pLng, pLat] = segment.points[best]!
    return { lat: pLat, lng: pLng, speed: segment.speeds[best]!, time: segment.times?.[best] }
}

export type LiveMarker = {
    id: string | number
    lat: number
    lng: number
    label: string
    sub?: string
    stale?: boolean
    selected?: boolean
    icon?: "truck"
    tone?: "loaded" | "empty" | "jobless" | "garage" | "repair"
    russia?: boolean
    course?: number | null
    onClick?: () => void
}

export type MapPoi = {
    id: string | number
    lat: number
    lng: number
    kind: "stop"
    title?: string
    dimmed?: boolean
    label?: string
    highlight?: boolean
    onClick?: () => void
}

export type RouteMapProps = {
    points?: MapPoint[]
    bbox?: [number, number, number, number] | null
    markers?: LiveMarker[]
    height?: string
    className?: string
    /** Render the line as a 2-stop gradient (start → end) instead of solid. */
    gradient?: boolean
    /** Solid line color (hex). Overrides gradient when set. */
    lineColor?: string
    /** Draw the route as per-status colored sub-paths. Overrides the solid line. */
    segments?: ColoredSegment[]
    /** Small markers drawn above the route, such as stops. */
    pois?: MapPoi[]
    /** Closed outlines drawn in red, such as the garage yard. */
    areas?: MapPoint[][]
    /** Direction arrows along the route. */
    arrows?: boolean
    onBoundsChange?: (bounds: MapBounds) => void
}

export type MapBounds = { north: number; south: number; east: number; west: number }

export const ARROW_IMAGE = "route-arrow"
export const MAPLIBRE_TILE = 512

export function addArrowImage(map: MapLibreMap) {
    if (map.hasImage(ARROW_IMAGE)) return
    const size = 24
    const canvas = document.createElement("canvas")
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const draw = (color: string, width: number) => {
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        ctx.beginPath()
        ctx.moveTo(5, 12)
        ctx.lineTo(19, 12)
        ctx.moveTo(13, 7)
        ctx.lineTo(19, 12)
        ctx.lineTo(13, 17)
        ctx.stroke()
    }
    draw("#111827", 5)
    draw("#ffffff", 2)
    map.addImage(ARROW_IMAGE, ctx.getImageData(0, 0, size, size), { pixelRatio: 2 })
}
