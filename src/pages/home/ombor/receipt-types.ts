import type { UseFormReturn } from "react-hook-form"
import type { WhProduct } from "./types"
import { toNumber } from "./utils"

export type LineValues = {
    lot?: number | undefined
    used?: boolean | undefined
    orig_price?: string | undefined
    product: number | ""
    quantity: string
    unit_price: string
    factory_numbers: string[]
}

export type FormValues = {
    date: string
    comment: string
    price_fix_reason?: string | undefined
    lines: LineValues[]
    supplier?: number | "" | undefined
    paid_now?: number | "" | undefined
}

export type ReceiptLot = {
    id: number
    product: number
    unit_price: string
    qty_in: string
    qty_left: string
    factory_number: string | null
    is_used: boolean
}

export type ReceiptDetail = {
    id: number
    date: string
    comment: string | null
    lots: ReceiptLot[]
}

export const emptyLine = (): LineValues => ({
    product: "",
    quantity: "1",
    unit_price: "",
    factory_numbers: [],
})

export const MAX_SERIAL_QTY = 500

export const serialCount = (quantity: string) =>
    Math.min(Math.max(Math.trunc(toNumber(quantity)), 0), MAX_SERIAL_QTY)

export const cleanNumbers = (line: LineValues) =>
    Array.from({ length: serialCount(line.quantity) }, (_, i) =>
        (line.factory_numbers?.[i] ?? "").trim(),
    ).filter(Boolean)

export type CardProps = {
    index: number
    form: UseFormReturn<FormValues>
    products: WhProduct[]
    onRemove: () => void
}

export const MAX_QTY = 1_000_000
export const MAX_PRICE = 10_000_000_000

export const LINE_GRID = "grid grid-cols-[28px_minmax(0,1fr)_110px_160px_150px_36px] items-center gap-2"
export const lotToLine = (lot: ReceiptLot): LineValues => ({
    lot: lot.id,
    used: lot.is_used,
    orig_price: String(toNumber(lot.unit_price)),
    product: lot.product,
    quantity: String(toNumber(lot.qty_in)),
    unit_price: String(toNumber(lot.unit_price)),
    factory_numbers: lot.factory_number ? [lot.factory_number] : [],
})
