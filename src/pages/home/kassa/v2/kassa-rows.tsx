import { KassaRequest, KassaTx, KIND_DIR, n } from "./api"

export type KassaRow = KassaTx & { req?: KassaRequest | undefined }

export const requestRow = (r: KassaRequest): KassaRow => ({
    id: -r.id,
    amount: r.amount,
    dir: KIND_DIR[r.kind] ?? "out",
    kind: r.kind,
    kind_label: r.kind_label,
    expense_type: r.expense_type_label,
    party: requestWho(r),
    plate: r.trip ? r.plate : null,
    driver: r.driver,
    trip: r.trip,
    comment: requestNote(r.comment),
    executor_name: r.creator_name,
    created: r.created,
    edited_at: null,
    reversed: null,
    reversal_of: null,
    close: r.close ? { ...r.close, id: -r.id, request: r.id } : null,
    req: r,
})

export const kindFilters = (t: (key: string) => string): [string, string][] => [
    ["all", t("fin.kv2.kind_filter_all")],
    ["kirim", t("fin.kv2.cash_in")],
    ["chiqim", t("fin.kv2.cash_out")],
    ["yopish", t("fin.kv2.close_turnover")],
    ["avans", t("form.advance")],
    ["garaj", t("vst.to_expense")],
    ["bekor", t("kassa.status_rollback")],
]

export const requestKindFilter = (r: KassaRequest) => {
    if (r.close || r.kind === "qaytarish" || r.kind === "berish" || r.kind === "oylik") return "yopish"
    if (r.kind === "naqd_reys_kassa") return "yopish"
    if (r.kind === "garaj_xarajat") return "garaj"
    return "avans"
}

// So'rov turlarining HAMMASI (backend PaymentRequest.Kind): server filtri `kind=` uchun requestKindFilter/KIND_DIR bilan bir xil bo'lishi shart
const ALL_REQUEST_KINDS = ["avans", "qoshimcha", "qaytarish", "berish", "oylik", "garaj_xarajat", "avans_tuzatish", "avans_bekor", "avans_qaytarish", "naqd_reys_kassa"]
const BUCKET_OF: Record<string, string> = { qaytarish: "yopish", berish: "yopish", oylik: "yopish", naqd_reys_kassa: "yopish", garaj_xarajat: "garaj" }

/** Jadval filtri (tur + yo'nalish) bo'yicha ko'rinadigan so'rov turlari; filtrsiz — undefined (hammasi). Bo'sh massiv = hech qaysi. */
export const requestKindsFor = (kindF: string, dir: string): string[] | undefined => {
    if (kindF === "all" && dir === "all") return undefined
    return ALL_REQUEST_KINDS.filter((k) => (kindF === "all" || (BUCKET_OF[k] ?? "avans") === kindF) && (dir === "all" || (KIND_DIR[k as keyof typeof KIND_DIR] ?? "out") === dir))
}

export const mergeCloses = (list: KassaRow[], closeLabel: string): KassaRow[] => {
    const seen = new Set<number>()
    const out: KassaRow[] = []
    // aylanma qatori qoldig'i = ichidagi tranzaksiyalardan (created, id) bo'yicha oxirgisining server qoldig'i
    const latest = new Map<number, KassaRow>()
    for (const r of list) {
        if (!r.close || r.req) continue
        const p = latest.get(r.close.id)
        if (!p || r.created > p.created || (r.created === p.created && r.id > p.id)) latest.set(r.close.id, r)
    }
    for (const r of list) {
        if (!r.close) {
            out.push(r)
            continue
        }
        if (seen.has(r.close.id)) continue
        seen.add(r.close.id)
        const net = n(r.close.net)
        out.push({ ...r, balance: latest.get(r.close.id)?.balance ?? r.balance, amount: String(Math.abs(net)), dir: net >= 0 ? "in" : "out", kind_label: closeLabel, expense_type: null })
    }
    return out
}

const dm = (d: string | null) => (d ? `${d.slice(8, 10)}.${d.slice(5, 7)}` : "…")
export const tripPeriod = (a: string | null, b: string | null, ongoing: string) => `${dm(a)} – ${b ? dm(b) : ongoing}`

export const advanceFrom = (r: KassaRequest | null | undefined, kassaLabel: string) => {
    if (!r || (r.kind !== "avans" && r.kind !== "qoshimcha")) return null
    return r.advance_source ? r.advance_source.name || "—" : kassaLabel
}

export const requestNote = (c: string | null | undefined) => (c ? c.replace(/(^|\s·\s)Kimdan: [^·]*$/, "").trim() || null : c ?? null)

export const requestWho = (r: KassaRequest) => {
    if (r.kind !== "garaj_xarajat") return r.driver_name
    if (r.expense_type === "ombor") return [r.warehouse, r.product].filter(Boolean).join(" · ")
    return r.vehicle_number
}
