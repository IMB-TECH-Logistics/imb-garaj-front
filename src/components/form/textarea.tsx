import { cn } from "@/lib/utils"
import {
    FieldValues,
    Path,
    RegisterOptions,
    UseFormReturn,
} from "react-hook-form"
import { ClassNameValue } from "tailwind-merge"
import { useTranslation } from "react-i18next"
import { Textarea } from "../ui/textarea"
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
    uppercase?: boolean | undefined
}

export function FormTextarea<IForm extends FieldValues>({
    methods,
    name,
    label,
    required = false,
    registerOptions,
    wrapperClassName,
    className,
    hideError = false,
    uppercase = false,
    ...props
}: IProps<IForm> & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
    const { t } = useTranslation()
    const {
        register,
        formState: { errors },
    } = methods

    const reg = register(name, {
        required: {
            value: required,
            message: label ? t("validation.required_field", { field: label }) : t("validation.required"),
        },
        ...(uppercase && {
            setValueAs: (value: string) => value?.toUpperCase(),
        }),
        ...registerOptions,
    })

    const { disabled, ...otherProps } = props

    return (
        <fieldset className={cn("flex flex-col w-full", wrapperClassName)}>
            {label && (
                <FieldLabel
                    htmlFor={name}
                    required={required}
                    isError={!!errors?.[name]}
                >
                    {label}
                </FieldLabel>
            )}
            <Textarea
                {...reg}
                {...otherProps}
                disabled={disabled || methods.formState.disabled}
                placeholder={props.placeholder || label}
                id={name}
                className={cn(
                    !!errors?.[name] && !label ?
                        "border-destructive focus:border-border !ring-destructive"
                    :   "",
                    className,
                )}
            />
            {!hideError && errors[name] && (
                <FieldError>{errors[name]?.message as string}</FieldError>
            )}
        </fieldset>
    )
}

export default FormTextarea
