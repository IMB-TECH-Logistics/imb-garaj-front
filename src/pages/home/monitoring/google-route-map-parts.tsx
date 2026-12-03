import { OverlayView, OverlayViewF } from "@react-google-maps/api"
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { createPortal } from "react-dom"
import { type MapPoint } from "./route-map"

export const MAX_FIT_ZOOM = 14
export const HIDDEN_WIDTH = 50
export const REFIT_SETTLE_MS = 400
export const API_KEY = import.meta.env.VITE_GOOGLE_MAP_API_KEY
export const DEFAULT_CENTER = { lat: 41.31115, lng: 69.27969 }
export const CONTAINER_STYLE = { width: "100%", height: "100%" }
export type MapMode = "roadmap" | "dark" | "hybrid" | "terrain"

export const MAP_MODES: { value: MapMode; labelKey: string }[] = [
    { value: "roadmap", labelKey: "mon.map_mode.roadmap" },
    { value: "dark", labelKey: "mon.map_mode.dark" },
    { value: "hybrid", labelKey: "mon.map_mode.hybrid" },
    { value: "terrain", labelKey: "mon.map_mode.terrain" },
]

export const MAP_MODE_KEY = "monitoring-map-mode"

export const DARK_STYLE: google.maps.MapTypeStyle[] = [
    { elementType: "geometry", stylers: [{ color: "#1d2a38" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#1d2a38" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#8a9bb0" }] },
    { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#3d4f63" }] },
    { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#c3cede" }] },
    { featureType: "poi", stylers: [{ visibility: "off" }] },
    { featureType: "transit", stylers: [{ visibility: "off" }] },
    { featureType: "landscape.natural", elementType: "geometry", stylers: [{ color: "#1f2d3c" }] },
    { featureType: "road", elementType: "geometry", stylers: [{ color: "#2c3c4f" }] },
    { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#1a2533" }] },
    { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#9aa9bb" }] },
    { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#3b4f66" }] },
    { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#1a2533" }] },
    { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#c3cede" }] },
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#0f1924" }] },
    { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#4b6078" }] },
]

export function readMapMode(): MapMode {
    try {
        const saved = localStorage.getItem(MAP_MODE_KEY)
        return MAP_MODES.some((m) => m.value === saved) ? (saved as MapMode) : "roadmap"
    } catch {
        return "roadmap"
    }
}

export const MAP_OPTIONS: google.maps.MapOptions = {
    clickableIcons: false,
    fullscreenControl: false,
    mapTypeControl: false,
    streetViewControl: false,
}
export const ROUTE_COLOR = "#10b981"

export const toLatLng = ([lng, lat]: MapPoint) => ({ lat, lng })
export const centerOnPoint = (width: number, height: number) => ({
    x: -width / 2,
    y: -height / 2,
})
export const aboveTheLine = (width: number, height: number) => ({
    x: -width / 2,
    y: -height - 10,
})

export type PixelOffset = (width: number, height: number) => { x: number; y: number }

export function Pin({
    lat,
    lng,
    pane = OverlayView.OVERLAY_MOUSE_TARGET,
    offset = centerOnPoint,
    children,
}: {
    lat: number
    lng: number
    pane?: keyof google.maps.MapPanes | undefined
    offset?: PixelOffset | undefined
    children: ReactNode
}) {
    const position = useMemo(() => ({ lat, lng }), [lat, lng])
    return (
        <OverlayViewF position={position} mapPaneName={pane} getPixelPositionOffset={offset}>
            {children}
        </OverlayViewF>
    )
}

export function MovingPin({
    map,
    lat,
    lng,
    children,
}: {
    map: google.maps.Map | null
    lat: number
    lng: number
    children: ReactNode
}) {
    const container = useMemo(() => {
        const div = document.createElement("div")
        div.style.position = "absolute"
        div.style.zIndex = "10"
        return div
    }, [])
    const at = useRef({ lat, lng })
    at.current = { lat, lng }
    const overlay = useRef<google.maps.OverlayView | null>(null)

    useEffect(() => {
        if (!map) return
        const view = new google.maps.OverlayView()
        view.onAdd = () => view.getPanes()?.overlayMouseTarget.appendChild(container)
        view.draw = () => {
            const point = view.getProjection()?.fromLatLngToDivPixel(new google.maps.LatLng(at.current.lat, at.current.lng))
            if (!point) return
            container.style.left = `${point.x - container.offsetWidth / 2}px`
            container.style.top = `${point.y - container.offsetHeight / 2}px`
        }
        view.onRemove = () => container.remove()
        view.setMap(map)
        overlay.current = view
        return () => {
            view.setMap(null)
            overlay.current = null
        }
    }, [map, container])

    useLayoutEffect(() => {
        overlay.current?.draw()
    }, [lat, lng])

    return createPortal(children, container)
}
