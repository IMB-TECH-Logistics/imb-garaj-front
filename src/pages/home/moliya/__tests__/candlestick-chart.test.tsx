// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H21): CandlestickChart bo'linishidan oldingi xulqni qotiruvchi snapshot + chart chaqiruvlari ketma-ketligi testi.
// Pul yubormaydi; lightweight-charts soxta (chaqiruvlar jurnali), useGet/useSearch mock.
const state = vi.hoisted(() => ({
    log: [] as string[],
    calls: [] as unknown[][],
    search: {} as Record<string, unknown>,
    balance: undefined as unknown,
    getCalls: [] as unknown[][],
    charts: [] as Array<Record<string, unknown>>,
    crosshair: undefined as undefined | ((p: unknown) => void),
    click: undefined as undefined | ((p: unknown) => void),
    roCb: undefined as undefined | (() => void),
    roObserved: 0,
    roDisconnect: 0,
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => { state.log.push("t"); return { t: (k: string) => k } },
}))
vi.mock("@tanstack/react-router", () => ({ useSearch: () => { state.log.push("search"); return state.search } }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o: unknown) => { state.log.push(`get:${url}`); state.getCalls.push([url, o]); return { data: state.balance } },
}))
vi.mock("../candlestick-chart.css", () => ({}))
vi.mock("../candlestick-overlay", () => ({
    CandlestickOverlay: (p: { ohlc: unknown; lastData: unknown; isPositive: boolean; displayPrice: number; displayChange: number; displayChangePct: number }) => (
        <i data-ov={JSON.stringify([p.ohlc, p.lastData, p.isPositive, p.displayPrice, p.displayChange, p.displayChangePct])} />
    ),
}))
vi.mock("../candlestick-helpers", async (orig) => ({
    ...(await orig<typeof import("../candlestick-helpers")>()),
    getTodayStr: () => "2026-12-03",
    readThemeColors: () => ({ bg: "#bg", text: "#tx", grid: "#gr", border: "#bd" }),
}))
vi.mock("../candlestick-options", () => ({
    buildChartOptions: (_el: unknown, tc: unknown) => ({ opts: tc }),
    candleSeriesOptions: { c: 1 },
    highlightSeriesOptions: { h: 1 },
}))
vi.mock("lightweight-charts", () => {
    const mk = (kind: string) => ({
        setData: (d: unknown) => state.calls.push([`${kind}.setData`, d]),
    })
    return {
        ColorType: { Solid: "solid" },
        CandlestickSeries: "CS",
        AreaSeries: "AS",
        createChart: (_el: unknown, o: unknown) => {
            state.calls.push(["createChart", o])
            const candle = mk("candle"); const area = mk("area")
            const chart = {
                addSeries: (k: string, o2: unknown) => { state.calls.push(["addSeries", k, o2]); return k === "CS" ? candle : area },
                timeScale: () => ({ fitContent: () => state.calls.push(["fitContent"]) }),
                subscribeCrosshairMove: (cb: (p: unknown) => void) => { state.crosshair = cb; state.calls.push(["subscribeCrosshairMove"]) },
                subscribeClick: (cb: (p: unknown) => void) => { state.click = cb; state.calls.push(["subscribeClick"]) },
                applyOptions: (o2: unknown) => state.calls.push(["applyOptions", o2]),
                remove: () => state.calls.push(["remove"]),
                _candle: candle, _area: area,
            }
            state.charts.push(chart)
            return chart
        },
    }
})

import CandlestickChart from "../candlestick-chart"

const api = [
    { time: "2026-11-01", open: "100", high: "120", low: "90", close: "110" },
    { time: "2026-11-02", open: "110", high: "130", low: "100", close: "99" },
    { time: "2026-11-03", open: "99", high: "140", low: "95", close: "130" },
]
const dump = (c: HTMLElement) => c.innerHTML.replace(/id="[^"]*"/g, "")
const key = (c: unknown[]) => JSON.parse(JSON.stringify(c))

beforeEach(() => {
    Object.assign(state, { log: [], calls: [], search: {}, balance: api, getCalls: [], charts: [], crosshair: undefined, click: undefined, roCb: undefined, roObserved: 0, roDisconnect: 0 })
    ;(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
        constructor(cb: () => void) { state.roCb = cb }
        observe() { state.roObserved++ }
        disconnect() { state.roDisconnect++ }
    }
})
afterEach(cleanup)

describe("CandlestickChart (CLEAN-44 H21)", () => {
    it("snapshot: ma'lumot bilan va ma'lumotsiz", () => {
        expect(dump(render(<CandlestickChart />).container)).toMatchSnapshot()
        cleanup(); state.balance = undefined
        expect(dump(render(<CandlestickChart />).container)).toMatchSnapshot()
    })
    it("hook va GET tartibi (params search'dan)", () => {
        state.search = { from_date: "2026-11-01", to_date: "2026-11-30" }
        render(<CandlestickChart />)
        expect(state.log.slice(0, 3)).toEqual(["t", "search", "get:finance/balance"])
        expect(state.getCalls[0]).toEqual(["finance/balance", { params: { from_date: "2026-11-01", to_date: "2026-11-30" } }])
    })
    it("chart chaqiruvlari ketma-ketligi (yaratish, seriyalar, ma'lumot, highlight, tema, interaksiya)", () => {
        const { unmount } = render(<CandlestickChart />)
        expect(key(state.calls)).toMatchSnapshot()
        expect(state.roObserved).toBe(1)
        unmount()
        expect(state.roDisconnect).toBe(1)
        expect(key(state.calls.slice(-1))).toEqual([["remove"]])
    })
    it("ma'lumot bo'sh: faqat setData([]) va interaksiya, highlight chaqirilmaydi", () => {
        state.balance = []
        render(<CandlestickChart />)
        expect(key(state.calls)).toMatchSnapshot()
    })
    it("crosshair va click handlerlari", () => {
        const { container } = render(<CandlestickChart />)
        const candle = state.charts[0]?._candle
        const series = new Map<unknown, unknown>([[candle, { time: "2026-11-02", open: 110, high: 130, low: 100, close: 99 }]])
        act(() => state.crosshair?.({ time: "2026-11-02", seriesData: series }))
        expect(container.querySelector("[data-ov]")?.getAttribute("data-ov")).toMatchSnapshot()
        act(() => state.crosshair?.({ time: undefined }))
        expect(container.querySelector("[data-ov]")?.getAttribute("data-ov")).toMatchSnapshot()
        act(() => state.crosshair?.({ time: "x", seriesData: new Map() }))
        expect(container.querySelector("[data-ov]")?.getAttribute("data-ov")).toMatchSnapshot()
        state.calls.length = 0
        act(() => state.click?.({ time: "2026-11-02", seriesData: series }))
        expect(key(state.calls)).toMatchSnapshot()
        act(() => state.click?.({ time: "2026-11-03", seriesData: new Map() }))
        expect(key(state.calls.slice(-0))).toMatchSnapshot()
    })
    it("ResizeObserver va tema (MutationObserver) applyOptions", async () => {
        render(<CandlestickChart />)
        state.calls.length = 0
        act(() => state.roCb?.())
        document.documentElement.setAttribute("class", "dark")
        await new Promise((r) => setTimeout(r, 10))
        expect(key(state.calls)).toMatchSnapshot()
        document.documentElement.removeAttribute("class")
    })
    it("apiBalance o'zgarsa chart qayta quriladi (remove -> createChart)", () => {
        const { rerender } = render(<CandlestickChart />)
        state.calls.length = 0
        state.balance = api.slice(0, 2)
        rerender(<CandlestickChart />)
        expect(key(state.calls.map((c) => c[0]))).toMatchSnapshot()
    })
})
