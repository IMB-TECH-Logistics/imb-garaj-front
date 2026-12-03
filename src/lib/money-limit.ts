import { subMoney } from "./money-math"

export const MAX_MONEY_AMOUNT = 1_000_000_000

// Aniq o'nlik taqqoslash: 1000000000.0000000001 float'da 1e9 ga yaxlitlanib o'tib ketmasin.
export const isWithinMoneyLimit = (value: unknown) => {
    const text = String(value ?? "").replace(/\s/g, "")
    return Number.isNaN(Number(text)) ? false : subMoney(text, MAX_MONEY_AMOUNT) <= 0
}
