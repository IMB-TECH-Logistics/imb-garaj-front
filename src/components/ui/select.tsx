import { ReactNode } from "react"
import {
    Select as SelectRoot,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "./select-primitives"
import { ClassNameValue } from "tailwind-merge"
import { cn } from "@/lib/utils"

export default function Select<T extends object>({
    value,
    setValue,
    options,
    label,
    className,
    disabled,
    renderOption,
    labelKey = "label" as keyof T,
    valueKey = "value" as keyof T,
    placeholder,
    classNameItem,
    id,
    ariaLabel,
}: thisProps<T>) {
    return (
        <SelectRoot
            disabled={disabled as boolean}
            value={value?.toString() as string}
            onValueChange={setValue}
        >
            <SelectTrigger
                id={id}
                aria-label={ariaLabel || label || undefined}
                className={cn(
                    `w-full bg-background ${className}`,
                    renderOption && "pl-1",
                )}
            >
                <SelectValue
                    className={`${className}`}
                    placeholder={
                        <span
                            className={`${renderOption && "pl-2"} `}
                        >
                            {placeholder ?? label}
                        </span>
                    }
                />
            </SelectTrigger>
            <SelectContent>
                <SelectGroup>
                    {options?.map((s, i) => (
                        <SelectItem
                            key={i}
                            value={(s[valueKey] as string | number | null | undefined)?.toString() as string}
                            className={cn(
                                renderOption && "p-0 bg-transparent",
                                classNameItem,
                            )}
                        >
                            {renderOption ?
                                renderOption(s)
                            :   (s[labelKey] as ReactNode)}
                        </SelectItem>
                    ))}
                </SelectGroup>
            </SelectContent>
        </SelectRoot>
    )
}

interface thisProps<T extends object> {
    value: string | number | null
    setValue: (value: string) => void
    options: T[]
    label: string
    className?: ClassNameValue | undefined
    classNameItem?: ClassNameValue | undefined
    disabled?: boolean | undefined
    labelKey?: keyof T | undefined
    valueKey?: keyof T | undefined
    renderOption?: ((item: T) => ReactNode) | undefined
    placeholder?: string | undefined
    id?: string | undefined
    ariaLabel?: string | undefined
}
