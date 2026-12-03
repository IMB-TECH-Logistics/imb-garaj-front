// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { useForm } from "react-hook-form"

vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string) => {
        if (url.includes("warehouse") || url.includes("WAREHOUSE") || !url.includes("/7"))
            return {
                data: {
                    results: [
                        { id: 1, name: "Moy", unit_name: "l", is_serialized: false },
                        { id: 2, name: "Shina", unit_name: "dona", is_serialized: true },
                    ],
                },
            }
        return { data: { axles: [{ dual: true }, { dual: false }] } }
    },
}))
vi.mock("@/constants/useUser", () => ({ useHasAction: () => true }))
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({}) }))
vi.mock("react-i18next", async (orig) => ({
    ...(await orig<object>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))

import WarehouseLines from "../warehouse-lines"
import type { ExpenseForm, LineValues } from "../types"
import type { LineCheckResult } from "../use-line-check"

const lotsA = [
    { id: 11, lot_number: "L1", expires_at: "2999-01-01", qty_left: 5, factory_number: null, condition: null },
    { id: 12, lot_number: "L2", expires_at: "2000-01-01", qty_left: 5, factory_number: null, condition: null },
]
const lotsB = [
    { id: 21, lot_number: "S1", expires_at: null, qty_left: 1, factory_number: "F-1", condition: "new" },
    { id: 22, lot_number: "S2", expires_at: null, qty_left: 1, factory_number: "F-2", condition: "used" },
]

const mkCheck = (
    lines: LineValues[],
    over: Partial<{ product: boolean; lot: boolean; quantity: boolean; stock: boolean }>[] = [],
) =>
    ({
        checks: lines.map((_, i) => ({ product: false, lot: false, quantity: false, stock: false, ...over[i] })),
        lotsOf: (id: number) => (id === 1 ? lotsA : id === 2 ? lotsB : undefined),
        availableOf: (l: { qty_left: number }) => l.qty_left,
        isAuto: (l: LineValues) => l.product === 1,
        isSerialized: (id: number) => id === 2,
    }) as unknown as LineCheckResult

const Wrap = ({
    items,
    vehicle = 7,
    over,
    current = null,
}: {
    items: LineValues[]
    vehicle?: number | null
    over?: Parameters<typeof mkCheck>[1]
    current?: never
}) => {
    const form = useForm<ExpenseForm>({
        defaultValues: { vehicle, items } as ExpenseForm,
    })
    return <WarehouseLines form={form} current={current} check={mkCheck(items, over)} />
}

beforeAll(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} })
})
afterEach(cleanup)

const snap = (el: React.ReactElement) => expect(render(el).container.innerHTML).toMatchSnapshot()
const line = (p: Partial<LineValues>): LineValues => ({ product: null, lot: null, quantity: "", odometer: "", position: "", ...p })

describe("WarehouseLines render snapshot", () => {
    it("bo'sh", () => snap(<Wrap items={[]} />))
    it("tanlanmagan qator", () => snap(<Wrap items={[line({})]} />))
    it("avto (partiyasiz) qator", () => snap(<Wrap items={[line({ product: 1, quantity: "2" })]} />))
    it("serialli qator + pozitsiya", () =>
        snap(<Wrap items={[line({ product: 2, lot: 21, odometer: "1000", position: "1LO" })]} />))
    it("serialli, mashinasiz", () => snap(<Wrap vehicle={null} items={[line({ product: 2, lot: 22 })]} />))
    it("xatolar va zaxira xatosi", () =>
        snap(
            <Wrap
                items={[line({ product: 1, quantity: "99" }), line({ product: 2 })]}
                over={[{ quantity: true, stock: true }, { lot: true, product: true }]}
            />,
        ))
})
