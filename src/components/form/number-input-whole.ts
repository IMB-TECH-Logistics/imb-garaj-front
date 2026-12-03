import { ClipboardEvent, KeyboardEvent, MutableRefObject } from "react"
import { NumericFormatProps } from "react-number-format"
import { parseWholeAmount } from "@/lib/amount-input"
import { COMMA_FRESH, CommaState, commaIncomplete, commaKey, digitKey, hasFraction } from "@/lib/whole-input"
import { setNative } from "./number-input-effects"

interface WholeCtx {
    props: NumericFormatProps
    comma: MutableRefObject<CommaState>
    fieldValue: unknown
    setWholeError: (v: boolean) => void
    onFieldBlur: () => void
    onChange: (v: string) => void
}

export function buildWholeProps({ props, comma, fieldValue, setWholeError, onFieldBlur, onChange }: WholeCtx): NumericFormatProps {
    return ({
        decimalScale: undefined,
        isAllowed: (v: { value: string; floatValue: number | undefined; formattedValue: string }) => {
            if (hasFraction(v.value)) {
                setWholeError(true)
                return false
            }
            return props.isAllowed ? props.isAllowed(v) : true
        },
        // Xabar faqat foydalanuvchi yozganda tozalanadi (blur normallashtirishi uni o'chirmasin).
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
            setWholeError(false)
            props.onChange?.(e)
        },
        onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
            props.onKeyDown?.(e)
            const el = e.currentTarget
            if (e.ctrlKey || e.metaKey || e.altKey) return
            const atEnd = el.selectionStart === el.value.length && el.selectionEnd === el.value.length
            if (e.key === ",") {
                e.preventDefault()
                const d = el.value.split(".")[0]!.replace(/\D/g, "")
                const r = !atEnd || el.value.includes(".") ? null : commaKey(comma.current, d)
                if (r?.accept) {
                    comma.current = r.next
                    return
                }
                // Minglik ajratgich emas — kasr urinishi: vergul nuqta bo'lib yoziladi, keyingi raqam
                // rad etiladi (aks holda "1500000,5" -> 15000005 bo'lib ketadi).
                setWholeError(true)
                if (atEnd && !el.value.includes(".")) setNative(el, el.value + ".")
            } else if (/^\d$/.test(e.key)) {
                if (atEnd) comma.current = digitKey(comma.current)
                else comma.current = COMMA_FRESH
            } else if (e.key === "Backspace" || e.key === "Delete") {
                comma.current = COMMA_FRESH
            }
        },
        onPaste: (e: ClipboardEvent<HTMLInputElement>) => {
            props.onPaste?.(e)
            const text = e.clipboardData.getData("text")
            if (!/[.,]/.test(text)) return
            e.preventDefault()
            const r = parseWholeAmount(text)
            if (!r.ok) { setWholeError(true); return }
            const el = e.currentTarget
            setNative(el, el.value.slice(0, el.selectionStart ?? 0) + r.digits + el.value.slice(el.selectionEnd ?? 0))
        },
        onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
            if (commaIncomplete(comma.current)) setWholeError(true)
            comma.current = COMMA_FRESH
            if (typeof fieldValue === "string" && /\.0*$/.test(fieldValue)) onChange(fieldValue.replace(/\.0*$/, ""))
            onFieldBlur()
            props.onBlur?.(e)
        },
    }) as unknown as NumericFormatProps
}
