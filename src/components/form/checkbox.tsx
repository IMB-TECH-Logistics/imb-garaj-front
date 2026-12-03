import { Controller, Control, FieldValues, Path } from "react-hook-form"
import { Checkbox } from "../ui/checkbox"
import FieldLabel from "./form-label"
import FieldError from "./form-error"
import { cn } from "@/lib/utils"
import { ClassNameValue } from "tailwind-merge"
import { ReactNode } from "@tanstack/react-router"

export function FormCheckbox<TForm extends FieldValues>({
    name,
    label,
    disabled,
    control,
    required,
    hideError = true,
    wrapperClass,
    className,
}: thisProps<TForm>) {
    return (
        <div>
            <Controller
                name={name}
                control={control}
                render={({ field }) => (
                    <div
                        className={cn(
                            "flex items-center gap-2 cursor-pointer",
                            wrapperClass,
                        )}
                    >
                        <Checkbox
                            checked={!!field.value}
                            onCheckedChange={field.onChange}
                            disabled={disabled || field.disabled}
                            className={cn("-mt-1", className)}
                            id={name}
                        />
                        <FieldLabel
                            htmlFor={name}
                            required={!!required}
                            isError={!!control._formState.errors?.[name]}
                        >
                            {label}
                        </FieldLabel>
                    </div>
                )}
            />
            {!hideError && control._formState.errors?.[name] && (
                <FieldError>
                    {control._formState.errors[name]?.message as string}
                </FieldError>
            )}
        </div>
    )
}

interface thisProps<TForm extends FieldValues> {
    name: Path<TForm>
    label?: string | ReactNode | undefined
    disabled?: boolean | undefined
    control: Control<TForm>
    required?: boolean | undefined
    hideError?: boolean | undefined
    wrapperClass?: ClassNameValue | undefined
    className?: ClassNameValue | undefined
}
