// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
    search: {} as Record<string, unknown>,
    profile: undefined as Record<string, unknown> | undefined,
    hasApprove: false,
    payers: undefined as unknown,
    preview: undefined as unknown,
    previewLoading: false,
    reports: undefined as unknown,
    detail: undefined as unknown,
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }))
vi.mock("@tanstack/react-router", () => ({ useSearch: () => state.search }))
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }))
vi.mock("@/constants/useUser", () => ({
    useUser: () => ({ data: state.profile }),
    useHasAction: () => state.hasApprove,
}))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ openModal: vi.fn() }) }))
vi.mock("@/hooks/usePost", () => ({ usePost: () => ({ mutate: vi.fn(), isPending: false }) }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string) => {
        if (url.endsWith("/preview")) return { data: state.preview, isLoading: state.previewLoading }
        if (url.includes("payer-reports/")) return { data: state.detail }
        if (url.includes("payer-reports")) return { data: state.reports }
        return { data: state.payers }
    },
}))
vi.mock("@/lib/today-iso", () => ({ todayDate: () => new Date(2026, 11, 3) }))
vi.mock("@/components/as-params/combobox", () => ({ ParamCombobox: () => <i>combobox</i> }))
vi.mock("@/components/as-params/date-picker-range", () => ({ default: () => <i>range</i> }))
vi.mock("@/components/download-as-excel", () => ({
    default: (p: { url: string }) => <i>excel:{p.url}</i>,
}))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { modalKey: string; title: ReactNode; children: ReactNode }) => (
        <section data-k={p.modalKey}>
            <h4>{p.title}</h4>
            {p.children}
        </section>
    ),
}))
vi.mock("../../decision-reject-modal", () => ({ default: () => <i>reject</i> }))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: {
        loading?: boolean
        columns: { header: string; accessorKey: string; cell?: (c: { row: { original: unknown } }) => ReactNode }[]
        data?: Record<string, unknown>[]
        head?: ReactNode
    }) => (
        <div data-loading={String(!!p.loading)}>
            {p.head}
            <table>
                <thead>
                    <tr>{p.columns.map((c) => <th key={c.accessorKey}>{c.header}</th>)}</tr>
                </thead>
                <tbody>
                    {(p.data ?? []).map((row, i) => (
                        <tr key={i}>
                            {p.columns.map((c) => (
                                <td key={c.accessorKey}>{c.cell ? c.cell({ row: { original: row } }) : null}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    ),
}))

import VstPayerReport from "../payer-report"

const row = (id: number, report: number | null) => ({
    id,
    paid_at: "2026-12-01T10:30:00Z",
    driver_name: id === 1 ? "Aliyev" : "",
    category: "Yoqilg'i",
    vehicle: id === 1 ? "01A123BC" : "",
    amount: "150000",
    creator_name: "Admin",
    comment: id === 1 ? "izoh" : "",
    payer_report: report,
})
const dataPreview = {
    total: "300000",
    count: 2,
    rows: [row(1, null), row(2, 7)],
    by_driver: [{ name: "Aliyev", amount: "150000" }],
    by_category: [{ name: "Yoqilg'i", amount: "300000" }],
}
const reportList = {
    results: [
        { id: 7, payer: 5, payer_name: "Kassir", from_date: "2026-12-01", to_date: "2026-12-03", total: "300000", status: 20, status_display: "Kutilmoqda" },
        { id: 8, payer: 9, payer_name: "Boshqa", from_date: "2026-11-01", to_date: "2026-11-30", total: "1000", status: 30, status_display: "Tasdiq" },
    ],
}

beforeEach(() => {
    state.search = { from_date: "2026-12-01", to_date: "2026-12-03" }
    state.profile = { id: 5, is_superuser: false, actions: ["kassa_payer_view"] }
    state.hasApprove = false
    state.payers = [{ id: 5, name: "Kassir" }]
    state.preview = undefined
    state.previewLoading = false
    state.reports = undefined
    state.detail = undefined
})
afterEach(cleanup)

describe("VstPayerReport snapshot", () => {
    it("yuklanish", () => {
        state.previewLoading = true
        const { container } = render(<VstPayerReport switcher={<b>sw</b>} />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("ma'lumot bilan (tasdiqlovchi)", () => {
        state.preview = dataPreview
        state.reports = reportList
        state.detail = { payer_name: "Kassir", from_date: "2026-12-01", to_date: "2026-12-03", total: "300000", rows: [row(1, 7), row(2, 7)] }
        state.hasApprove = true
        state.profile = { id: 1, is_superuser: true, actions: [] }
        state.payers = [{ id: 5, name: "Kassir" }, { id: 6, name: "Y" }]
        state.search = { ...state.search, rp_payer: 5 }
        const { container } = render(<VstPayerReport switcher={<b>sw</b>} />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("faqat to'lovchi, hisobotlar ro'yxati bilan", () => {
        state.preview = dataPreview
        state.reports = reportList
        const { container } = render(<VstPayerReport switcher={<b>sw</b>} />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("bo'sh (to'lovchi tanlanmagan)", () => {
        state.profile = { id: 1, is_superuser: true, actions: [] }
        state.payers = [{ id: 5, name: "A" }, { id: 6, name: "B" }]
        const { container } = render(<VstPayerReport switcher={<b>sw</b>} />)
        expect(container.innerHTML).toMatchSnapshot()
    })
})
