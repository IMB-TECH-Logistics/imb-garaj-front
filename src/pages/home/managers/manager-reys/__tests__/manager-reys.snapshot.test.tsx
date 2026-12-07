// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MANAGERS_ORDERS, MANAGERS_TRIPS, MANAGERS_VEHICLES } from "@/constants/api-endpoints"
import { useGlobalStore } from "@/store/global-store"

// CLEAN-44 (H10): ManagerReys bo'linishidan oldingi xulqni qotiruvchi render snapshot.
const lookups: Record<string, unknown> = {}
const calls: { url: string; opts: unknown }[] = []
const state = {
    search: {} as Record<string, unknown>,
    params: {} as Record<string, unknown>,
    actions: new Set<string>(),
    tripError: undefined as unknown,
}
type Row = { id: number }
type TableMockProps = {
    data: Row[]
    head?: ReactNode
    actionsDisabled?: unknown
    actionsDisabledTitle?: unknown
    paginationProps?: unknown
    manualSorting?: unknown
    isRowLocked: (r: Row) => unknown
    rowColor: (r: Row) => string
    rowEditDisabledTitle: (r: Row) => unknown
    rowAction?: (r: Row) => ReactNode
    onEdit?: (a: { original: Row }) => void
    onDelete?: (a: { original: Row }) => void
}
const openModal = vi.fn()
const swap = vi.fn()
const colsArgs: { current: Record<string, unknown> | null } = { current: null }

vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, opts?: Record<string, unknown>) => {
        calls.push({ url, opts: { params: opts?.params, enabled: opts?.enabled } })
        const data = lookups[url]
        const isTrip = /\/\d+$/.test(url) && url.startsWith(MANAGERS_TRIPS)
        return { data, error: isTrip ? state.tripError : undefined }
    },
}))
vi.mock("@/hooks/useModal", () => ({
    useModal: (key: string) => ({ openModal: () => openModal(key), closeModal: vi.fn(), isOpen: false }),
}))
vi.mock("@/constants/useUser", () => ({ useHasAction: (a: string) => state.actions.has(a) }))
vi.mock("@tanstack/react-router", () => ({
    useSearch: () => state.search,
    useParams: () => state.params,
    useNavigate: () => vi.fn(),
}))
vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k, i18n: { language: "uz" } }),
}))
vi.mock("@/components/custom/delete-modal", () => ({
    default: (p: { path: string; modalKey: string; id?: number }) => <i data-m="delete">{JSON.stringify(p)}</i>,
}))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { modalKey: string; title: string; children: ReactNode }) => (
        <i data-m="modal" data-key={p.modalKey} data-title={p.title}>{p.children}</i>
    ),
}))
vi.mock("@/components/header/breadcrumbs", () => ({
    InlineBreadcrumb: (p: { counts: unknown[]; trailing: ReactNode }) => (
        <nav data-counts={JSON.stringify(p.counts)}>{p.trailing}</nav>
    ),
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: TableMockProps) => (
        <div data-t="table" data-flags={JSON.stringify({ locked: p.actionsDisabled, title: p.actionsDisabledTitle, pages: p.paginationProps, manual: p.manualSorting, del: !!p.onDelete, edit: !!p.onEdit, ra: !!p.rowAction })}>
            {p.head}
            {p.data.map((r) => (
                <div key={r.id} data-row={r.id} data-locked={String(p.isRowLocked(r))} data-color={p.rowColor(r)} data-edit-title={String(p.rowEditDisabledTitle(r))}>
                    <b>{r.id}</b>
                    <span data-a="action">{p.rowAction ? p.rowAction(r) : "no-action"}</span>
                    {p.onEdit && <button data-b="edit" onClick={() => p.onEdit?.({ original: r })}>e</button>}
                    {p.onDelete && <button data-b="del" onClick={() => p.onDelete?.({ original: r })}>d</button>}
                </div>
            ))}
        </div>
    ),
}))
vi.mock("../cols", () => ({
    useColumnsManagersOrders: (a: Record<string, unknown>) => {
        colsArgs.current = a
        return []
    },
}))
vi.mock("../create-reys", () => ({ default: () => <i data-m="add-trip" /> }))
vi.mock("../approve-trip-modal", () => ({
    default: (p: { order: unknown }) => <i data-m="approve">{JSON.stringify(p.order)}</i>,
    APPROVE_TRIP_MODAL_KEY: "approve-key",
}))
vi.mock("../move-trip-modal", () => ({
    default: (p: { order: unknown; vehicle: unknown }) => <i data-m="move">{JSON.stringify(p)}</i>,
    MOVE_TRIP_MODAL_KEY: "move-key",
}))
vi.mock("../empty-leg-pay-modal", () => ({
    default: (p: { leg: unknown }) => <i data-m="leg">{JSON.stringify(p.leg)}</i>,
    EMPTY_LEG_PAY_MODAL_KEY: "leg-key",
}))
vi.mock("../extra-pay-modal", () => ({
    default: (p: { target: unknown }) => <i data-m="extra">{JSON.stringify(p.target)}</i>,
    EXTRA_PAY_MODAL_KEY: "extra-key",
}))
vi.mock("../reys-filters", async (orig) => ({
    ...(await orig<typeof import("../reys-filters")>()),
    default: (p: { trailing: ReactNode }) => <i data-m="filters">{p.trailing}</i>,
}))
vi.mock("../trip-fuel-summary", () => ({
    default: (p: { fuel: unknown }) => <i data-m="fuel">{JSON.stringify(p.fuel)}</i>,
}))
vi.mock("../../managers-trips/advance-badge", () => ({
    default: (p: unknown) => <i data-m="advance">{JSON.stringify(p)}</i>,
}))
vi.mock("../reys-preview-dialog", () => ({
    ReysPreviewDialog: (p: { previewImages: unknown; previewIndex: unknown }) => (
        <i data-m="preview">{JSON.stringify({ i: p.previewImages, x: p.previewIndex })}</i>
    ),
}))
vi.mock("../gps-mark-modal", () => ({
    GPS_MARK_MODAL_KEY: "gps-mark-key",
    GpsMarkModal: (p: unknown) => <i data-m="gps-mark">{JSON.stringify(p)}</i>,
}))
vi.mock("../reys-order-tools", async (orig) => ({
    ...(await orig<typeof import("../reys-order-tools")>()),
    useSwapOrders: (tripId: unknown) => ({ swap: (a: { id: unknown }, b: { id: unknown }) => swap(tripId, a.id, b.id), isPending: false }),
    GpsRebuildModal: (p: unknown) => <i data-m="gps-rebuild">{JSON.stringify(p)}</i>,
    LogisticsImportModal: (p: unknown) => <i data-m="import">{JSON.stringify(p)}</i>,
}))

import ManagerReys from "../index"

const ord = (id: number, extra: Record<string, unknown> = {}) => ({
    id, activity: 1, type: 2, status: 4, date: `2026-11-0${id}`, loading_name: `L${id}`, unloading_name: `U${id}`, trip_confirmed: true, ...extra,
})
// swappable: activity 1 (REYS), type BUSY, status COMPLETED -- konstantalarni isSwappable orqali aniqlaymiz
const fill = () => {
    lookups[`${MANAGERS_TRIPS}/7`] = { driver_name: "Ali", vehicle_number: "01A", vehicle: 9, pending_advance: 5, rejected_advance: null, cash_closed: false }
    lookups[MANAGERS_VEHICLES] = { count: 3, results: [] }
    lookups[MANAGERS_TRIPS] = { count: 4, results: [] }
    lookups[MANAGERS_ORDERS] = {
        count: 2, total_pages: 3,
        results: [ord(1, { trip_confirmed: false, type: 1, status: 2 }), ord(2, { type: 1, status: 2 }), ord(3, { type: 1, status: 2 })],
    }
    lookups[`${MANAGERS_TRIPS}/7/empty-legs`] = [
        { id: 11, kind: "x", before_order: 2, start: "2026-11-02T01:00:00", end: "2026-11-02T02:00:00", minutes: 60, from_place: "A", to_place: "B" },
        { id: 12, kind: "to_garage", start: "2026-11-03T01:00:00", end: "2026-11-03T02:00:00", minutes: 30, from_place: "B", to_place: "G" },
    ]
    lookups[`${MANAGERS_TRIPS}/7/fuel`] = { liters: 120 }
    lookups[`${MANAGERS_TRIPS}/7/garage-visits`] = [{ id: "g", area_name: "Garaj", entered_at: "2026-11-04T01:00:00", left_at: null, minutes: 5, waiting: true }]
}
const all = ["manager_flights_edit_control", "manager_flights_delete_control", "manager_vehicles_control", "manager_flights_control"]

const snap = (c: HTMLElement) => c.innerHTML
describe("ManagerReys render snapshot", () => {
    beforeEach(() => {
        for (const k of Object.keys(lookups)) delete lookups[k]
        calls.length = 0
        openModal.mockClear()
        swap.mockClear()
        state.search = {}
        state.params = {}
        state.actions = new Set()
        state.tripError = undefined
        colsArgs.current = null
        useGlobalStore.setState({ dataMap: {} })
    })
    afterEach(() => cleanup())

    it("yuklanish (hamma bo'sh, reys 'all')", () => {
        state.params = { id: "all" }
        const { container } = render(<ManagerReys />)
        expect(snap(container)).toMatchSnapshot()
        expect(calls).toMatchSnapshot()
    })
    it("xato: reys topilmadi 404", () => {
        state.params = { id: "7" }
        state.tripError = { response: { status: 404 } }
        const { container } = render(<ManagerReys />)
        expect(snap(container)).toMatchSnapshot()
    })
    it("bo'sh ro'yxat (huquqsiz, name qidiruv)", () => {
        state.search = { name: "Nom" }
        lookups[MANAGERS_ORDERS] = { count: 0, total_pages: 1, results: [] }
        const { container } = render(<ManagerReys />)
        expect(snap(container)).toMatchSnapshot()
    })
    it("ma'lumot bilan, hamma huquq", () => {
        state.params = { id: "7" }
        state.actions = new Set(all)
        fill()
        const { container } = render(<ManagerReys />)
        expect(snap(container)).toMatchSnapshot()
        expect(calls).toMatchSnapshot()
        expect(Object.keys(colsArgs.current ?? {}).sort()).toMatchSnapshot()
    })
    it("faqat reorder huquqi + yopiq kassa", () => {
        state.params = { id: "7" }
        state.actions = new Set(["manager_flights_control"])
        fill()
        lookups[`${MANAGERS_TRIPS}/7`] = { driver_name: "Ali", vehicle_number: "01A", vehicle: 9, cash_closed: true, rejected_advance: { amount: 5, reason: "x" } }
        const { container } = render(<ManagerReys />)
        expect(snap(container)).toMatchSnapshot()
    })
    it("filtr: kind=empty, tartiblash, sahifa", () => {
        state.params = { id: "7" }
        state.search = { kind: "empty", ordering: "date", page: 2, page_size: 10, client: undefined }
        state.actions = new Set(all)
        fill()
        const { container } = render(<ManagerReys />)
        expect(snap(container)).toMatchSnapshot()
        expect(calls).toMatchSnapshot()
    })
    it("tanlov: edit/delete/approve/leg-pay/image tugmalari", () => {
        state.params = { id: "7" }
        state.actions = new Set(all)
        fill()
        const { container, rerender } = render(<ManagerReys />)
        fireEvent.click(container.querySelector('[data-row="2"] [data-b="edit"]')!)
        fireEvent.click(container.querySelector('[data-row="2"] [data-b="del"]')!)
        expect(useGlobalStore.getState().dataMap[MANAGERS_ORDERS]).toMatchSnapshot()
        container.querySelectorAll('[data-row="1"] [data-a="action"] button').forEach((b) => fireEvent.click(b))
        container.querySelectorAll('[data-row="2"] [data-a="action"] button').forEach((b) => fireEvent.click(b))
        container.querySelectorAll('[data-row="3"] [data-a="action"] button').forEach((b) => fireEvent.click(b))
        const a = colsArgs.current as unknown as Record<"onLegPay" | "onExtraPay" | "onImageClick", (...x: unknown[]) => void>
        a.onLegPay({ id: 11 })
        a.onExtraPay({ order: 2 })
        a.onImageClick([{ id: 1, image: "/a.jpg" }])
        rerender(<ManagerReys />)
        expect(snap(container)).toMatchSnapshot()
        expect(openModal.mock.calls).toMatchSnapshot()
        expect(swap.mock.calls).toMatchSnapshot()
        // qo'shish tugmasi
        const add = Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.includes("actions.add"))
        fireEvent.click(add!)
        expect(openModal.mock.calls).toMatchSnapshot()
    })
})
