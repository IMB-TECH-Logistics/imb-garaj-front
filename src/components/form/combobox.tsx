import { useTranslation } from "react-i18next"
import { Controller, Control, FieldValues, Path, useFormState } from "react-hook-form"
import FieldLabel from "./form-label"
import FieldError from "./form-error"
import { Combobox as ShadcnCombobox } from "@/components/ui/combobox"
import { getNestedValue } from "./input"
import { ClassNameValue } from "tailwind-merge"
import { ButtonProps } from "../ui/button"
import { cn } from "@/lib/utils"

type ComboboxProps<TForm extends FieldValues, T extends object> = {
    name: Path<TForm>
    label?: string | undefined
    placeholder?: string | undefined
    options: T[] | undefined
    required?: boolean | undefined
    control: Control<TForm>
    hideError?: boolean | undefined
    onAdd?: (() => void) | undefined
    labelKey?: keyof T | undefined
    valueKey?: keyof T | undefined
    skeletonCount?: number | undefined
    isLoading?: boolean | undefined
    onSearchChange?: ((val: string) => void) | undefined
    className?: ClassNameValue | undefined
    addButtonProps?: ButtonProps | undefined
    isSearch?: boolean | undefined
    sorting?: boolean | undefined
    isClearIcon?: boolean | undefined
    wrapperClassName?: string | undefined
    emptyText?: string | undefined
}

export function FormCombobox<
    TForm extends FieldValues,
    T extends object,
>({
    name,
    label,
    placeholder,
    required,
    options,
    control,
    hideError = false,
    valueKey,
    labelKey,
    onAdd,
    isLoading,
    skeletonCount,
    onSearchChange,
    addButtonProps,
    className,
    isClearIcon,
    isSearch = true,
    wrapperClassName,
    emptyText,
}: ComboboxProps<TForm, T>) {
    const { errors } = useFormState({ control, name })
    const error = getNestedValue(errors, name)

    const { t } = useTranslation()
    return (
        <fieldset className={cn("flex flex-col w-full", wrapperClassName)}>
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
                render={({ field, fieldState }) => (
                    <ShadcnCombobox
                        options={options}
                        value={field.value || ""}
                        setValue={field.onChange}
                        label={placeholder || label || t("ui.common.select")}
                        id={name}
                        ariaLabel={label || placeholder}
                        isError={!!fieldState.error}
                        onAdd={onAdd}
                        valueKey={valueKey}
                        labelKey={labelKey}
                        isLoading={isLoading}
                        skeletonCount={skeletonCount}
                        onSearchChange={onSearchChange}
                        isSearch={isSearch}
                        isClearIcon={isClearIcon}
                        className={className}
                        emptyText={emptyText}
                        addButtonProps={{
                            disabled: control._formState.disabled,
                            ...addButtonProps,
                        }}
                    />
                )}
            />
            {!hideError && error && (
                <FieldError>
                    {error?.message as string}
                </FieldError>
            )}
        </fieldset>
    )
}
