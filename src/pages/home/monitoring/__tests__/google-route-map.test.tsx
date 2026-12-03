// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import type { ComponentProps } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const log: string[] = []
const cap: { props: Record<string, (...a: unknown[]) => unknown> | null; map: Record<string, unknown> | null; loader: { isLoaded: boolean; loadError: unknown } } = {
    props: null,
    map: null,
    loader: { isLoaded: true, loadError: undefined },
}

vi.mock("react-i18next", async (orig) => ({ ...(await orig<object>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("@react-google-maps/api", async () => {
    const React = await import("react")
    const j = (v: unknown) => JSON.stringify(v)
    return {
        OverlayView: { OVERLAY_MOUSE_TARGET: "overlayMouseTarget", FLOAT_PANE: "floatPane" },
        useJsApiLoader: (o: unknown) => {
            log.push(`loader:${j(o)}`)
            return cap.loader
        },
        GoogleMap: (p: Record<string, unknown> & { children: React.ReactNode; mapContainerStyle: unknown; options: unknown }) => {
            cap.props = p as never
            React.useEffect(() => {
                log.push("gmap:mount")
                return () => {
                    log.push("gmap:unmount")
                }
            }, [])
            return (
                <div data-testid="gmap" data-center={j(p.center)} data-zoom={String(p.zoom)} data-type={String(p.mapTypeId)} data-options={j(p.options)}>
                    {p.children}
                </div>
            )
        },
        OverlayViewF: (p: { position: unknown; mapPaneName: string; getPixelPositionOffset: (w: number, h: number) => unknown; children: React.ReactNode }) => (
            <div data-overlay={`${j(p.position)},${p.mapPaneName},${j(p.getPixelPositionOffset(10, 20))}`}>{p.children}</div>
        ),
        PolylineF: (p: { path: unknown; options: unknown; onMouseMove?: unknown; onMouseOut?: unknown }) => (
            <i data-polyline={j(p.path)} data-opts={j({ ...(p.options as object), icons: undefined })} />
        ),
        PolygonF: (p: { paths: unknown; options: unknown }) => <i data-polygon={j(p.paths)} data-opts={j(p.options)} />,
    }
})

import GoogleRouteMap from "../google-route-map"

const makeMap = () => ({
    setOptions: (...a: unknown[]) => log.push(`map.setOptions:${JSON.stringify(a)}`),
    fitBounds: (...a: unknown[]) => log.push(`map.fitBounds:${JSON.stringify(a)}`),
    panTo: (...a: unknown[]) => log.push(`map.panTo:${JSON.stringify(a)}`),
    setZoom: (...a: unknown[]) => log.push(`map.setZoom:${JSON.stringify(a)}`),
    getZoom: () => 9,
    getBounds: () => ({
        getNorthEast: () => ({ lat: () => 4, lng: () => 2 }),
        getSouthWest: () => ({ lat: () => 3, lng: () => 1 }),
    }),
})
let idleCbs: Array<() => void> = []
let ro: Array<{ cb: (e: unknown[]) => void; observe: () => void; disconnect: () => void }> = []

beforeEach(() => {
    log.length = 0
    cap.props = null
    cap.loader = { isLoaded: true, loadError: undefined }
    cap.map = makeMap()
    idleCbs = []
    ro = []
    localStorage.clear()
    vi.stubGlobal("google", {
        maps: {
            LatLngBounds: class {
                extend(p: unknown) {
                    log.push(`bounds.extend:${JSON.stringify(p)}`)
                }
            },
            event: {
                addListenerOnce: (_m: unknown, ev: string, cb: () => void) => {
                    log.push(`listenerOnce:${ev}`)
                    idleCbs.push(cb)
                    return { remove: () => log.push("listener.remove") }
                },
            },
            OverlayView: class {
                onAdd = () => undefined
                draw = () => undefined
                onRemove = () => undefined
                getPanes = () => null
                getProjection = () => null
                setMap(m: unknown) {
                    log.push(`overlay.setMap:${m ? "map" : "null"}`)
                }
            },
            LatLng: class {},
        },
    })
    vi.stubGlobal(
        "ResizeObserver",
        class {
            cb: (e: unknown[]) => void
            constructor(cb: (e: unknown[]) => void) {
                this.cb = cb
                ro.push(this as never)
            }
            observe() {
                log.push("ro.observe")
            }
            disconnect() {
                log.push("ro.disconnect")
            }
        },
    )
})
afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

const seg = (i: number) => ({
    points: [[69.2 + i, 41.3], [69.3 + i, 41.4]] as [number, number][],
    colors: ["#f00", "#0f0"],
    speeds: [10, 20],
    times: [1, 2],
    color: "#f00",
})
const mk = (id: number | string, lat: number, lng: number, extra: object = {}) => ({ id, lat, lng, label: `M${id}`, ...extra })
type P = ComponentProps<typeof GoogleRouteMap>

const variants: Record<string, P> = {
    empty: {},
    points: { points: [[69.2, 41.3], [69.25, 41.35], [69.3, 41.4]], lineColor: "#123456", height: "300px", className: "extra" },
    segments: { segments: [seg(0), seg(1)], arrows: true, points: [[69.2, 41.3], [69.4, 41.5]] },
    singlePoint: { points: [[69.2, 41.3]] },
    markers: { markers: [mk(1, 41.3, 69.2, { selected: true }), mk(2, 41.5, 69.6, { tone: "loaded", stale: true })] },
    clustered: { markers: [mk(1, 41.3, 69.2), mk(2, 41.3001, 69.2001), mk(3, 41.9, 69.9)] },
    poisAreas: {
        pois: [{ id: 1, lat: 41.3, lng: 69.2, kind: "stop", title: "T", label: "L" }],
        areas: [[[69.1, 41.1], [69.2, 41.1], [69.2, 41.2], [69.1, 41.1]]],
    },
    bbox: { bbox: [69, 41, 70, 42] },
}
const html = (c: HTMLElement) => c.innerHTML.replace(/></g, ">\n<")
const load = () => act(() => (cap.props!.onLoad as (m: unknown) => void)(cap.map))

describe("GoogleRouteMap", () => {
    for (const [name, props] of Object.entries(variants)) {
        it(`variant ${name} (loaded, map set)`, () => {
            const { container } = render(<GoogleRouteMap {...props} />)
            load()
            expect(html(container)).toMatchSnapshot()
            expect(log).toMatchSnapshot("effect log")
        })
    }

    it("loading and load error", () => {
        cap.loader = { isLoaded: false, loadError: undefined }
        const a = render(<GoogleRouteMap />)
        expect(html(a.container)).toMatchSnapshot("loading")
        a.unmount()
        cap.loader = { isLoaded: false, loadError: new Error("x") }
        const b = render(<GoogleRouteMap />)
        expect(html(b.container)).toMatchSnapshot("error")
    })

    it("map mode switch persists and reads saved mode", () => {
        localStorage.setItem("monitoring-map-mode", "hybrid")
        const { container } = render(<GoogleRouteMap />)
        expect(html(container)).toMatchSnapshot("saved hybrid")
        fireEvent.click(Array.from(container.querySelectorAll("button")).find((b) => b.textContent === "mon.map_mode.dark")!)
        expect(localStorage.getItem("monitoring-map-mode")).toBe("dark")
        expect(html(container)).toMatchSnapshot("dark")
    })

    it("bbox fit effect and cleanup order, bbox change, unmount", () => {
        const { rerender, unmount } = render(<GoogleRouteMap bbox={[69, 41, 70, 42]} />)
        load()
        act(() => idleCbs[0]!())
        rerender(<GoogleRouteMap bbox={[1, 2, 3, 4]} />)
        rerender(<GoogleRouteMap bbox={[1, 2, 3, 4]} />)
        unmount()
        expect(log).toMatchSnapshot()
    })

    it("markers fit: single pan, multi fit, signature stable", () => {
        const { rerender, unmount } = render(<GoogleRouteMap markers={[mk(1, 41.3, 69.2), mk(2, 41.5, 69.6)]} />)
        load()
        rerender(<GoogleRouteMap markers={[mk(1, 41.31, 69.21), mk(2, 41.51, 69.61)]} />)
        rerender(<GoogleRouteMap markers={[mk(1, 41.31, 69.21)]} />)
        unmount()
        expect(log).toMatchSnapshot()
    })

    it("zoom, idle bounds, unmount handlers and cluster zoom", () => {
        const onBoundsChange = vi.fn()
        const { container } = render(<GoogleRouteMap onBoundsChange={onBoundsChange} markers={variants.clustered?.markers} />)
        load()
        act(() => (cap.props!.onIdle as () => void)())
        act(() => (cap.props!.onZoomChanged as () => void)())
        expect(onBoundsChange.mock.calls).toMatchSnapshot("bounds")
        expect(html(container)).toMatchSnapshot("after zoom")
        act(() => (cap.props!.onUnmount as () => void)())
        act(() => (cap.props!.onIdle as () => void)())
        expect(onBoundsChange.mock.calls.length).toBe(1)
        expect(log).toMatchSnapshot("log")
    })

    it("resize observer hides then refits after settle", () => {
        vi.useFakeTimers()
        const clear = vi.spyOn(window, "clearTimeout")
        const { unmount } = render(<GoogleRouteMap bbox={[69, 41, 70, 42]} />)
        load()
        const o = ro[0]!
        const w = (width: number) => act(() => o.cb([{ contentRect: { width } }]))
        w(500)
        w(0)
        w(500)
        w(0)
        w(500)
        act(() => vi.advanceTimersByTime(400))
        unmount()
        expect(clear.mock.calls.length).toMatchSnapshot("clearTimeout calls")
        expect(log).toMatchSnapshot("log")
    })
})
