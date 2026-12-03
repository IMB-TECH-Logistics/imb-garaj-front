import type { TFunction } from "i18next"
import type { WhOtherStock } from "./types"
import type { LineValues } from "./transfer-line-card"
import { toNumber } from "./utils"

export const transferValidationError = (
    t: TFunction,
    source: number | "",
    lines: LineValues[],
    stockOf: (id: number | "") => WhOtherStock | undefined,
): string => {
    if (!source) return t("wh.transfer.err_tenant")
    if (!lines.length) return t("wh.receipt.err_empty")
    if (lines.some((l) => !l.product)) return t("wh.receipt.err_product")
    if (lines.some((l) => !(toNumber(l.quantity) > 0))) {
        return t("wh.receipt.err_quantity")
    }
    if (
        lines.some((l) => {
            const row = stockOf(l.product)
            return !!row && toNumber(l.quantity) > toNumber(row.qty_left)
        })
    ) {
        return t("wh.transfer.err_max")
    }
    if (
        lines.some(
            (l) =>
                !!stockOf(l.product)?.is_serialized &&
                !Number.isInteger(toNumber(l.quantity)),
        )
    ) {
        return t("wh.transfer.err_integer")
    }
    if (new Set(lines.map((l) => l.product)).size !== lines.length) {
        return t("wh.transfer.err_dup")
    }
    return ""
}
