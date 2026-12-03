import {
    Control,
    FieldValues,
    Path,
    RegisterOptions,
    useController,
} from "react-hook-form";
import { cn } from "@/lib/utils";
import { PatternFormat, PatternFormatProps } from "react-number-format";
import { useTranslation } from "react-i18next";
import FieldLabel from "./form-label";
import FieldError from "./form-error";

interface IProps<IForm extends FieldValues> {
    control: Control<IForm>;
    name: Path<IForm>;
    label?: string | undefined;
    required?: boolean | undefined;
    registerOptions?: RegisterOptions<IForm> | undefined;
    formatOptions?: Intl.NumberFormatOptions | undefined;
    wrapperClassName?: string | undefined;
    decimalSeparator?: string | undefined;
    thousandSeparator?: string | undefined;
    hideError?: boolean | undefined;
    format?: string | undefined;
}

export function FormFormatNumberInput<IForm extends FieldValues>({
    control,
    name,
    label,
    required = false,
    registerOptions: _registerOptions,
    wrapperClassName,
    className,
    formatOptions: _formatOptions,
    hideError = false,
    format = "",
    ...props
}: IProps<IForm> & PatternFormatProps) {
    const { t } = useTranslation();
    const {
        field: { onChange, ref, ...field },
        fieldState,
    } = useController({
        name,
        control,
        rules: {
            required: {
                value: required,
                message: label ? t("validation.required_field", { field: label }) : t("validation.required"),
            },
        },
    });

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
                <PatternFormat
                    format={format}
                    id={name}
                    className={cn(
                        "flex h-10 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                        className,
                        control._formState.errors?.[name]  &&
                            "!border-destructive focus:border-border !ring-destructive"
                    )}
                    onValueChange={(val) => {
                        onChange(val.value);
                    }}
                    allowEmptyFormatting
                    getInputRef={ref}
                    {...field}
                    {...props}
                    placeholder={props.placeholder || label}
                    disabled={field.disabled || props.disabled}
                />
            </label>
            {fieldState.error && !hideError && (
                <FieldError>{fieldState.error?.message}</FieldError>
            )}
        </fieldset>
    );
}
