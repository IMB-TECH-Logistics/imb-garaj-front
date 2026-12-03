// @vitest-environment jsdom
import type { ReactNode } from "react"
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const log: string[] = []
type MockProps = Record<string, unknown>
type CapFn = (...a: unknown[]) => void
type CapProps = Record<"onContextMenu" | "onLoad" | "onMouseDown" | "onMouseLeave" | "onMouseMove" | "onMouseUp" | "onMoveEnd" | "onTouchStart" | "onZoomEnd", CapFn>
const cap: { props: CapProps; map: unknown } = { props: null as unknown as CapProps, map: null }

vi.mock("react-i18next", async (orig) => ({ ...(await orig<object>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("sonner", () => ({
    toast: { success: (m: string) => log.push(`toast.success:${m}`), error: (m: string) => log.push(`toast.error:${m}`) },
}))
vi.mock("../google-route-map", () => ({ default: () => null }))
vi.mock("react-map-gl/maplibre", async () => {
    const React = await import("react")
    const makeMap = () => {
        const m = {
            fitBounds: (...a: unknown[]) => log.push(`map.fitBounds:${JSON.stringify(a)}`),
            flyTo: (...a: unknown[]) => log.push(`map.flyTo:${JSON.stringify(a)}`),
            getBounds: () => ({ getNorth: () => 4, getSouth: () => 3, getEast: () => 2, getWest: () => 1 }),
            getZoom: () => 7,
            hasImage: () => true,
            getStyle: () => ({ layers: [{ id: "l1", type: "symbol", layout: { "text-field": "x" } }, { id: "l2", type: "fill" }] }),
            setLayoutProperty: (...a: unknown[]) => log.push(`map.setLayoutProperty:${String(a[0])}:${String(a[1])}`),
        }
        return m
    }
    const MapMock = React.forwardRef<unknown, MockProps>(function MapMock(props, ref) {
        const map = React.useRef<ReturnType<typeof makeMap> | null>(null)
        if (!map.current) map.current = makeMap()
        cap.props = props as unknown as CapProps
        cap.map = map.current
        React.useImperativeHandle(ref, () => map.current as never, [])
        React.useEffect(() => {
            log.push("map:create")
            return () => {
                log.push("map:remove")
            }
        }, [])
        return (
            <div
                data-testid="map"
                data-cursor={String(props.cursor)}
                data-layers={JSON.stringify(props.interactiveLayerIds)}
                data-style={String(props.mapStyle)}
            >
                {props.children as ReactNode}
            </div>
        )
    })
    return {
        __esModule: true,
        default: MapMock,
        Marker: (p: { latitude: number; longitude: number; anchor?: unknown; offset?: unknown; onClick?: (e: unknown) => void; children?: ReactNode }) => (
            <div
                data-marker={`${p.latitude},${p.longitude},${p.anchor},${JSON.stringify(p.offset ?? null)}`}
                onClick={() => p.onClick?.({ originalEvent: { stopPropagation: () => log.push("stopPropagation") } })}
            >
                {p.children}
            </div>
        ),
        NavigationControl: (p: { position: string; showCompass: boolean }) => <div data-nav={`${p.position},${p.showCompass}`} />,
        Source: (p: { id: string; data: unknown; children?: ReactNode }) => (
            <div data-source={p.id} data-src={JSON.stringify(p.data)}>
                {p.children}
            </div>
        ),
        Layer: (p: { id: string; type: string }) => <span data-layer={p.id} data-type={p.type} />,
        Popup: (p: { latitude: number; longitude: number; onClose?: () => void; children?: ReactNode }) => (
            <div data-popup={`${p.latitude},${p.longitude}`} className="maplibregl-popup">
                <button data-close onClick={p.onClose} />
                {p.children}
            </div>
        ),
    }
})

import RouteMap from "../route-map"

const seg = (i: number) => ({
    points: [
        [69.2 + i, 41.3],
        [69.3 + i, 41.4],
    ] as [number, number][],
    colors: ["#f00", "#0f0"],
    speeds: [10, 20],
    times: [1, 2],
})
const anySeg = (i: number): never => ({ ...seg(i), color: "#f00" }) as never
const mk = (id: number, lat: number, lng: number, extra: object = {}) => ({ id, lat, lng, label: `M${id}`, ...extra })

const variants: Record<string, object> = {
    empty: {},
    points: { points: [[69.2, 41.3], [69.25, 41.35], [69.3, 41.4]], lineColor: "#123456", height: "300px", className: "extra" },
    gradient: { points: [[69.2, 41.3], [69.3, 41.4]], gradient: true, arrows: true },
    segments: { segments: [anySeg(0), anySeg(1)], arrows: true, points: [[69.2, 41.3], [69.4, 41.5]] },
    singlePoint: { points: [[69.2, 41.3]] },
    markers: { markers: [mk(1, 41.3, 69.2, { selected: true }), mk(2, 41.5, 69.6, { tone: "loaded", stale: true })] },
    clustered: { markers: [mk(1, 41.3, 69.2), mk(2, 41.3001, 69.2001), mk(3, 41.9, 69.9)] },
    poisAreas: {
        pois: [{ id: 1, lat: 41.3, lng: 69.2, kind: "stop", title: "T", label: "L" }],
        areas: [[[69.1, 41.1], [69.2, 41.1], [69.2, 41.2], [69.1, 41.1]]],
        bbox: [69, 41, 70, 42],
    },
}

beforeEach(() => {
    log.length = 0
    cap.props = null as unknown as CapProps
    cap.map = null
})
afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
})

describe("MapLibreRouteMap render snapshots", () => {
    for (const [name, props] of Object.entries(variants)) {
        it(`variant ${name}`, () => {
            const { container } = render(<RouteMap {...props} />)
            expect(container.innerHTML.replace(/></g, ">\n<")).toMatchSnapshot()
            expect(log).toMatchSnapshot("effect log")
        })
    }

    it("fits on signature change only, and logs unmount cleanup", () => {
        const a = { markers: [mk(1, 41.3, 69.2), mk(2, 41.5, 69.6)] }
        const { rerender, unmount } = render(<RouteMap {...a} />)
        rerender(<RouteMap markers={[mk(1, 41.31, 69.21), mk(2, 41.51, 69.61)]} />)
        rerender(<RouteMap markers={[mk(1, 41.31, 69.21)]} />)
        unmount()
        expect(log).toMatchSnapshot()
    })

    it("onLoad, move end, hover, cursor", () => {
        const onBoundsChange = vi.fn()
        const { container } = render(<RouteMap segments={[anySeg(0)]} onBoundsChange={onBoundsChange} />)
        act(() => cap.props.onLoad({ target: cap.map }))
        act(() => cap.props.onMoveEnd())
        act(() => cap.props.onMouseMove({ features: [{ properties: { idx: 0 } }], lngLat: { lng: 69.25, lat: 41.35 } }))
        act(() => cap.props.onZoomEnd({ viewState: { zoom: 12 } }))
        expect(onBoundsChange.mock.calls).toMatchSnapshot("bounds")
        expect(container.innerHTML.replace(/></g, ">\n<")).toMatchSnapshot("hovered")
        act(() => cap.props.onMouseLeave())
        expect(container.innerHTML.replace(/></g, ">\n<")).toMatchSnapshot("left")
        expect(log).toMatchSnapshot("log")
    })

    it("cluster zoom and single marker click", () => {
        const { container } = render(<RouteMap markers={variants.clustered && (variants.clustered as { markers: never[] }).markers} />)
        const ms = Array.from(container.querySelectorAll("[data-marker]")) as HTMLElement[]
        for (const m of ms) fireEvent.click(m)
        fireEvent.click(ms[0]!.querySelector("button")!)
        expect(log).toMatchSnapshot()
    })

    it("context menu picks point, copy, Esc and outside click close", async () => {
        const nav = { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } }
        Object.defineProperty(globalThis.navigator, "clipboard", { value: nav.clipboard, configurable: true })
        const add = vi.spyOn(document, "addEventListener")
        const rem = vi.spyOn(document, "removeEventListener")
        const { container } = render(<RouteMap />)
        const preventDefault = vi.fn()
        act(() => cap.props.onContextMenu({ preventDefault, lngLat: { lat: 41.123456789, lng: 69.987654321 } }))
        expect(container.innerHTML.replace(/></g, ">\n<")).toMatchSnapshot("popup open")
        const btn = Array.from(container.querySelectorAll("button")).find((b) => b.textContent === "mon.copy_coords")!
        await act(async () => {
            fireEvent.click(btn)
        })
        expect(nav.clipboard.writeText.mock.calls).toMatchSnapshot("copy")
        fireEvent.keyDown(document, { key: "Escape" })
        expect(container.querySelector("[data-popup]")).toBeNull()
        act(() => cap.props.onContextMenu({ preventDefault, lngLat: { lat: 1, lng: 2 } }))
        fireEvent.pointerDown(container.querySelector("[data-popup] code")!)
        expect(container.querySelector("[data-popup]")).not.toBeNull()
        fireEvent.pointerDown(document.body)
        expect(container.querySelector("[data-popup]")).toBeNull()
        act(() => cap.props.onContextMenu({ preventDefault, lngLat: { lat: 1, lng: 2 } }))
        fireEvent.click(container.querySelector("[data-close]")!)
        expect(container.querySelector("[data-popup]")).toBeNull()
        const calls = (m: typeof add) => m.mock.calls.map((c) => `${String(c[0])}:${String(c[2])}`)
        expect({ add: calls(add), rem: calls(rem) }).toMatchSnapshot("document listeners")
        expect(log).toMatchSnapshot("log")
    })

    it("long press timer: opens popup, cancel, cleanup on unmount", () => {
        vi.useFakeTimers()
        const clear = vi.spyOn(window, "clearTimeout")
        const ev = (extra: object = {}) => ({ originalEvent: { button: 0, ...extra }, lngLat: { lat: 5, lng: 6 } })
        const { container, unmount } = render(<RouteMap />)
        act(() => cap.props.onMouseDown(ev()))
        act(() => cap.props.onMouseUp())
        act(() => vi.advanceTimersByTime(700))
        expect(container.querySelector("[data-popup]")).toBeNull()
        act(() => cap.props.onMouseDown(ev({ button: 2 })))
        act(() => vi.advanceTimersByTime(700))
        expect(container.querySelector("[data-popup]")).toBeNull()
        act(() => cap.props.onTouchStart(ev({ touches: [1, 2] })))
        act(() => vi.advanceTimersByTime(700))
        expect(container.querySelector("[data-popup]")).toBeNull()
        act(() => cap.props.onMouseDown(ev()))
        act(() => vi.advanceTimersByTime(700))
        expect(container.querySelector("[data-popup]")?.getAttribute("data-popup")).toBe("5,6")
        act(() => cap.props.onMouseDown(ev()))
        unmount()
        expect(clear.mock.calls.length).toMatchSnapshot("clearTimeout calls")
        expect(log).toMatchSnapshot("log")
    })
})
