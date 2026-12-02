export const INVESTOR_SHARES = "kontragent/investor-shares"
export const INVESTOR_PAYOUTS = `${INVESTOR_SHARES}/payouts`
export const INVESTOR_ASSETS = "kontragent/investor-assets"

export type Asset = {
    id: number
    kind: "truck" | "trailer"
    model: string
    year: number | null
    plate: string
    km: number | null
    value_usd: string
    kontragent: number
}

export type Owner = { id: number; name: string; trucks: string; trailers: string; value: string; share: string }
export type ShareCell = { kontragent: number; share: string; amount: string; given: boolean }
export type ShareMonth = { month: string; income: string; profit: string; finished: boolean; cells: ShareCell[] }
export type Shares = { owners: Owner[]; months: ShareMonth[] }
