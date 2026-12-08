export const INVESTOR_SHARES = "kontragent/investor-shares"
export const INVESTOR_PAYOUTS = `${INVESTOR_SHARES}/payouts`
export const INVESTOR_CLOSE = `${INVESTOR_SHARES}/close`
export const INVESTOR_ASSETS = "kontragent/investor-assets"
export const INVESTOR_ASSET_MONTHS = `${INVESTOR_ASSETS}/months`
export const INVESTOR_ASSET_HISTORY = `${INVESTOR_ASSETS}/history`

export type AssetKind = "truck" | "trailer" | "other"

export type Asset = {
    id: number
    month: string
    kind: AssetKind
    model: string
    year: number | null
    plate: string
    km: number | null
    value_usd: string
    leasing?: string
    kontragent: number
}

export type Owner = { id: number; name: string; trucks: string; trailers: string; others?: string; value: string; share: string; count?: number; leasing?: string }
export type ShareCell = { kontragent: number; late?: string; share: string; amount: string; given: boolean; owner?: boolean; value?: string; gross?: string; leasing?: string }
export type ShareMonth = { month: string; income: string; net: string; rent?: string; rent_rate?: string | null; invested?: string; leasing?: string; office: string; profit: string; finished: boolean; late?: { month: string; kontragent: number; amount: string; comment: string }[]; closed?: boolean; closed_at?: string | null; closed_by?: string | null; version?: string | null; cells: ShareCell[] }
export type LateWarning = { month: string; orders: number[]; count: number; last_at: string | null; rate_missing?: boolean }
export type Shares = { owners: Owner[]; months: ShareMonth[]; late_warnings?: LateWarning[] }
export type AssetMonths = { versions: string[]; version: string | null; owners: Owner[] }
export type HistoryRow = { month: string; until: string | null; kind: AssetKind; plate: string; kontragent: number; name: string; value_usd: string }
