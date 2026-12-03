import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { reqMsg, requiredValue, formSchema } from "@/lib/required-schema"
import { cleanNumbers, serialCount, type FormValues, type LineValues } from "./receipt-types"
import { toNumber } from "./utils"

type T = (key: string) => string

export const paidOf = (raw: number | "" | undefined, total: number) =>
    Math.min(Number(raw === "" || raw === undefined ? 0 : raw) || 0, total)

export const isUsedPriceChanged = (lines: LineValues[]) =>
    lines.some(
        (l) => l.used && l.orig_price !== undefined && toNumber(l.unit_price) !== toNumber(l.orig_price),
    )

export const receiptValidationError = (
    t: T,
    lines: LineValues[],
    serializedOf: (id: number | "") => boolean,
    usedPriceChanged: boolean,
    priceFixReason: string,
) => {
    if (!lines.length) return t("wh.receipt.err_empty")
    if (lines.some((l) => !l.product)) return t("wh.receipt.err_product")
    if (lines.some((l) => !(toNumber(l.quantity) > 0))) {
        return t("wh.receipt.err_quantity")
    }
    const numbers = lines.flatMap((l) =>
        serializedOf(l.product) && !l.lot ? cleanNumbers(l) : [],
    )

    if (new Set(numbers).size !== numbers.length) {
        return t("wh.receipt.err_factory_dup")
    }
    if (lines.some((l) => l.unit_price === "")) {
        return t("wh.receipt.err_price")
    }
    if (usedPriceChanged && !priceFixReason.trim()) {
        return t("wh.receipt.err_price_fix_reason")
    }
    return ""
}

export const buildReceiptPayload = (
    values: FormValues,
    receiptId: number | undefined,
    usedPriceChanged: boolean,
    serializedOf: (id: number | "") => boolean,
) => ({
    date: values.date,
    comment: values.comment.trim() || (receiptId ? null : undefined),
    ...(receiptId && usedPriceChanged ? { price_fix_reason: (values.price_fix_reason ?? "").trim() } : {}),
    lines: values.lines.map((line) => ({
        ...(line.lot && { lot: line.lot }),
        product: Number(line.product),
        quantity:
            serializedOf(line.product) ?
                serialCount(line.quantity)
            :   line.quantity,
        unit_price: line.unit_price,
        ...(serializedOf(line.product) &&
            !line.lot && {
                factory_numbers: cleanNumbers(line),
            }),
    })),
})

export const receiptResolver = (t: Parameters<typeof reqMsg.date>[0]) =>
    zodResolver(
        formSchema({
            date: requiredValue(reqMsg.date(t)),
            lines: z.array(
                formSchema({
                    product: requiredValue(reqMsg.select(t)),
                    quantity: requiredValue(reqMsg.number(t)),
                    unit_price: requiredValue(reqMsg.number(t)),
                }),
            ),
        }),
    )
