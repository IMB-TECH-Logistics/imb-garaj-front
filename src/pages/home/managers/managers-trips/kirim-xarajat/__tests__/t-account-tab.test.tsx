// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

type Props = Record<string, unknown>
type Fn = (...a: unknown[]) => void
const state = vi.hoisted(() => ({
    captured: {} as Record<string, Props>,
    calls: [] as unknown[][],
    kassaMode: "" as string,
    kassaVersion: 1,
    closed: false,
    view: { avans: true, tushum: true, xarajat: true, oylik: true, zapravka: true } as Record<string, boolean>,
    balance: true,
    incomeRows: [] as unknown[],
    expenseRows: [] as unknown[],
    storeData: {} as Record<string, unknown>,
}))

const { log, stub } = vi.hoisted(() => {
    const log = (...a: unknown[]) => { state.calls.push(a) }
    const stub = (name: string, withChildren = false) => (p: Props) => {
        state.captured[name] = p
        const plain = Object.fromEntries(Object.entries(p).filter(([, v]) => typeof v !== "function" && v !== undefined))
        return <div data-stub={name} data-props={JSON.stringify(plain)}>{withChildren ? (p.children as ReactNode) : null}</div>
    }
    return { log, stub }
})

vi.mock("react-i18next", async (orig) => ({ ...(await orig<object>()), useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: (m: string) => log("toast.error", m) } }))
vi.mock("@/components/custom/modal", () => ({
    default: (p: Props) => { state.captured["Modal:" + String(p.modalKey)] = p; return <div data-modal={String(p.modalKey)} data-title={String(p.title)}>{p.children as ReactNode}</div> },
}))
vi.mock("@/components/custom/delete-modal", () => ({ default: stub("DeleteModal") }))
vi.mock("@/constants/useUser", () => ({ useUser: () => ({ data: { kassa_mode: state.kassaMode, kassa_version: state.kassaVersion } }) }))
vi.mock("@/hooks/useModal", () => ({ useModal: (key: string) => ({ openModal: () => log("open", key), closeModal: () => log("close", key) }) }))
vi.mock("@/store/global-store", () => {
    const useGlobalStore = () => ({ setData: (k2: string, v: unknown) => log("setData", k2, v), clearKey: (k2: string) => log("clearKey", k2) })
    useGlobalStore.getState = () => ({ getData: (k2: string) => state.storeData[k2] })
    return { useGlobalStore }
})
vi.mock("../../../manager-reys/extra-pay-modal", () => ({ default: stub("ExtraPayModal") }))
vi.mock("../../use-trip-cash-closed", () => ({ useTripCashClosed: () => state.closed }))
vi.mock("../../row-extras", () => ({
    ADVANCE_ACTION: 2, ADVANCE_DELETE_MODAL: "adv-del", ADVANCE_EDIT_MODAL: "adv-edit", ADVANCE_RETURN_MODAL: "adv-ret", SALARY_REQUEST_MODAL: "salary-req",
    AdvanceChangeModals: stub("AdvanceChangeModals"), SalaryRequestModal: stub("SalaryRequestModal"),
}))
vi.mock("../add-finance-form", () => ({ AddFinanceForm: stub("AddFinanceForm") }))
vi.mock("../add-from-t-account", () => ({ AddFromTAccount: stub("AddFromTAccount") }))
vi.mock("../avans-form", () => ({ AvansForm: stub("AvansForm") }))
vi.mock("../columns", () => ({ useExpenseCols: () => ["expCols"], useIncomeCols: () => ["incCols"] }))
vi.mock("../extra-delete-modal", () => ({ ExtraDeleteModal: stub("ExtraDeleteModal") }))
vi.mock("../mode-toggle", () => ({ ModeToggle: stub("ModeToggle") }))
vi.mock("../t-account-cashier-view", () => ({ CashierView: stub("CashierView") }))
vi.mock("../t-account-summary-row", () => ({ SummaryRow: stub("SummaryRow") }))
vi.mock("../t-account-two-columns", () => ({ TAccountTwoColumns: stub("TAccountTwoColumns") }))
vi.mock("../close-balance", () => ({ CloseBalanceStrip: stub("CloseBalanceStrip") }))
vi.mock("../t-account-access", async (orig) => ({
    ...(await orig<object>()),
    useSectionAccess: () => ({
        avans: { view: state.view.avans, control: true }, tushum: { view: state.view.tushum, control: true },
        xarajat: { view: state.view.xarajat, control: false }, oylik: { view: state.view.oylik, control: true },
        zapravka: { view: state.view.zapravka, control: true }, balance: state.balance, fuelTank: false,
    }),
}))
vi.mock("../use-close-preview", () => ({
    useClosePreview: (p: Props) => { log("closePreview", p); return { closePreview: undefined, salaryCardTotal: 7, salaryUnpaid: 0, pendingSalaryRows: [], extraSalaryRows: [1], profit: 9, carryAvans: 3, carryFrom: 4 } },
}))
vi.mock("../use-t-account-cols", () => ({ useTAccountCols: () => ({ moliyaTrip: { driver: 11 }, fuelUnit: "l", mixedCols: ["m"], zapravkaCols: ["z"] }) }))
vi.mock("../use-t-account-data", () => ({
    useTAccountData: () => ({
        tripStat: { income_uzs: 100, expense_uzs: 30 }, driverStat: { income_uzs: 50, expense_uzs: 10 }, isDriver: false,
        incomeData: { results: state.incomeRows }, expenseData: { results: state.expenseRows }, allExpenseData: { results: state.expenseRows },
    }),
}))
vi.mock("../use-extra-pay", () => ({
    useExtraPay: () => ({
        extraTarget: null, setExtraTarget: (v: unknown) => log("setExtraTarget", v), extraDelete: null,
        setExtraDelete: (v: unknown) => log("setExtraDelete", v), openExtraPay: () => log("openExtraPay"),
        extraDeleteModal: { openModal: () => log("extraDeleteModal.open"), closeModal: () => log("extraDeleteModal.close") },
        deletingExtra: false, removeExtra: () => log("removeExtra"),
    }),
}))
vi.mock("../use-kassa-sync", () => ({ useKassaSync: () => log("kassaSync") }))
vi.mock("../use-return-rows", () => ({
    useReturnRows: () => ({ returnRowsOf: () => [], returnRowAction: (r: unknown, a: string) => log("returnRowAction", r, a) }),
}))

import { TAccountTab } from "../t-account-tab"

const html = (p: Partial<Parameters<typeof TAccountTab>[0]> = {}) => {
    const { container } = render(<TAccountTab mode="aylanma" onToggle={() => undefined} tripId={5} {...p} />)
    return container.innerHTML
}
const fn = (name: string, prop: string) => state.captured[name]?.[prop] as Fn
beforeEach(() => { state.calls = []; state.captured = {} })
afterEach(() => {
    cleanup()
    Object.assign(state, {
        kassaMode: "", kassaVersion: 1, closed: false, balance: true, incomeRows: [], expenseRows: [], storeData: {},
        view: { avans: true, tushum: true, xarajat: true, oylik: true, zapravka: true },
    })
})

const inc = { id: 1, action: 1, category_code: "x", created: "2026-01-01", amount: 10 }
const adv = { id: 2, action: 2, created: "2026-01-03", amount: 20 }
const exp = { id: 3, action: -1, category_code: "fuel", payment_type_name: "o'tkazma", created: "2026-01-02", amount: 5 }
const cash = { id: 4, action: -1, category_code: "salary", created: "2026-01-02", amount: 8 }

describe("TAccountTab render", () => {
    it("bo'sh, ikki ustun (aylanma)", () => { expect(html()).toMatchSnapshot() })
    it("haydovchi rejimi", () => { expect(html({ mode: "haydovchi" })).toMatchSnapshot() })
    it("to'la ma'lumot", () => {
        state.incomeRows = [inc, adv]; state.expenseRows = [exp, cash]
        expect(html()).toMatchSnapshot()
    })
    it("kassir ko'rinishi (hideToggle), balans bilan", () => {
        state.incomeRows = [inc, adv]; state.expenseRows = [exp, cash]
        expect(html({ hideToggle: true })).toMatchSnapshot()
    })
    it("kassir ko'rinishi, balans huquqi yo'q", () => { state.balance = false; expect(html({ hideToggle: true })).toMatchSnapshot() })
    it("kassa v2 driver_cash + yopilgan", () => {
        state.kassaMode = "driver_cash"; state.kassaVersion = 2; state.closed = true
        expect(html()).toMatchSnapshot()
    })
    it("tripId yo'q", () => { expect(html({ tripId: undefined })).toMatchSnapshot() })
    it("avans ko'rinmasa birinchi ko'rinadigan bo'lim tanlanadi", () => {
        state.view.avans = false
        expect(html()).toMatchSnapshot()
        expect(state.captured.SummaryRow?.filter).toBe("tushum")
    })
    it("delete modal id'lari store'dan", () => {
        state.storeData = { "managers/incomes": { id: 77 } }
        expect(html()).toMatchSnapshot()
    })
})

describe("TAccountTab handlers", () => {
    it("startAdd: kalitni tozalaydi, preset qo'yadi, modal ochadi", () => {
        html()
        act(() => fn("TAccountTwoColumns", "startAdd")("xarajat", { category: "fuel", method: 2 }))
        expect(state.calls).toMatchSnapshot()
        expect(state.captured["Modal:t-hisob-add"]?.title).toBe("trips.kirim.fuel_up")
        expect(state.captured.AddFromTAccount?.presetCategoryCode).toBe("fuel")
        act(() => fn("TAccountTwoColumns", "startAdd")("tushum"))
        expect(state.captured["Modal:t-hisob-add"]?.title).toBe("page.add_income")
    })
    it("startEdit: ruxsat yo'q -> toast", () => {
        html()
        act(() => fn("TAccountTwoColumns", "startEdit")(exp))
        expect(state.calls).toMatchSnapshot()
    })
    it("startEdit: oddiy qator -> store + edit modal", () => {
        html()
        act(() => fn("TAccountTwoColumns", "startEdit")(inc))
        expect(state.calls).toMatchSnapshot()
        expect(state.captured.AddFinanceForm?.type).toBe("tushum")
    })
    it("startEdit: avans qatori", () => {
        html()
        act(() => fn("TAccountTwoColumns", "startEdit")(adv))
        expect(state.calls).toMatchSnapshot()
        expect(state.captured.AdvanceChangeModals?.row).toEqual(adv)
    })
    it("startEdit: qaytarilgan avans (return_id)", () => {
        html()
        const r = { id: 9, action: 1, return_id: 4 }
        act(() => fn("TAccountTwoColumns", "startEdit")(r))
        expect(state.calls).toMatchSnapshot()
    })
    it("startEdit: qo'shimcha oylik", () => {
        html()
        const r = { id: 8, action: -1, category_code: "salary", order: null, payment_type: null }
        act(() => fn("TAccountTwoColumns", "startEdit")(r))
        expect(state.calls).toMatchSnapshot()
        expect(state.captured.SalaryRequestModal?.editRow).toEqual(r)
        expect(state.captured.SalaryRequestModal?.driverId).toBe(11)
    })
    it("o'chirish handlerlari", () => {
        html()
        act(() => fn("TAccountTwoColumns", "handleDeleteIncome")(inc))
        act(() => fn("TAccountTwoColumns", "handleDeleteExpense")(cash))
        expect(state.calls).toMatchSnapshot()
    })
    it("kassir: extra tahrir/o'chirish va hisoblangan yig'indilar", () => {
        state.incomeRows = [inc, adv]; state.expenseRows = [exp, cash]
        html({ hideToggle: true })
        act(() => fn("CashierView", "onEditExtra")({ kind: "order", id: 1 }))
        act(() => fn("CashierView", "onDeleteExtra")({ kind: "leg", id: 2 }))
        expect(state.calls).toMatchSnapshot()
        expect(state.captured.CashierView?.latestAdvanceId).toBe(2)
    })
})
