import { num } from "@/pages/home/kontragent/api"
import { format, parseISO } from "date-fns"

export type Kind = "mijoz" | "haydovchi" | "investor" | "taminotchi" | "zapravka" | "kontragent" | "ijara_dividend"
export type Side = "debitor" | "kreditor"
export type Money = string | number
export type AgingApi = { d0_30: Money; d31_60: Money; d61_90: Money; d90p: Money; unknown?: Money | undefined }
export type Row = {
    id: number | null
    key: string
    name: string
    type: Kind
    side: Side
    bank: Money
    naqd: Money
    total: Money
    source_row_key: string
    source_label: string
    last_activity: string | null
    aging: AgingApi | null
    link: { kind: "kontragent" | "station" | "driver" | "report"; id: number | null } | null
}
export type SideData = {
    rows: Row[]
    total: { bank: Money; naqd: Money; total: Money }
    aging: AgingApi
}
export type Report = {
    date: string
    debitor: SideData
    kreditor: SideData
    net: { bank: Money; naqd: Money; total: Money }
    overdue_90: { total: Money; debitor?: Money | undefined; kreditor?: Money | undefined }
    check: {
        debitor_balance: Money
        debitor_report: Money
        kreditor_balance: Money
        kreditor_report: Money
        ok: boolean
    }
}

export const KIND_LABEL: Record<Kind, string> = {
    mijoz: "Mijoz",
    haydovchi: "Haydovchi",
    investor: "Investor",
    taminotchi: "Ta'minotchi",
    zapravka: "Zapravka",
    kontragent: "Kontragent",
    ijara_dividend: "Ijara / dividend",
}
export const KIND_STYLE: Record<Kind, string> = {
    mijoz: "bg-blue-100 text-blue-700 border-blue-200",
    zapravka: "bg-orange-100 text-orange-700 border-orange-200",
    taminotchi: "bg-violet-100 text-violet-700 border-violet-200",
    haydovchi: "bg-teal-100 text-teal-700 border-teal-200",
    investor: "bg-emerald-100 text-emerald-700 border-emerald-200",
    ijara_dividend: "bg-pink-100 text-pink-700 border-pink-200",
    kontragent: "bg-slate-200 text-slate-700 border-slate-300",
}
export const BUCKETS = ["0–30 kun", "31–60 kun", "61–90 kun", "90+ kun"]
export const BUCKET_KEYS = ["d0_30", "d31_60", "d61_90", "d90p"] as const
export const BUCKET_BG = ["bg-emerald-500", "bg-sky-500", "bg-amber-500", "bg-red-500"]

export type SortKey = "name" | "type" | "bank" | "naqd" | "total" | "b0" | "b1" | "b2" | "b3" | "last"
export const BUCKET_SORT: Record<string, (typeof BUCKET_KEYS)[number]> = {
    b0: "d0_30",
    b1: "d31_60",
    b2: "d61_90",
    b3: "d90p",
}
export const sortVal = (r: Row, k: SortKey): string | number => {
    if (k === "name") return r.name
    if (k === "type") return KIND_LABEL[r.type]
    if (k === "last") return r.last_activity ?? ""
    if (k in BUCKET_SORT) return r.aging ? num(r.aging[BUCKET_SORT[k]!]) : -1
    return num(r[k as "bank" | "naqd" | "total"])
}

export const fmtDate = (s: string | null) => (s ? format(parseISO(s), "dd.MM.yyyy") : null)
