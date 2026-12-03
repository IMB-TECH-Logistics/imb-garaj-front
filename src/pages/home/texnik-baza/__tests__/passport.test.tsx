// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H17): PassportPage bo'linishidan oldingi xulqni qotiruvchi snapshot testi.
// Pul/forma yuboradigan joy yo'q (faqat GET; biriktirish dialogi mock — o'z testi bor/alohida) — SUBMIT testi shart emas.
const state = vi.hoisted(() => ({
    data: undefined as unknown,
    loading: false,
    error: undefined as unknown,
    forbidden: false,
    getUrls: [] as string[],
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}))
vi.mock("@tanstack/react-router", () => ({
    useParams: () => ({ id: "12" }),
    Link: (p: { to: string; params?: unknown; className?: string; children: ReactNode }) => (
        <a data-to={p.to} data-params={JSON.stringify(p.params)} className={p.className}>{p.children}</a>
    ),
}))
vi.mock("@/lib/forbidden", () => ({ isForbidden: () => state.forbidden }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string) => { state.getUrls.push(url); return { data: state.data, isLoading: state.loading, error: state.error } },
}))
vi.mock("@/components/custom/image", () => ({
    default: (p: { src?: string; alt?: string; className?: string }) => <i data-img={`${p.src}|${p.alt}|${p.className}`} />,
}))
vi.mock("../../ombor/utils", () => ({ fmtDate: (d: string) => `D(${d})` }))
vi.mock("../couple-dialog", () => ({
    default: (p: { passport: { id: number }; mode: string | null; onClose: () => void }) => (
        <div data-couple={`${p.passport.id}|${String(p.mode)}`} onClick={p.onClose} />
    ),
}))
vi.mock("../documents-card", () => ({ default: (p: { documents: unknown }) => <div data-docs>{JSON.stringify(p.documents)}</div> }))
vi.mock("../fuel-card", () => ({ default: (p: { id: number }) => <div data-fuel>{p.id}</div> }))
vi.mock("../capacity-card", () => ({ default: (p: Record<string, unknown>) => <div data-cap>{JSON.stringify(p)}</div> }))
vi.mock("../oil-card", () => ({ default: (p: Record<string, unknown>) => <div data-oil>{JSON.stringify(p)}</div> }))
vi.mock("../tire-schema", () => ({ default: (p: Record<string, unknown>) => <div data-tires>{JSON.stringify(p)}</div> }))
vi.mock("../timeline", () => ({ default: (p: { id: number }) => <div data-timeline>{p.id}</div> }))

import PassportPage from "../passport"

const truck = {
    id: 12, kind: "truck", plate: "01A123BC", type_name: "Tent", model_name: "Volvo", year: 2020, owner_name: "Ega", driver: { name: "Ali" },
    can_control: true, coupled: { id: 30, plate: "T-100", since: "2026-11-01" },
    photos: [{ url: "/a.jpg", label: "Old" }, { url: "/b.jpg", label: "Yon" }],
    axles: [2, 2], tires: [{ id: 1 }], oil: { pct: 10 }, documents: [{ name: "Texpasport" }], capacity_tons: null,
    couplings: [
        { id: 1, truck: { plate: "01A123BC" }, trailer: { plate: "T-100" }, start: "2026-11-01", end: null },
        { id: 2, truck: { plate: "01A123BC" }, trailer: { plate: "T-90" }, start: "2026-01-01", end: "2026-10-31" },
    ],
}
const trailer = {
    ...truck, id: 13, kind: "trailer", plate: "T-100", type_name: null, model_name: null, year: null, owner_name: null, driver: null,
    can_control: false, coupled: null, photos: [], couplings: [], capacity_tons: 24,
}
const clean = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const dump = (c: HTMLElement) => clean(c.innerHTML)

beforeEach(() => { Object.assign(state, { data: undefined, loading: false, error: undefined, forbidden: false, getUrls: [] }) })
afterEach(() => cleanup())

describe("PassportPage render", () => {
    it("yuklanmoqda", () => { state.loading = true; const r = render(<PassportPage />); expect([dump(r.container), state.getUrls]).toMatchSnapshot() })
    it("ma'lumot yo'q", () => { expect(dump(render(<PassportPage />).container)).toMatchSnapshot() })
    it("403 -> hech narsa", () => { state.forbidden = true; expect(render(<PassportPage />).container.innerHTML).toBe("") })
    it("yuk mashinasi: biriktirilgan, boshqaruv huquqi, rasmlar, tarix", () => { state.data = truck; expect(dump(render(<PassportPage />).container)).toMatchSnapshot() })
    it("tirkama: biriktirilmagan, huquq yo'q, rasm yo'q, bo'sh tarix", () => { state.data = trailer; expect(dump(render(<PassportPage />).container)).toMatchSnapshot() })
    it("tirkama: biriktirilgan va huquq bor", () => {
        state.data = { ...trailer, can_control: true, coupled: { id: 5, plate: "01B", since: "2026-12-01" }, photos: [{ url: "/x.jpg", label: "X" }] }
        expect(dump(render(<PassportPage />).container)).toMatchSnapshot()
    })
})

describe("PassportPage xulq", () => {
    it("biriktirish/ajratish tugmalari dialog rejimini o'zgartiradi, dialog yopiladi", () => {
        state.data = truck
        const { container } = render(<PassportPage />)
        const mode = () => container.querySelector("[data-couple]")!.getAttribute("data-couple")
        const m0 = mode()
        fireEvent.click(screen.getByText("tb.couple"))
        const m1 = mode()
        fireEvent.click(screen.getByText("tb.uncouple"))
        const m2 = mode()
        fireEvent.click(container.querySelector("[data-couple]")!)
        expect([m0, m1, m2, mode()]).toEqual(["12|null", "12|couple", "12|uncouple", "12|null"])
    })
})
