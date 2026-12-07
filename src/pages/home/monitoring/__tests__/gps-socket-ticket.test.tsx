// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"

// G-73 (GARAJ-07-SEC-25): jonli ulanish manzilida faqat bir martalik kalit (ticket) ketadi —
// user_id/JWT yo'q; har (qayta) ulanishdan oldin YANGI kalit olinadi.
const state = vi.hoisted(() => ({ tickets: 0, urls: [] as string[], sockets: [] as Array<{ onclose?: () => void; close: () => void }> }))

vi.mock("@/hooks/useGet", () => ({
    buildQueryKey: (url: string) => [url],
    getRequest: vi.fn(() => {
        state.tickets += 1
        return Promise.resolve({ url: "wss://gps.example/ws/live/", ticket: `t${state.tickets}` })
    }),
}))
vi.mock("@/lib/tenant-scope", () => ({ isAllTenantsMode: () => false }))

import { useGpsLiveSocket } from "../gps-socket"

class FakeSocket {
    onopen?: () => void
    onmessage?: (e: { data: string }) => void
    onclose?: () => void
    constructor(url: string) {
        state.urls.push(url)
        state.sockets.push(this)
    }
    close() {}
}

const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>

beforeEach(() => {
    vi.useFakeTimers()
    state.tickets = 0
    state.urls = []
    state.sockets = []
    vi.stubGlobal("WebSocket", FakeSocket)
    localStorage.setItem("user_id", "42")
})

afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    localStorage.clear()
})

describe("G-73: GPS soket — bir martalik kalit", () => {
    it("manzilda faqat ticket; user_id/token yo'q", async () => {
        renderHook(() => useGpsLiveSocket(true), { wrapper })
        await act(async () => { await Promise.resolve() })
        expect(state.urls).toEqual(["wss://gps.example/ws/live/?ticket=t1"])
        expect(state.urls[0]).not.toMatch(/user_id|pk=|token=|42/)
    })

    it("qayta ulanishda yangi kalit olinadi", async () => {
        renderHook(() => useGpsLiveSocket(true), { wrapper })
        await act(async () => { await Promise.resolve() })
        act(() => state.sockets[0]!.onclose?.())
        await act(async () => {
            vi.advanceTimersByTime(1000)
            await Promise.resolve()
        })
        expect(state.tickets).toBe(2)
        expect(state.urls[1]).toBe("wss://gps.example/ws/live/?ticket=t2")
    })
})
