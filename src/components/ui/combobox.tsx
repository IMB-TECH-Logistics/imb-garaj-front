import { Button, ButtonProps } from "@/components/ui/button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { DEBOUNCETIME } from "@/constants/default"
import { cn } from "@/lib/utils"
import { CheckIcon, ChevronDown, Plus, X } from "lucide-react"
import { ReactNode, useState } from "react"
import { ClassNameValue } from "tailwind-merge"
import { Skeleton } from "./skeleton"

export type ComboboxProps<T extends object> = {
    options: T[] | undefined
    value: string | number | null
    setValue: (val: string | number | null) => void
    onAdd?: (() => void) | undefined
    label: string
    isLoading?: boolean | undefined
    isError?: boolean | undefined
    returnVal?: string | undefined
    className?: ClassNameValue | undefined
    labelKey?: keyof T | undefined
    valueKey?: keyof T | undefined
    disabledKey?: keyof T | undefined
    skeletonCount?: number | undefined
    onSearchChange?: ((val: string) => void) | undefined
    addButtonProps?: ButtonProps | undefined
    isSearch?: boolean | undefined
    isClearIcon?: boolean | undefined
    emptyText?: string | undefined
    id?: string | undefined
    ariaLabel?: string | undefined
    renderOption?: ((option: T) => ReactNode) | undefined
    contentClassName?: ClassNameValue | undefined
}

export function Combobox<T extends object>({
    options,
    value,
    setValue,
    label,
    onAdd,
    isError,
    labelKey = "label" as keyof T,
    valueKey = "value" as keyof T,
    disabledKey,
    className,
    isLoading,
    skeletonCount = 5,
    onSearchChange,
    addButtonProps,
    isClearIcon = true,
    isSearch = true,
    emptyText = "Mavjud emas",
    id,
    ariaLabel,
    renderOption,
    contentClassName,
}: ComboboxProps<T>) {
    const [open, setOpen] = useState(false)
    const [inputValue, setInputValue] = useState("")

    const handleSelect = (option: T) => {
        const returnValue = option[valueKey]
        setValue(returnValue as string | number | null)
        setOpen(false)
        setInputValue("")
        if (onSearchChange) {
            onSearchChange("")
        }
    }

    const handleClickAdd = () => {
        onAdd ? onAdd?.() : undefined
    }

    const sortedOptions = options?.sort((a, b) => {
        const isASelected = a[valueKey] == value
        const isBSelected = b[valueKey] == value
        return (
            isASelected === isBSelected ? 0
            : isASelected ? -1
            : 1
        )
    })

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant={"outline"}
                    role="combobox"
                    id={id}
                    aria-label={ariaLabel || label}
                    aria-invalid={isError || undefined}
                    className={cn(
                        "w-full justify-between relative px-3 hover:bg-card font-normal",
                        value && "font-medium text-foreground",
                        isError && "border border-destructive",
                        className,
                    )}
                    {...addButtonProps}
                >
                    <div
                        className={cn(
                            "flex min-w-0 flex-1 items-center justify-between gap-2",
                            onAdd && "pr-4",
                            !!value && isClearIcon && !onAdd && "pr-7",
                        )}
                    >
                        <span className="min-w-0 truncate text-left">
                            {value ?
                                options
                                    ?.find((d) => d[valueKey] == value)
                                    ?.[labelKey]?.toString() || label
                            :   label}
                        </span>
                        <ChevronDown className="h-4 w-4 shrink-0 text-primary opacity-50" />

                    </div>
                    {!!value && isClearIcon && (
                        <span
                            className={cn(
                                "absolute cursor-pointer text-destructive top-[50%] translate-y-[-50%] right-1 p-1",
                                onAdd && "right-8",
                            )}
                        >
                            <X
                                className="text-red-500"
                                width={16}
                                onClick={() => setValue(null)}
                            />
                        </span>
                    )}
                    {onAdd && (
                        <span
                            onClick={(e) => {
                                e.stopPropagation()
                                handleClickAdd()
                            }}
                            className="dark:bg-primary/10 bg-slate-200 hover:bg-slate-300 hover:scale-105 p-1 rounded-full"
                        >
                            <Plus className=" h-4 w-4 shrink-0  text-primary" />
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className={cn("p-0", contentClassName)}>
                <Command shouldFilter={onSearchChange ? false : true}>
                    {isSearch && (
                        <CommandInput
                            value={inputValue}
                            onValueChange={(text) => {
                                setInputValue(text)
                                if (onSearchChange) {
                                    setTimeout(() => {
                                        onSearchChange(text)
                                    }, DEBOUNCETIME)
                                }
                            }}
                            placeholder={label}
                        />
                    )}
                    <CommandList>
                        <CommandEmpty>{emptyText}</CommandEmpty>
                        <CommandGroup>
                            {sortedOptions?.map((d, i) => {
                                const itemId = String(d[valueKey] ?? i)
                                const itemLabel = String(d[labelKey] ?? "")
                                return (
                                    <CommandItem
                                        key={itemId}
                                        value={itemId}
                                        keywords={[itemLabel]}
                                        disabled={!!disabledKey && !!d[disabledKey]}
                                        onSelect={() => handleSelect(d)}
                                    >
                                        {renderOption ? renderOption(d) : (d[labelKey] as ReactNode)}
                                        <CheckIcon
                                            className={cn(
                                                "ml-auto h-4 w-4",
                                                value == d[valueKey] ?
                                                    "opacity-100"
                                                :   "opacity-0",
                                            )}
                                        />
                                    </CommandItem>
                                )
                            })}

                            {isLoading ?
                                <div className="space-y-1">
                                    {Array.from({ length: skeletonCount }).map(
                                        (_, index) => (
                                            <CommandItem
                                                key={index}
                                                className="p-0"
                                            >
                                                <Skeleton className="w-full h-7" />
                                            </CommandItem>
                                        ),
                                    )}
                                </div>
                            :   null}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}
