export const INVESTOR_LEDGER = "kontragent/investor-shares/ledger"
export const LEDGER_PATH = "/investor-oldi-berdi"

export type Sums = { opening?: string; due: string; late?: string; leasing?: string; given: string; taken: string; balance: string }
export type LedgerRow = Sums & { month: string }
export type LedgerInvestor = { id: number; name: string; total: Sums; rows?: LedgerRow[] }
export type Ledger = { months: string[]; investors: LedgerInvestor[] }
export type LedgerTx = {
    id: number | null
    date: string
    kind: "due" | "late" | "leasing" | "given" | "taken"
    amount: string
    comment: string
    balance: string
    old?: boolean
}
export type LedgerDetail = LedgerInvestor & { transactions: LedgerTx[] }
