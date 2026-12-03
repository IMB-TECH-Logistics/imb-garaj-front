import { cn } from "@/lib/utils"
import {
    FieldValues,
    Path,
    RegisterOptions,
    UseFormReturn,
} from "react-hook-form"
import { ClassNameValue } from "tailwind-merge"
import { useTranslation } from "react-i18next"
import { Input } from "../ui/input"
import FieldError from "./form-error"
import FieldLabel from "./form-label"

interface IProps<IForm extends FieldValues> {
    methods: UseFormReturn<IForm>
    name: Path<IForm>
    label?: string | undefined
    required?: boolean | undefined
    registerOptions?: RegisterOptions<IForm> | undefined
    wrapperClassName?: ClassNameValue | undefined
    hideError?: boolean | undefined
    prefixIcon?: React.ReactNode | undefined
    uppercase?: boolean | undefined // Added new prop
    suffix?: React.ReactNode | undefined
    noPasswordToggle?: boolean | undefined
}

export type NestedFieldError = { message?: string | undefined; type?: string | undefined } | undefined

export function getNestedValue(obj: unknown, path: string): NestedFieldError {
    return path.split(".").reduce<unknown>((acc, key) => (acc as Record<string, unknown> | null | undefined)?.[key], obj) as NestedFieldError
} 

export function FormInput<IForm extends FieldValues>({
    methods,
    name,
    label,
    required = false,
    registerOptions,
    wrapperClassName,
    className,
    type = "text",
    hideError = false,
    uppercase = false,
    ...props
}: IProps<IForm> & React.InputHTMLAttributes<HTMLInputElement>) {
    const { t } = useTranslation()
    const {
        register,
        formState: { errors },
    } = methods

    const error = getNestedValue(errors, name)

    const reg = register(name, {
        required:
            required ?
                t("validation.required_field", { field: label || props.placeholder || t("validation.required") })
            :   false,
        ...(uppercase && {
            setValueAs: (value: string) => String(value)?.toUpperCase(),
        }),
        ...registerOptions,
    })

    return (
        <fieldset
            className={cn(
                "flex flex-col w-full justify-between ",
                wrapperClassName,
            )}
        >
            {label && (
                <FieldLabel htmlFor={name} required={required} isError={!!error}>
                    {label}
                </FieldLabel>
            )}
            <Input
                type={type}
                placeholder={props.placeholder || label}
                {...reg}
                {...props}
                id={name}
                fullWidth
                className={cn(
                    error && label ?
                        "border-destructive focus:border-border !ring-destructive "
                    :   "",
                    uppercase && "uppercase placeholder:capitalize", // Add uppercase class for visual feedback
                    className,
                )}
                wrapperClassName={wrapperClassName as string}
            />
            {!hideError && error?.message && (
                <FieldError>{error.message as string}</FieldError>
            )}
        </fieldset>
    )
}

export default FormInput
