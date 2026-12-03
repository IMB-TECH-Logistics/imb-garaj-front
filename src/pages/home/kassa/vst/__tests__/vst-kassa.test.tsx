// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H21): VstKassa bo'linishidan oldingi xulqni qotiruvchi snapshot + handler testi.
// Pul yubormaydi (faqat GET + modal ochish) — SUBMIT shart emas; hook va GET so'rov ketma-ketligi qotirilgan.
const state = vi.hoisted(() => ({
    search: {} as Record<string, unknown>,
    actions: {} as Record<string, boolean>,
    gets: {} as Record<string, unknown>,
    overviewError: false,
    summaryError: false,
    events: [] as string[],
    getCalls: [] as unknown[][],
    navigate: vi.fn(),
    modalOpen: [] as string[],
    refetch: [] as string[],
    switcher: undefined as ReactNode,
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => { state.events.push("t"); return { t: (k: string) => k } },
}))
vi.mock("@tanstack/react-router", () => ({
    useSearch: () => { state.events.push("search"); return state.search },
    useNavigate: () => { state.events.push("navigate"); return state.navigate },
}))
vi.mock("@/constants/useUser", () => ({
    useUser: () => { state.events.push("user"); return { data: { first_name: "Ali", last_name: "Valiyev" } } },
    useHasAction: (k: string | string[]) => {
        const key = Array.isArray(k) ? k.join(",") : k
        state.events.push(`action:${key}`)
        return Array.isArray(k) ? k.some((x) => state.actions[x]) : !!state.actions[k]
    },
}))
vi.mock("@/hooks/useModal", () => ({
    useModal: (k: string) => { state.events.push(`modal:${k}`); return { openModal: () => state.modalOpen.push(k) } },
}))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o?: Record<string, unknown>) => {
        state.events.push(`get:${url}`); state.getCalls.push([url, o])
        const isOv = url === "checkout/kassa/overview"
        const isSum = url === "checkout/kassa/summary"
        return {
            data: state.gets[url],
            isError: isOv ? state.overviewError : isSum ? state.summaryError : false,
            refetch: () => state.refetch.push(url),
        }
    },
}))
vi.mock("@/components/as-params/date-picker-range", () => ({ default: (p: { from: string; to: string }) => <i data-range={`${p.from}|${p.to}`} /> }))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { modalKey: string; title: string; size?: string; children: ReactNode }) => <section data-modal={`${p.modalKey}|${p.title}|${p.size}`}>{p.children}</section>,
}))
vi.mock("../payer-report", () => ({ default: (p: { switcher: ReactNode }) => { state.switcher = p.switcher; return <div data-report>{p.switcher}</div> } }))
vi.mock("../payment-requests", () => ({ default: (p: { switcher: ReactNode }) => { state.switcher = p.switcher; return <div data-req>{p.switcher}</div> } }))
vi.mock("../request-modal", () => ({ default: () => <i data-reqmodal />, VST_REQUEST_MODAL: "vst-request" }))
vi.mock("../garage-modal", () => ({ default: (p: { modalKey: string; kind: string }) => <i data-garage={`${p.modalKey}|${p.kind}`} /> }))
vi.mock("../../v2/overview-state", () => ({
    OverviewState: (p: { bare?: boolean; error: boolean; onRetry: () => void }) => <button type="button" data-ovstate={`${p.bare}|${p.error}`} onClick={p.onRetry}>retry</button>,
}))

import VstKassa from "../index"

const overview = {
    mode: "x", started_at: null, total: "1500000",
    garage: { id: 1, name: "G", balance: "1000000" },
    drivers: {
        id: 2, total: "500000", computed_total: "450000",
        items: [
            { driver_id: 7, full_name: "Karim", trip_id: 1, balance: "300000" },
            { driver_id: 8, full_name: "Salim", trip_id: 2, balance: "-50000" },
        ],
    },
    payers: [], pending_requests: { count: 3, sum: "0" },
}
const summary = {
    from_date: "2026-11-01", to_date: "2026-11-30", started_at: "2026-01-05T08:30:00",
    start_balance: "100000",
    income: { total: "900000", by_kind: { advance_from_payer: "400000", driver_cash_income: "300000", garage_income: "150000", advance_other: "30000", other_income: "20000" } },
    outcome: { total: "700000", by_kind: { driver_cash_expense: "400000", garage_expense: "250000", other_expense: "50000" } },
    end_balance: "300000", residue: { garage: "200000", drivers: "100000" },
    payer_paid: [{ user_id: 4, name: "Pyr", to_drivers: "1000", expenses: "2000", total: "3000", count: 2 }],
}
const ledger = {
    balance: "123000",
    rows: [
        { id: 1, date: "2026-11-02T10:00:00", trip_id: 1, action: 2, category: null, comment: "izoh", amount: "50000", balance: "50000" },
        { id: null, date: "2026-11-03T10:00:00", trip_id: 1, action: "settlement", category: null, comment: null, amount: "-20000", balance: null },
        { id: 3, date: "2026-11-04T10:00:00", trip_id: 1, action: 1, category: "Yoqilgi", comment: null, amount: "-1000", balance: "29000" },
    ],
}
const dump = (c: HTMLElement) => c.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"|data-state="[^"]*"/g, "")
const mount = () => render(<VstKassa />)

beforeEach(() => {
    Object.assign(state, {
        search: {}, actions: { kassa_payment_requests_view: true, kassa_payment_requests_control: true, manager_cashflow_control: true },
        gets: { "checkout/kassa/overview": overview, "checkout/kassa/summary": summary }, overviewError: false, summaryError: false,
        events: [], getCalls: [], modalOpen: [], refetch: [], switcher: undefined,
    })
    state.navigate.mockClear()
})
afterEach(cleanup)

describe("VstKassa (CLEAN-44 H21)", () => {
    it("snapshot: to'liq ko'rinish, so'rovlar ro'yxati", () => {
        const { container } = mount()
        expect(dump(container)).toMatchSnapshot()
    })
    it("snapshot: hisobot ko'rinishi + sana filtri", () => {
        state.search = { vst_view: "report", from_date: "2026-11-01", to_date: "2026-11-30" }
        const { container } = mount()
        expect(dump(container)).toMatchSnapshot()
    })
    it("snapshot: ruxsatsiz (faqat to'lovchi) + faqat kerakli tugmalar", () => {
        state.actions = {}
        const { container } = mount()
        expect(dump(container)).toMatchSnapshot()
        cleanup()
        state.actions = { manager_cashflow_view: true }
        expect(dump(mount().container)).toMatchSnapshot()
    })
    it("snapshot: kichik qiymatlar yo'q, mismatch yo'q, payer_paid bo'sh", () => {
        state.gets = {
            "checkout/kassa/overview": { ...overview, drivers: { ...overview.drivers, computed_total: "500000" } },
            "checkout/kassa/summary": { ...summary, started_at: null, payer_paid: [], income: { total: "1", by_kind: {} }, outcome: { total: "2", by_kind: {} } },
        }
        const { container } = mount()
        expect(dump(container)).toMatchSnapshot()
    })
    it("snapshot: ma'lumot yo'q / xato (OverviewState), retry ikkala refetch", () => {
        state.gets = {}
        const { container } = mount()
        expect(dump(container)).toMatchSnapshot()
        fireEvent.click(container.querySelector("[data-ovstate]") as HTMLElement)
        expect(state.refetch).toEqual(["checkout/kassa/overview", "checkout/kassa/summary"])
        cleanup()
        state.overviewError = true
        expect(dump(mount().container)).toMatchSnapshot()
    })
    it("haydovchi bosilganda ledger GET + modal ochiladi; snapshot", () => {
        state.gets = { ...state.gets, "checkout/kassa/drivers/7/ledger": ledger }
        const { container } = mount()
        expect(state.getCalls.at(-1)).toEqual(["checkout/kassa/drivers/undefined/ledger", { enabled: false }])
        fireEvent.click(screen.getByText("Karim"))
        expect(state.modalOpen).toEqual(["vst-driver-ledger"])
        expect(state.getCalls.at(-1)).toEqual(["checkout/kassa/drivers/7/ledger", { enabled: true }])
        expect(dump(container)).toMatchSnapshot()
    })
    it("tugmalar modal ochadi; tab navigatsiyasi", () => {
        mount()
        const btn = (name: string) => screen.getAllByText(name).map((e) => e.closest("button")).find(Boolean) as HTMLElement
        fireEvent.click(btn("vst.new_request"))
        fireEvent.click(btn("vst.garage_income"))
        fireEvent.click(btn("vst.garage_expense"))
        expect(state.modalOpen).toEqual(["vst-request", "vst-garage-income", "vst-garage-expense"])
        fireEvent.mouseDown(screen.getAllByRole("tab").find((b) => b.textContent === "vst.report_tab") as HTMLElement, { button: 0, ctrlKey: false })
        expect(state.navigate.mock.calls).toEqual([[{ search: { vst_view: "report", page: undefined } }]])
    })
    it("GET so'rovlari va hook tartibi", () => {
        state.search = { from_date: "2026-11-01", to_date: "2026-11-30" }
        mount()
        expect(state.getCalls).toEqual([
            ["checkout/kassa/overview", { enabled: true }],
            ["checkout/kassa/summary", { params: { from_date: "2026-11-01", to_date: "2026-11-30" }, enabled: true }],
            ["checkout/kassa/drivers/undefined/ledger", { enabled: false }],
        ])
        expect(state.events.slice(0, 14)).toMatchSnapshot()
    })
})
