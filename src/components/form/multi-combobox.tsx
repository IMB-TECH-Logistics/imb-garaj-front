import { useTranslation } from "react-i18next"
import { Controller, Control, FieldValues, Path } from "react-hook-form"
import FieldLabel from "./form-label"
import FieldError from "./form-error"
import { MultiCombobox as ShadcnCombobox } from "@/components/ui/multi-combobox"
import { getNestedValue } from "./input"
import { ButtonProps } from "../ui/button"

type ComboboxProps<TForm extends FieldValues, T extends FieldValues> = {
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
    addButtonProps?: ButtonProps | undefined
    allSelected?: boolean | undefined
    isSearch?: boolean | undefined
    hideSort?: boolean | undefined
}

export function FormMultiCombobox<
    TForm extends FieldValues,
    T extends FieldValues,
>({
    name,
    label,
    options,
    placeholder,
    required,
    control,
    hideError = false,
    valueKey="id",
    labelKey="name",
    onAdd,
    isLoading,
    skeletonCount,
    onSearchChange,
    addButtonProps,
    allSelected = false,
    isSearch = true,
    hideSort = false
}: ComboboxProps<TForm, T>) {
    const error = getNestedValue(control._formState.errors, name);



    const { t } = useTranslation()
    return (
        <div>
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
                    <div className="pt-0.5">
                        <ShadcnCombobox
                            options={options}
                            values={field.value}
                            setValues={field.onChange}
                            label={placeholder || label || t("ui.common.select")}
                            isError={!!error}
                            onAdd={onAdd}
                            valueKey={valueKey}
                            labelKey={labelKey}
                            isLoading={isLoading}
                            skeletonCount={skeletonCount}
                            onSearchChange={onSearchChange}
                            allSelected={allSelected}
                            isSearch={isSearch}
                            hideSort={hideSort}
                            addButtonProps={{
                                disabled: control._formState.disabled,
                                ...addButtonProps,
                            }}
                        />
                    </div>
                )}
            />
            {!hideError && error && (
                <FieldError>
                    {control._formState.errors[name]?.message as string}
                </FieldError>
            )}
        </div>
    )
}
