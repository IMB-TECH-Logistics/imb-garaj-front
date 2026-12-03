import {
    Control,
    FieldValues,
    Path,
    RegisterOptions,
    useController,
} from "react-hook-form"
import { cn } from "@/lib/utils"
import { NumericFormat, NumericFormatProps } from "react-number-format"
import { useRef, useState } from "react"
import { COMMA_FRESH, CommaState } from "@/lib/whole-input"
import { FRAC_FRESH, FracState, fracIncomplete, overScale } from "@/lib/fraction-input"
import { useTranslation } from "react-i18next"
import FieldLabel from "./form-label"
import FieldError from "./form-error"

import { buildFracProps } from "./number-input-frac"
import { buildWholeProps } from "./number-input-whole"
import { useFracSubmitBlock, useWholeSubmitBlock } from "./number-input-effects"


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
    useWholeSubmitBlock(inputEl, wholeError)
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
    useFracSubmitBlock(inputEl, frac, scale, fracBad, setFracError)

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
                    {...(frac ? buildFracProps({ props, scale, fracSt, setFocused, setFracError, onFieldBlur: field.onBlur }) : {})}
                    {...(whole ? buildWholeProps({ props, comma, fieldValue: field.value, setWholeError, onFieldBlur: field.onBlur, onChange }) : {})}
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