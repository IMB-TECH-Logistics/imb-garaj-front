export const INVESTOR_LEDGER = "kontragent/investor-shares/ledger"
export const LEDGER_PATH = "/investor-oldi-berdi"

export type Sums = { due: string; late?: string; leasing?: string; given: string; taken: string; balance: string }
export type LedgerInvestor = { id: number; name: string; total: Sums }
export type Ledger = { months: string[]; investors: LedgerInvestor[] }
export type LedgerTx = { id: number | null; date: string; kind: "due" | "late" | "leasing" | "given" | "taken"; amount: string; comment: string; balance: string }
export type LedgerDetail = LedgerInvestor & { transactions: LedgerTx[] }
