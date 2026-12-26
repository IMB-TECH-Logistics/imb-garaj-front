export const INVESTOR_LEDGER = "kontragent/investor-shares/ledger"
export const INVESTORS_PATH = "/investor-royxati"
export type InvestorTab = "history" | "cars" | "leasing"

export type Sums = { opening?: string; due: string; late?: string; pre?: string; leasing?: string; given: string; taken: string; balance: string }
export type LedgerRow = Sums & { month: string }
export type LedgerInvestor = { id: number; name: string; total: Sums; rows?: LedgerRow[] }
export type Ledger = { months: string[]; investors: LedgerInvestor[] }
export type LedgerTx = {
    id: number | null
    date: string
    kind: "due" | "pre" | "late" | "leasing" | "given" | "taken"
    amount: string
    comment: string
    balance: string
    old?: boolean
}
export type PreJoinRow = { vehicle: number; plate: string; kind: string; month: string; target: string; income: string; expense: string; net: string }
export type PreJoinDue = { month: string; target: string; amount: string }
export type PreJoinPart = "income" | "trip" | "vehicle"
type PreJoinTrip = { id: number; number: string; date: string; from: string; to: string; driver: string; trip: number; trip_driver: number; cargo: string; ttn: string; amount: string }
type PreJoinExpense = { id: string; date: string; title: string; note: string; route: string; amount: string }
export type PreJoinDetail = {
    plate: string
    name: string
    total: Record<PreJoinPart | "net", string>
    income: PreJoinTrip[]
    trip: PreJoinExpense[]
    vehicle: PreJoinExpense[]
}
export type LedgerDetail = LedgerInvestor & { transactions: LedgerTx[]; pre_join?: PreJoinRow[]; pre_join_dues?: PreJoinDue[] }
