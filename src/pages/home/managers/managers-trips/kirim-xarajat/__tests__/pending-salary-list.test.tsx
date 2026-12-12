// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const calls: string[] = []
vi.mock("react-i18next", async (orig) => ({ ...(await orig<typeof import("react-i18next")>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("../use-salary-waive", () => ({
    useSalaryWaive: () => ({ waive: (o: number) => calls.push(`waive ${o}`), restore: (o: number) => calls.push(`restore ${o}`), pending: false }),
}))

import { PendingSalaryList } from "../pending-salary-list"

const row = { key: "s1", order: 1, route: "Toshkent → Qo'qon", date: "2026-12-11", amount: 600000, waived: false, canWaive: true }
const show = (over: object = {}, props: object = {}) =>
    render(<PendingSalaryList rows={[{ ...row, ...over }]} flows={[]} tripId={809} canControl locked={false} onEdit={() => undefined} {...props} />)

afterEach(() => { cleanup(); calls.length = 0 })

describe("PendingSalaryList", () => {
    it("«Oylik berilmaydi» bosilsa shu reys oyligi bekor qilinadi", () => {
        const { container } = show()
        expect(container.textContent!.replace(/\s/g, "")).toContain("-600000")
        expect(container.textContent).not.toContain("[object")
        fireEvent.click(screen.getByRole("button", { name: "trips.kirim.no_salary" }))
        expect(calls).toEqual(["waive 1"])
        expect(screen.queryByText("table.not_paid")).toBeNull()
    })
    it("bekor qilingan oylik qaytariladi", () => {
        show({ waived: true, amount: 0 })
        fireEvent.click(screen.getByRole("button", { name: "trips.kirim.restore_salary" }))
        expect(calls).toEqual(["restore 1"])
    })
    it("server hali tugmani qo'llamasa tugma chiqmaydi", () => {
        show({ canWaive: false })
        expect(screen.queryByRole("button")).toBeNull()
    })
    it("ruxsat yo'q -> tugma yo'q; aylanma yopiq -> tugma o'chiq", () => {
        show({}, { canControl: false })
        expect(screen.queryByRole("button")).toBeNull()
        cleanup()
        show({}, { locked: true })
        expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(true)
    })
})
