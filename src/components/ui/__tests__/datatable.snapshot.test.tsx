// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import type { ColumnDef } from "@tanstack/react-table"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DataTable } from "../datatable"

const navigate = vi.fn()
let searchState: Record<string, unknown> = {}

vi.mock("@tanstack/react-router", () => ({
    useNavigate: () => navigate,
    useSearch: () => searchState,
    Link: ({ children }: { children?: unknown }) => children,
}))
vi.mock("react-i18next", () => ({
    useTranslation: () => ({ t: (k: string) => k, i18n: { language: "uz" } }),
    initReactI18next: { type: "3rdParty", init: () => undefined },
}))
vi.mock("@/constants/useUser", () => ({ useHasAction: () => true }))
vi.mock("@/components/custom/tenant-column", () => ({
    useTenantColumns: (columns: unknown) => columns,
}))

interface Row { id: number; name: string; amount: number }
const columns: ColumnDef<Row>[] = [
    { accessorKey: "name", header: "Nomi" },
    { accessorKey: "amount", header: "Summa" },
]
const rows: Row[] = [
    { id: 1, name: "Birinchi", amount: 100 },
    { id: 2, name: "Ikkinchi", amount: 250 },
    { id: 3, name: "Uchinchi", amount: 7 },
]

afterEach(() => {
    cleanup()
    searchState = {}
})

describe("DataTable render snapshot", () => {
    it("yuklanish", () => {
        const { container } = render(<DataTable<Row> data={undefined} columns={columns} loading skeletonRowCount={3} />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("ma'lumot bilan", () => {
        const { container } = render(<DataTable<Row> data={rows} columns={columns} numeration selecteds_row selecteds_count />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("ma'lumot + amallar + sahifalash", () => {
        searchState = { page: "1" }
        const { container } = render(
            <DataTable<Row>
                data={rows}
                columns={columns}
                onEdit={() => undefined}
                onDelete={() => undefined}
                rowColor={() => "bg-red-100"}
                paginationProps={{ totalPages: 3 } as never}
                head={<h1>Sarlavha</h1>}
            />,
        )
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("tartiblash URL dan (manualSorting)", () => {
        searchState = { ordering: "-amount" }
        const { container } = render(<DataTable<Row> data={rows} columns={columns} manualSorting viewAll />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("bo'sh", () => {
        const { container } = render(<DataTable<Row> data={[]} columns={columns} />)
        expect(container.innerHTML).toMatchSnapshot()
    })
})
