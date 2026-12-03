import {
    Control,
    FieldValues,
    Path,
    RegisterOptions,
    useController,
} from "react-hook-form"
import { cn } from "@/lib/utils"
import { NumericFormat, NumericFormatProps } from "react-number-format"
import { useEffect, useRef, useState, ClipboardEvent, KeyboardEvent } from "react"
import { parseWholeAmount } from "@/lib/amount-input"
import { COMMA_FRESH, CommaState, commaIncomplete, commaKey, digitKey, hasFraction } from "@/lib/whole-input"
import { FRAC_FRESH, FracState, fracDigit, fracIncomplete, overScale, parseFractionAmount, relaxedScale, sepKey } from "@/lib/fraction-input"
import { useTranslation } from "react-i18next"
import FieldLabel from "./form-label"
import FieldError from "./form-error"


interface IProps<IForm extends FieldValues> {
    control: Control<IForm>
    name: Path<IForm>
    label?: string | undefined
    required?: boolean | undefined
    registerOptions?: RegisterOptions<IForm> | undefined
    formatOptions?: Intl.NumberFormatOptions | undefined
    wrapperClassName?: string | undefined
    decimalSeparator?: string | undefined
    hideError?: boolean | undefined
}

export function FormNumberInput<IForm extends FieldValues>({
    control,
    name,
    label,
    required = false,
    registerOptions,
    wrapperClassName,
    className,
    formatOptions: _formatOptions,
    thousandSeparator = " ",
    decimalSeparator,
    hideError = false,
    ...props
}: IProps<IForm> & NumericFormatProps) {

    const { t } = useTranslation()
    // decimalScale={0}: nuqta jimgina tashlanib raqamlar birlashib ketmasin (10-100 barobar katta summa).
    const whole = props.decimalScale === 0
    const [wholeError, setWholeError] = useState(false)
    const comma = useRef<CommaState>(COMMA_FRESH)
    const inputEl = useRef<HTMLInputElement | null>(null)
    // Kasr xatosi turganda forma yuborilmaydi: ko'rinib turgan qiymat ("0.0", "1 500 000.") o'zi bilan saqlanib,
    // foydalanuvchi yozgan ".5" jimgina yo'qolmasin (resolver'li formalarda `rules` ishlamaydi, shuning uchun submit ushlanadi).
    useEffect(() => {
        const form = inputEl.current?.closest("form")
        if (!wholeError || !form) return
        const block = (e: Event) => {
            e.preventDefault()
            e.stopPropagation()
        }
        form.addEventListener("submit", block, true)
        return () => form.removeEventListener("submit", block, true)
    }, [wholeError])
    const {
        field: { onChange, ref, ...field },
        fieldState,
    } = useController({
        name,
        control,
        rules: {
            required: required ? (label ? t("validation.required_field", { field: label }) : t("validation.required")) : false,
            ...registerOptions,
        },
    })

    // decimalScale>0 (kasrli summa, GARAJ G2): "1,500,000" minglik, "1500,5" o'nlik, "1,500" noaniq -> xato (F12 qoidasi).
    const scale = typeof props.decimalScale === "number" ? props.decimalScale : 0
    const frac = !whole && scale > 0 && decimalSeparator === undefined && thousandSeparator === " "
    const [fracError, setFracError] = useState(false)
    const [focused, setFocused] = useState(false)
    const fracSt = useRef<FracState>(FRAC_FRESH)
    const fracErr = useRef(false)
    fracErr.current = fracError
    const valueRef = useRef<unknown>(field.value)
    valueRef.current = field.value
    const fracBad = () => fracErr.current || fracIncomplete(fracSt.current) || overScale(valueRef.current, scale)
    useEffect(() => {
        const form = inputEl.current?.closest("form")
        if (!frac || !form) return
        const block = (e: Event) => {
            if (!fracBad()) return
            e.preventDefault()
            e.stopPropagation()
            setFracError(true)
        }
        form.addEventListener("submit", block, true)
        return () => form.removeEventListener("submit", block, true)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [frac, scale])
    const setNative = (el: HTMLInputElement, text: string) => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set
        setter?.call(el, text)
        el.dispatchEvent(new Event("input", { bubbles: true }))
    }

    const showFrac = frac && (fracError || (!focused && overScale(field.value, scale)))

    return (
        <fieldset className={cn("flex flex-col w-full", wrapperClassName)}>
            {label && (
                <FieldLabel
                    htmlFor={name}
                    required={required}
                    isError={!!fieldState.error}
                >
                    {label}
                </FieldLabel>
            )}
            <label className="relative flex items-center">
                <NumericFormat
                    id={name}
                    className={cn(
                        "flex h-10 w-full rounded-md border border-input bg-background px-4 py-1 text-sm  transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                        className,
                        !!fieldState.error &&
                            "border-red-600 focus:border-border !ring-red-600",
                        (wholeError || showFrac) && "border-red-600 focus:border-border !ring-red-600",
                    )}
                    thousandSeparator={thousandSeparator}
                    decimalSeparator={decimalSeparator as string}
                    allowedDecimalSeparators={whole ? ["."] : [".", ","]}
                    getInputRef={(el: HTMLInputElement | null) => {
                        inputEl.current = el
                        ref(el)
                    }}
                    {...props}
                    {...(field as NumericFormatProps)}
                    {...(frac ? {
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
                            field.onBlur()
                            props.onBlur?.(e)
                        },
                    } : {})}
                    {...((whole ? {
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
                                if (atEnd && !el.value.includes(".")) {
                                    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set
                                    setter?.call(el, el.value + ".")
                                    el.dispatchEvent(new Event("input", { bubbles: true }))
                                }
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
                            const next = el.value.slice(0, el.selectionStart ?? 0) + r.digits + el.value.slice(el.selectionEnd ?? 0)
                            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set
                            setter?.call(el, next)
                            el.dispatchEvent(new Event("input", { bubbles: true }))
                        },
                        onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
                            if (commaIncomplete(comma.current)) setWholeError(true)
                            comma.current = COMMA_FRESH
                            if (typeof field.value === "string" && /\.0*$/.test(field.value)) onChange(field.value.replace(/\.0*$/, ""))
                            field.onBlur()
                            props.onBlur?.(e)
                        },
                    } : {}) as NumericFormatProps)}
                    onValueChange={(val) => {
                        if (whole) {
                            if (val.value === "") comma.current = COMMA_FRESH
                        }
                        if (frac && val.value === "") fracSt.current = FRAC_FRESH
                        onChange(val.value)
                    }}
                    placeholder={props.placeholder || label}
                    disabled={field.disabled || props.disabled}
                />
            </label>
            {wholeError && !fieldState.error && !hideError && (
                <FieldError>{t("validation.amount_whole")}</FieldError>
            )}
            {showFrac && !fieldState.error && !hideError && (
                <FieldError>{t("validation.amount_fraction", { scale })}</FieldError>
            )}
            {fieldState.error && !hideError && (
                <FieldError>{fieldState.error?.message}</FieldError>
            )}
        </fieldset>
    )
}
