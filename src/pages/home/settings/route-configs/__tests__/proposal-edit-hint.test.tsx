// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

// H22: tahrir oynasidagi «Tashqi tizimdan kelgan narx» matni [object Object] chiqmasligi kerak
// (formatMoney JSX qaytaradi, i18n interpolyatsiyasi uni matnga aylantira olmaydi).
const state = vi.hoisted(() => ({
    target: { directionId: 1, proposal: { id: 5, price: "1750000" as string | number, valid_from: null } },
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({
        t: (k: string, o?: Record<string, unknown>) => (k === "form.dm_proposal_edit_hint" ? `HINT[${String(o?.incoming)}]` : k),
    }),
}))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ closeModal: vi.fn(), openModal: vi.fn() }) }))
vi.mock("@/store/global-store", () => ({
    useGlobalStore: () => ({ getData: () => state.target, setData: vi.fn() }),
}))
vi.mock("./../proposal-shared", async (orig) => ({
    ...(await orig<typeof import("../proposal-shared")>()),
    useProposalActions: () => ({ approve: vi.fn(), reject: vi.fn(), busy: false }),
}))
vi.mock("@/components/custom/modal", () => ({ default: (p: { children: ReactNode }) => <div>{p.children}</div> }))
vi.mock("@/components/form/date-picker", () => ({ FormDatePicker: () => null }))
vi.mock("@/components/form/number-input", () => ({ FormNumberInput: () => null }))

import { ProposalEditModal } from "../proposal"

afterEach(cleanup)

describe("ProposalEditModal hint", () => {
    it("narx matn sifatida chiqadi, [object Object] emas", () => {
        render(<ProposalEditModal />)
        const text = screen.getByText(/HINT\[/).textContent ?? ""
        expect(text).not.toContain("[object Object]")
        expect(text).toBe("HINT[1 750 000]")
    })
    it("son ko'rinishidagi narx ham to'g'ri", () => {
        state.target = { directionId: 1, proposal: { id: 5, price: 2600, valid_from: null } }
        render(<ProposalEditModal />)
        expect(screen.getByText(/HINT\[/).textContent).toBe("HINT[2 600]")
    })
})
