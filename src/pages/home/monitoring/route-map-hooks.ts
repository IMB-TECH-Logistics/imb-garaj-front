import { useEffect, useRef } from "react"
import type { MapLayerMouseEvent, MapLayerTouchEvent } from "react-map-gl/maplibre"
import { toast } from "sonner"
import type { MarkerCluster } from "./marker-clusters"
import { LONG_PRESS_MS } from "./route-map-utils"

export type Picked = { lat: number; lng: number }

/** Long-press timer; the cleanup effect is registered at the call site's hook position. */
export function useLongPress(setPicked: (p: Picked | null) => void) {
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
    return { cancelPress, startPress }
}

// Tanlangan nuqta oynasi: oynadan tashqariga bosilganda yoki Esc da yopiladi.
// Listener oyna ochilgandan keyin qo'shiladi, shu sabab uni ochgan bosish yopib yubormaydi.
export function usePickedDismiss(picked: Picked | null, setPicked: (p: Picked | null) => void) {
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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [picked])
}

export function copyCoords(text: string, t: (key: string) => string) {
    const done = () => toast.success(t("mon.coords_copied"))
    const fail = () => toast.error(t("mon.coords_copy_failed"))
    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(done, fail)
    } else {
        fail()
    }
}

export function clusterBounds(cluster: MarkerCluster): [[number, number], [number, number]] {
    const lngs = cluster.members.map((m) => m.lng)
    const lats = cluster.members.map((m) => m.lat)
    return [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
    ]
}
