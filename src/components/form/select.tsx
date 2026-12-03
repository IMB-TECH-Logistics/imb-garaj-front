import { useTranslation } from "react-i18next"
import { Controller, Control, FieldValues, Path, useFormState } from "react-hook-form"
import FieldLabel from "./form-label"
import FieldError from "./form-error"
import Select from "../ui/select"
import { getNestedValue } from "./input"
import { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function FormSelect<
    TForm extends FieldValues,
    T extends object,
>({
    name,
    label,
    options,
    disabled,
    required,
    control,
    setValue,
    valueKey,
    labelKey,
    hideError = false,
    renderOption,
    placeholder,
    className,
}: thisProps<TForm, T>) {
    const { errors } = useFormState({ control, name })
    const error = getNestedValue(errors, name)
    const { t } = useTranslation()
    return (
        <div className="w-full">
            {label && (
                <FieldLabel
                    htmlFor={name}
                    required={!!required}
                    isError={!!error}
                >
                    {label}
                </FieldLabel>
            )}
            <Controller
                name={name}
                control={control}
                rules={
                    required ? { required: label ? t("ui.common.select_item", { label }) : t("ui.common.select_value") } : {}
                }
                render={({ field }) => (
                    <div className={label ? "pt-[2px]" : ""}>
                        <Select
                            options={options}
                            label={label || t("ui.common.select")}
                            placeholder={placeholder}
                            id={name}
                            ariaLabel={label || placeholder}
                            value={field.value}
                            className={cn(
                                !!error && "border-destructive focus:right-0",
                                className,
                            )}
                            setValue={(val) =>
                                val === "other" ?
                                    setValue?.(val)
                                :   field.onChange(val)
                            }
                            disabled={disabled}
                            labelKey={labelKey}
                            valueKey={valueKey}
                            renderOption={renderOption}
                        />
                    </div>
                )}
            />
            {!hideError && error && (
                <FieldError>
                    {error?.message as string}
                </FieldError>
            )}
        </div>
    )
}

type thisProps<TForm extends FieldValues, T extends object> = {
    name: Path<TForm>
    label?: string | undefined
    options: T[]
    disabled?: boolean | undefined
    required?: boolean | undefined
    setValue?: ((val: string) => void) | undefined
    control: Control<TForm>
    hideError?: boolean | undefined
    labelKey?: keyof T | undefined
    valueKey?: keyof T | undefined
    renderOption?: ((item: T) => ReactNode) | undefined
    placeholder?: string | undefined
    className?: string | undefined
}
