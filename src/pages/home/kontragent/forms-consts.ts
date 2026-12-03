import { todayIso } from "@/lib/today-iso"

export const CONTRAGENT_CREATE = "contragent-create"
export const CONTRAGENT_EDIT = "contragent-edit"
export const CONTRAGENT_DELETE = "contragent-delete"
export const CONTRAGENT_TX = "contragent-tx"
export const CONTRAGENT_CASH = "contragent-cash"
export const CONTRAGENT_ENTRY_EDIT = "contragent-entry-edit"

export const MAX_AMOUNT = 10_000_000_000
export const today = () => todayIso()
