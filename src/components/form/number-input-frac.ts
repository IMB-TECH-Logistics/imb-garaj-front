import { ClipboardEvent, KeyboardEvent, MutableRefObject } from "react"
import { NumericFormatProps } from "react-number-format"
import { FRAC_FRESH, FracState, fracDigit, fracIncomplete, parseFractionAmount, relaxedScale, sepKey } from "@/lib/fraction-input"
import { setNative } from "./number-input-effects"

interface FracCtx {
    props: NumericFormatProps
    scale: number
    fracSt: MutableRefObject<FracState>
    setFocused: (v: boolean) => void
    setFracError: (v: boolean) => void
    onFieldBlur: () => void
}

// decimalScale>0 (kasrli summa, GARAJ G2): "1,500,000" minglik, "1500,5" o'nlik, "1,500" noaniq -> xato (F12 qoidasi).
export function buildFracProps({ props, scale, fracSt, setFocused, setFracError, onFieldBlur }: FracCtx): NumericFormatProps {
    return {
        decimalScale: relaxedScale(scale),
        onFocus: (e: React.FocusEvent<HTMLInputElement>) => {
            setFocused(true)
            props.onFocus?.(e)
        },
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
            setFracError(false)
            props.onChange?.(e)
        },
        onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
            props.onKeyDown?.(e)
            const el = e.currentTarget
            if (e.ctrlKey || e.metaKey || e.altKey) return
            const atEnd = el.selectionStart === el.value.length && el.selectionEnd === el.value.length
            if (e.key === "," || e.key === ".") {
                if (!atEnd) return
                e.preventDefault()
                const r = sepKey(fracSt.current, el.value.replace(/[\s\u00a0\u202f']/g, ""), e.key)
                fracSt.current = r.st
                if (r.action === "reject") { setFracError(true); return }
                setFracError(false)
                setNative(el, r.text)
            } else if (/^\d$/.test(e.key)) {
                if (atEnd) {
                    const r = fracDigit(fracSt.current)
                    fracSt.current = r.st
                } else fracSt.current = FRAC_FRESH
            } else if (e.key === "Backspace" || e.key === "Delete") {
                fracSt.current = FRAC_FRESH
            }
        },
        onPaste: (e: ClipboardEvent<HTMLInputElement>) => {
            props.onPaste?.(e)
            const text = e.clipboardData.getData("text")
            if (/^\d*$/.test(text)) return
            e.preventDefault()
            fracSt.current = FRAC_FRESH
            const r = parseFractionAmount(text, scale)
            if (!r.ok) { setFracError(true); return }
            const el = e.currentTarget
            setNative(el, el.value.slice(0, el.selectionStart ?? 0) + r.value + el.value.slice(el.selectionEnd ?? 0))
        },
        onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
            setFocused(false)
            if (fracIncomplete(fracSt.current)) setFracError(true)
            onFieldBlur()
            props.onBlur?.(e)
        },
    }
}
