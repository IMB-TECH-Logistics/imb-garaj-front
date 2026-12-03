// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
    search: {} as Record<string, unknown>,
    me: { id: 1 } as unknown,
    actions: { manager_cashflow_view: true, manager_cashflow_control: true } as Record<string, boolean>,
    pending: undefined as unknown,
    drivers: undefined as unknown,
    vehicles: undefined as unknown,
    tx: undefined as unknown,
    txLoading: false,
    rangeReady: true,
    navigate: vi.fn(),
    openModal: vi.fn(),
    setSelected: vi.fn(),
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("@tanstack/react-router", () => ({
    useSearch: () => state.search,
    useNavigate: () => state.navigate,
}))
vi.mock("@/constants/useUser", () => ({
    useUser: () => ({ data: state.me }),
    useHasAction: (a: string) => !!state.actions[a],
}))
vi.mock("@/hooks/useModal", () => ({
    useModal: (k: string) => ({ openModal: () => state.openModal(k) }),
}))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, opts?: { params?: unknown; enabled?: boolean }) => {
        if (url.includes("pending")) return { data: state.pending }
        if (url.includes("selectable")) return { data: state.vehicles }
        if (url.includes("balance")) return { data: state.drivers }
        return { data: state.tx, isLoading: state.txLoading, __o: opts }
    },
}))
vi.mock("@/components/as-params/date-picker-range", () => ({
    useDefaultRangeApplied: () => state.rangeReady,
}))
vi.mock("@/components/custom/forbidden", () => ({ default: () => <i>forbidden</i> }))
vi.mock("@/components/custom/table-actions", () => ({
    default: (p: { onEdit: () => void; onDelete: () => void }) => (
        <span>
            <button onClick={p.onEdit}>edit</button>
            <button onClick={p.onDelete}>del</button>
        </span>
    ),
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: {
        loading?: boolean
        data?: { id: number; through: string }[]
        rowAction?: (r: unknown) => ReactNode
        head?: ReactNode
        paginationProps?: unknown
    }) => (
        <div data-loading={String(!!p.loading)} data-pag={JSON.stringify(p.paginationProps)}>
            {p.head}
            {(p.data ?? []).map((r) => (
                <p key={r.id}>
                    {r.id}:{p.rowAction ? p.rowAction(r) : "noaction"}
                </p>
            ))}
        </div>
    ),
}))
vi.mock("../transaction-cols", () => ({ useTransactionCols: () => [] }))
vi.mock("../logs", () => ({ default: (p: { switcher: ReactNode }) => <div>logs{p.switcher}</div> }))
vi.mock("../requests", () => ({ default: (p: { switcher: ReactNode }) => <div>requests{p.switcher}</div> }))
vi.mock("../report", () => ({ default: (p: { switcher: ReactNode }) => <div>report{p.switcher}</div> }))
vi.mock("../kassa-modals", () => ({
    KassaModals: (p: { selected: unknown }) => <u>modals:{JSON.stringify(p.selected)}</u>,
}))
vi.mock("../kassa-sidebar", () => ({
    KassaSidebar: (p: Record<string, unknown>) => {
        const plain: Record<string, unknown> = {}
        for (const [k, v] of Object.entries(p)) if (typeof v !== "function" && k !== "driversRef") plain[k] = v
        const f = p as Record<string, (...a: unknown[]) => void>
        return (
            <aside>
                {JSON.stringify(plain)}
                <button onClick={() => f.handleSummaryGroup!("income", { from_date: "a", to_date: "b" })}>sg</button>
                <button onClick={() => f.handleSummaryKind!("card")}>sk</button>
                <button onClick={() => f.handleSummaryDrivers!()}>sd</button>
                <button onClick={() => f.goToRequests!()}>gr</button>
                <button onClick={() => f.handleDriverClick!({ id: 3 })}>dc</button>
                <button onClick={() => f.handleDriverClick!({})}>dn</button>
                <button onClick={() => f.openExpense!()}>oe</button>
                <button onClick={() => f.openTopUp!()}>ot</button>
                <button onClick={() => f.openTransfer!()}>otr</button>
                <button onClick={() => f.openRequest!()}>orq</button>
            </aside>
        )
    },
}))
vi.mock("../transactions-head", () => ({
    TransactionsHead: (p: Record<string, unknown>) => {
        const f = p as Record<string, (...a: unknown[]) => void>
        const plain: Record<string, unknown> = {}
        for (const [k, v] of Object.entries(p))
            if (typeof v !== "function" && k !== "viewSwitcher") plain[k] = v
        return (
            <header>
                {JSON.stringify(plain)}
                {p.viewSwitcher as ReactNode}
                <button onClick={() => f.clearGroupFilter!()}>cg</button>
                <button onClick={() => f.clearDriverFilter!()}>cd</button>
                <button onClick={() => f.handleKindChange!("cash")}>kc</button>
                <button onClick={() => f.handleKindChange!("all")}>ka</button>
                <button onClick={() => f.handleTypeChange!("1")}>tc</button>
                <button onClick={() => f.handleTypeChange!("all")}>ta</button>
            </header>
        )
    },
}))

import Kassa from "../index"

const tx = {
    total_pages: 3,
    results: [
        { id: 1, through: "checkout" },
        { id: 2, through: "transfer" },
        { id: 3, through: "order" },
    ],
}

beforeEach(() => {
    state.search = {}
    state.me = { id: 1 }
    state.actions = { manager_cashflow_view: true, manager_cashflow_control: true }
    state.pending = { requests: 2, order_cashflows: 1 }
    state.drivers = [
        { id: 1, full_name: "Bek", balance: "100" },
        { id: 2, full_name: "Ali", balance: "500" },
        { id: 3, full_name: "Aaa", balance: "100" },
    ]
    state.vehicles = [{ id: 9, name: "01A" }]
    state.tx = tx
    state.txLoading = false
    state.rangeReady = true
    state.navigate = vi.fn()
    state.openModal = vi.fn()
})
afterEach(cleanup)

const click = (c: HTMLElement, name: string) => {
    const b = Array.from(c.querySelectorAll("button")).find((x) => x.textContent === name)!
    act(() => {
        fireEvent.click(b)
    })
}
const lastSearch = () => (state.navigate.mock.calls.at(-1)![0] as { search: unknown }).search

describe("Kassa snapshot", () => {
    it("me yo'q", () => {
        state.me = undefined
        const { container } = render(<Kassa />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("ruxsat yo'q", () => {
        state.actions = {}
        const { container } = render(<Kassa />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("tranzaksiyalar (boshqaruv bilan)", () => {
        const { container } = render(<Kassa />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("tranzaksiyalar (boshqaruvsiz, yuklanmoqda, bo'sh)", () => {
        state.actions = { manager_cashflow_view: true }
        state.txLoading = true
        state.tx = undefined
        state.drivers = undefined
        state.vehicles = undefined
        state.pending = undefined
        const { container } = render(<Kassa />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("filtrlar bilan", () => {
        state.search = { driver: "2", type: "-1", tx_kind: "card", group: "income", page: 2, tx_search: "q", ordering: "-id" }
        const { container } = render(<Kassa />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("noto'g'ri filtr qiymatlari", () => {
        state.search = { type: "x", tx_kind: "y", group: "zzz" }
        const { container } = render(<Kassa />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it.each(["logs", "requests", "report"])("ko'rinish %s", (v) => {
        state.search = { kassa_view: v }
        const { container } = render(<Kassa />)
        expect(container.innerHTML).toMatchSnapshot()
    })
})

describe("Kassa handlerlar", () => {
    it("sidebar handlerlari", () => {
        state.search = { page: 4, from_date: "x", kassa_view: "logs", driver: "3" }
        const { container } = render(<Kassa />)
        click(container, "sg")
        expect(lastSearch()).toMatchSnapshot()
        click(container, "sk")
        expect(lastSearch()).toMatchSnapshot()
        click(container, "gr")
        expect(lastSearch()).toMatchSnapshot()
        click(container, "dc")
        expect(lastSearch()).toMatchSnapshot()
        state.navigate.mockClear()
        click(container, "dn")
        expect(state.navigate).not.toHaveBeenCalled()
        for (const n of ["oe", "ot", "otr", "orq"]) click(container, n)
        expect(state.openModal.mock.calls).toMatchSnapshot()
    })
    it("driver bosilsa boshqasi tanlanadi", () => {
        state.search = { driver: "2" }
        const { container } = render(<Kassa />)
        click(container, "dc")
        expect(lastSearch()).toMatchSnapshot()
    })
    it("head handlerlari", () => {
        state.search = { page: 4, driver: "2", group: "income" }
        const { container } = render(<Kassa />)
        for (const n of ["cg", "cd", "kc", "ka", "tc", "ta"]) {
            click(container, n)
            expect(lastSearch()).toMatchSnapshot()
        }
    })
    it("tab almashtirish", async () => {
        state.search = { kassa_view: "logs", page: 2, ordering: "x" }
        const { container } = render(<Kassa />)
        const tab = Array.from(container.querySelectorAll("button")).find((b) => b.textContent === "kassa.requests_tab")!
        act(() => {
            fireEvent.mouseDown(tab)
            fireEvent.click(tab)
            fireEvent.keyDown(tab, { key: "Enter" })
            fireEvent.focus(tab)
        })
        expect(state.navigate.mock.calls).toMatchSnapshot()
    })
    it("drivers highlight 1500ms dan keyin o'chadi", () => {
        vi.useFakeTimers()
        const { container } = render(<Kassa />)
        click(container, "sd")
        expect(container.querySelector("aside")!.textContent).toContain('"driversHighlight":true')
        act(() => {
            vi.advanceTimersByTime(1600)
        })
        expect(container.querySelector("aside")!.textContent).toContain('"driversHighlight":false')
        vi.useRealTimers()
    })
    it("edit/delete selected va modal", () => {
        const { container } = render(<Kassa />)
        click(container, "edit")
        expect(container.querySelector("u")!.textContent).toBe('modals:{"id":1,"through":"checkout"}')
        const dels = Array.from(container.querySelectorAll("button")).filter((b) => b.textContent === "del")
        act(() => {
            fireEvent.click(dels[1]!)
        })
        expect(container.querySelector("u")!.textContent).toBe('modals:{"id":2,"through":"transfer"}')
        expect(state.openModal.mock.calls).toEqual([["checkout-edit"], ["checkout-delete"]])
    })
})
