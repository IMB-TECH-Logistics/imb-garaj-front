import { useTranslation } from "react-i18next"
import { DatePicker } from "@/components/ui/datepicker"
import { cn } from "@/lib/utils"
import { Control, Controller, FieldValues, Path } from "react-hook-form"
import { ClassNameValue } from "tailwind-merge"
import { ButtonProps } from "../ui/button"
import { CalendarProps } from "../ui/calendar"
import FieldError from "./form-error"
import FieldLabel from "./form-label"
import { getNestedValue } from "./input"

export function FormDatePicker<TForm extends FieldValues>({
    name,
    label,
    disabled,
    control,
    required = false,
    calendarProps,
    hideError = false,
    placeholder,
    fullWidth = true,
    className,
    addButtonProps,
}: thisProps<TForm>) {
    const error = getNestedValue(control._formState.errors, name)
    const { t } = useTranslation()
    return (
        <fieldset className="flex flex-col w-full">
            {label && (
                <FieldLabel
                    isError={!!error}
                    htmlFor={name}
                    required={required}
                >
                    {label}
                </FieldLabel>
            )}
            <Controller
                name={name}
                control={control}
                rules={
                    required ? { required: t("ui.common.select_date") } : {}
                }
                render={({ field, fieldState }) => (
                    <>
                        <DatePicker
                            calendarProps={{
                                ...calendarProps,
                                defaultMonth:
                                    field.value ?
                                        new Date(field.value)
                                    :   undefined,
                            } as NonNullable<typeof calendarProps>}
                            date={
                                field.value ? new Date(field.value) : undefined
                            }
                            setDate={field.onChange}
                            placeholder={placeholder || label}
                            disabled={field.disabled || disabled}
                            fullWidth={fullWidth}
                            className={cn(className, "dark:text-white")}
                            isError={!!fieldState.error}
                            addButtonProps={addButtonProps}
                        />
                        {!hideError && fieldState.error && (
                            <FieldError>
                                {fieldState.error.message as string}
                            </FieldError>
                        )}
                    </>
                )}
            />
        </fieldset>
    )
}

interface thisProps<TForm extends FieldValues> {
    name: Path<TForm>
    label?: string | undefined
    disabled?: boolean | undefined
    control: Control<TForm>
    required?: boolean | undefined
    calendarProps?: CalendarProps | undefined
    hideError?: boolean | undefined
    placeholder?: string | undefined
    fullWidth?: boolean | undefined
    className?: ClassNameValue | undefined
    addButtonProps?: ButtonProps | undefined
}
