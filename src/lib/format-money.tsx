import { ClassNameValue } from "tailwind-merge"
import { formatGrouped } from "./number-format"

export function formatMoneyText(amount?: number | string) {
    return formatGrouped(Number(amount), { nonFinite: "zero" })
}

export function formatMoney(
    amount?: number | string,
    className?: ClassNameValue,
    suffix?: boolean,
) {
    const text = formatMoneyText(amount)
    return (
        <span className={`${className} text-nowrap`}>
            {text} {suffix ? " so'm" : ""}
        </span>
    )
}

export function formatNumber(amount?: number | string, className?: ClassNameValue) {
    const text = formatGrouped(Number(amount), { decimals: 2, pad: true, nonFinite: "zero" })
    return <span className={`${className} text-nowrap`}>{text}</span>
}
