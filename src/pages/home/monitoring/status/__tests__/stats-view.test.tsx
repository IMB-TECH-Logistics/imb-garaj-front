// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H21): StatsView bo'linishidan oldingi xulqni qotiruvchi snapshot + handler testi.
// Pul yubormaydi (faqat GET); ustun header/cell lari, filtr, tartiblash va GET params qotirilgan.
type Row = Record<string, unknown>
type Col = { id: string; header: string | (() => ReactNode); cell: (a: { row: { original: Row } }) => ReactNode; accessorFn?: (r: Row) => unknown; size?: number }
const state = vi.hoisted(() => ({
    log: [] as string[],
    search: {} as Record<string, string>,
    data: undefined as unknown,
    loading: false,
    getCalls: [] as unknown[][],
    cols: [] as unknown[],
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => { state.log.push("t"); return { t: (k: string, o?: Record<string, unknown>) => (o ? `${k}${JSON.stringify(o)}` : k) } },
}))
vi.mock("@tanstack/react-router", () => ({ useSearch: () => { state.log.push("search"); return state.search } }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o: unknown) => { state.log.push(`get:${url}`); state.getCalls.push([url, o]); return { data: state.data, isLoading: state.loading } },
}))
vi.mock("@/components/ui/spinner", () => ({ default: (p: { size: string }) => <i data-spin={p.size} /> }))
vi.mock("@/components/ui/skeleton", () => ({ Skeleton: (p: { className: string }) => <i data-sk={p.className} /> }))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: { columns: Col[]; data: Row[]; loading: boolean; numeration: boolean }) => {
        state.cols = p.columns
        return (
            <table data-flags={`${p.loading}|${p.numeration}`}>
                <thead><tr>{p.columns.map((c) => <th key={c.id} data-col={`${c.id}|${c.size}`}>{typeof c.header === "function" ? c.header() : c.header}</th>)}</tr></thead>
                <tbody>
                    {p.data.map((r) => (
                        <tr key={String(r.id)} data-row={String(r.id)}>
                            {p.columns.map((c) => <td key={c.id} data-acc={JSON.stringify(c.accessorFn?.(r))}>{c.cell({ row: { original: r } })}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        )
    },
}))

import StatsView from "../stats-view"

const order = (o: Partial<Row>) => ({
    external_id: "E1", vehicle: 1, truck_number: "01A", from: "Toshkent", to: "Samarqand", status: 60, garage_status: 5,
    started_at: "2026-11-05T08:00:00", spent_minutes: 125, status_minutes: { "50": 30, "60": 0.4, "70": 59 }, distance_km: 123.456, ...o,
})
const data = {
    available: true, synced_at: "2026-12-01T10:30:00",
    vehicles: [{ id: 1, has_gps: false }, { id: 2, has_gps: true }, { id: 3, has_gps: true }],
    orders: [
        order({}),
        order({ external_id: "E2", vehicle: 2, truck_number: "02B", from: null, to: null, status: 50, started_at: null, spent_minutes: null, status_minutes: {}, distance_km: null }),
        order({ external_id: "E3", vehicle: 3, truck_number: "03C", status: 90, spent_minutes: 59, distance_km: 0, status_minutes: { "90": 59 } }),
        order({ external_id: "E4", vehicle: null, truck_number: null }),
    ],
}
const dump = (c: HTMLElement) => c.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")

beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-12-15T12:00:00"))
    Object.assign(state, { log: [], search: {}, data, loading: false, getCalls: [], cols: [] })
})
afterEach(() => { cleanup(); vi.useRealTimers() })

describe("StatsView (CLEAN-44 H21)", () => {
    it("snapshot: ma'lumot bilan (GPS bo'yicha tartib)", () => {
        expect(dump(render(<StatsView />).container)).toMatchSnapshot()
    })
    it("snapshot: yuklanmoqda, ma'lumotsiz, bog'lanmagan", () => {
        state.loading = true; state.data = undefined
        expect(dump(render(<StatsView />).container)).toMatchSnapshot()
        cleanup(); state.loading = false; state.data = { ...data, available: false }
        expect(dump(render(<StatsView />).container)).toMatchSnapshot()
    })
    it("GET params: oy boshi/oxiri va search sanalari; hook tartibi", () => {
        render(<StatsView />)
        expect(state.getCalls[0]?.[1]).toEqual({ params: { from_date: "2026-12-01", to_date: "2026-12-31" }, options: { staleTime: 60000 } })
        expect(state.log.slice(0, 3)).toEqual(["t", "search", "get:monitoring/stats"])
        cleanup(); state.getCalls = []; state.search = { from_date: "2026-10-03", to_date: "2026-10-20" }
        render(<StatsView />)
        expect(state.getCalls[0]?.[1]).toEqual({ params: { from_date: "2026-10-03", to_date: "2026-10-20" }, options: { staleTime: 60000 } })
    })
    it("filtr: mashina tugmalari (toggle), 'hammasi', qidiruv q", () => {
        const { container } = render(<StatsView />)
        const btn = (txt: string) => [...container.querySelectorAll("button")].find((b) => b.textContent === txt) as HTMLElement
        fireEvent.click(btn("03C"))
        expect(dump(container)).toMatchSnapshot()
        fireEvent.click(btn("02B"))
        expect([...container.querySelectorAll("[data-row]")].map((r) => r.getAttribute("data-row"))).toEqual(["E2", "E3"])
        fireEvent.click(btn("03C"))
        expect([...container.querySelectorAll("[data-row]")].map((r) => r.getAttribute("data-row"))).toEqual(["E2"])
        fireEvent.click(btn("monitoring_stats.all"))
        expect(container.querySelectorAll("[data-row]").length).toBe(4)
        cleanup(); state.search = { q: " e3 " }
        const c2 = render(<StatsView />)
        expect([...c2.container.querySelectorAll("[data-row]")].map((r) => r.getAttribute("data-row"))).toEqual(["E3"])
        cleanup(); state.search = { q: "01a" }
        const c3 = render(<StatsView />)
        expect([...c3.container.querySelectorAll("[data-row]")].map((r) => r.getAttribute("data-row"))).toEqual(["E1"])
    })
})
