// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

// G-104: «Haydovchi oyligini ko'rish» ruxsati yo'q — yopish oynasida oylik qatori yo'q, «oladi/beradi» serverdagi net dan
let preview: Record<string, unknown> = {}

vi.mock("react-i18next", async (orig) => ({ ...(await orig<typeof import("react-i18next")>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("@/hooks/useGet", () => ({ useGet: (url: string) => ({ data: url.includes("close-preview") ? preview : [] }) }))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ isOpen: true, closeModal: vi.fn(), openModal: vi.fn() }) }))
vi.mock("@/pages/home/managers/managers-trips/close-date-field", () => ({ default: () => null }))
vi.mock("@/pages/home/managers/managers-trips/split-preview", () => ({ default: () => null }))
vi.mock("../modal-save", () => ({ Save: ({ label }: { label: string }) => <button type="submit">{label}</button> }))
vi.mock("../api", async (orig) => ({ ...(await orig<typeof import("../api")>()), useKassaPost: () => ({ mutate: vi.fn(), isPending: false }) }))

import { CloseTripModal } from "../modals"

afterEach(cleanup)

const trip = { id: 7, driver_name: "Ali", plate: "01A" } as never
const base = { trip: 7, driver: 1, given: 1000, earned: 200, spent: 0, due: 700, expenses: [], other_expenses: [], other_spent: 0 }

describe("G-104: CloseTripModal oylik ko'rinishi ruxsatga bog'liq", () => {
    it("ruxsat yo'q: oylik qatori chiqmaydi, oladi summasi net dan (700 - 300 = 400)", () => {
        preview = { ...base, net: 400, salary_hidden: true }
        render(<CloseTripModal trip={trip} />)
        expect(screen.queryByText("fin.kv2.salary_by_trips")).toBeNull()
        expect(screen.getByText("fin.kv2.takes_cap")).toBeTruthy()
        expect(screen.getByText(/^400 page\.som$/)).toBeTruthy()
        expect(screen.getByText("fin.kv2.close_and_send")).toBeTruthy() // yopish tugmasi bor
    })

    it("ruxsat bor: oylik qatori va bir xil net", () => {
        preview = { ...base, salary_default: 300, net: 400 }
        render(<CloseTripModal trip={trip} />)
        expect(screen.getByText("fin.kv2.salary_by_trips")).toBeTruthy()
        expect(screen.getByText("-300")).toBeTruthy()
        expect(screen.getByText(/^400 page\.som$/)).toBeTruthy()
    })
})
