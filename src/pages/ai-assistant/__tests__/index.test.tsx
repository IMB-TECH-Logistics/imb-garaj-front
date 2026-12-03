// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ChatMessage } from "../types"

const h = vi.hoisted(() => ({
    list: vi.fn(),
    messages: vi.fn(),
}))

vi.mock("../api", () => ({
    apiSource: {
        list: h.list,
        messages: h.messages,
        upload: vi.fn(),
        send: vi.fn(),
        follow: vi.fn(() => Promise.resolve()),
        cancel: vi.fn(() => Promise.resolve()),
        proposal: vi.fn(),
        sendFeature: vi.fn(),
        feedback: vi.fn(),
        shortcoming: vi.fn(),
        remove: vi.fn(),
        download: vi.fn(),
    },
    uid: (p: string) => `${p}-fixed`,
}))
vi.mock("@/constants/useUser", () => ({
    useUser: () => ({ data: { first_name: "Ali" } }),
    useHasAction: () => false,
}))
vi.mock("@/hooks/useGet", () => ({ useGet: () => ({ data: [], isLoading: false }) }))
vi.mock("@/hooks/usePost", () => ({ usePost: () => ({ mutate: vi.fn(), isPending: false }) }))
vi.mock("@/hooks/useDelete", () => ({ useDelete: () => ({ mutate: vi.fn(), isPending: false }) }))
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }))
vi.mock("react-i18next", () => ({
    useTranslation: () => ({ t: (k: string) => k }),
    initReactI18next: { type: "3rdParty", init: () => {} },
}))

import AiAssistant from "../index"

const msgs: ChatMessage[] = [
    { id: "m1", role: "user", parts: [{ type: "text", text: "Salom" }], createdAt: "2026-12-01T10:00:00Z" },
    { id: "m2", role: "assistant", parts: [{ type: "text", text: "Javob matni" }], createdAt: "2026-12-01T10:00:05Z" },
]

beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2026-12-02T12:00:00Z"))
    Object.defineProperty(window, "innerWidth", { value: 1200, configurable: true })
    window.HTMLElement.prototype.scrollTo = vi.fn() as never
})
afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.clearAllMocks()
})

describe("AiAssistant render", () => {
    it("yuklanish (royxat kutilmoqda)", () => {
        h.list.mockReturnValue(new Promise(() => {}))
        const { container } = render(<AiAssistant />)
        expect(container.innerHTML).toMatchSnapshot()
    })

    it("bosh (royxat bo'sh)", async () => {
        h.list.mockResolvedValue([])
        const { container } = render(<AiAssistant />)
        await waitFor(() => expect(h.list).toHaveBeenCalled())
        await Promise.resolve()
        expect(container.innerHTML).toMatchSnapshot()
    })

    it("ma'lumot bilan (suhbat ochilgan)", async () => {
        h.list.mockResolvedValue([{ id: "c1", title: "Birinchi suhbat", updatedAt: "2026-12-02T09:00:00Z" }])
        h.messages.mockResolvedValue(msgs)
        const { container, findByText } = render(<AiAssistant />)
        fireEvent.click(await findByText("Birinchi suhbat"))
        await findByText("Javob matni")
        expect(container.innerHTML).toMatchSnapshot()
    })
})
