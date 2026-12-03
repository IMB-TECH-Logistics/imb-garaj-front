import { type RefObject, useEffect, useState } from "react"
import { HIDDEN_WIDTH, MAX_FIT_ZOOM, REFIT_SETTLE_MS } from "./google-route-map-parts"
import { type RouteMapProps } from "./route-map"

export function useRefitOnShow(containerRef: RefObject<HTMLDivElement | null>) {
    const [refitTick, setRefitTick] = useState(0)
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
    }, [containerRef])
    return refitTick
}

type FitArgs = Pick<RouteMapProps, "bbox" | "markers"> & {
    map: google.maps.Map | null
    fitSignature: string | null
    refitTick: number
    setFitting: (fitting: boolean) => void
}

export function useFitMap({ map, bbox, markers, fitSignature, refitTick, setFitting }: FitArgs) {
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
}
