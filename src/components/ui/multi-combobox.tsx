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
import { ReactNode, useMemo, useRef, useState } from "react"
import { ClassNameValue } from "tailwind-merge"

type ComboboxProps<T extends object> = {
    options: T[] | undefined
    values: (string | number | null)[]
    // method syntax: bivariant, callers pass setState of different element types
    setValues(val: unknown[] | undefined): void
    onAdd?: (() => void) | undefined
    label: string
    isLoading?: boolean | undefined
    isError?: boolean | undefined
    className?: ClassNameValue | undefined
    labelKey?: keyof T | undefined
    skeletonCount?: number | undefined
    valueKey?: keyof T | undefined
    onSearchChange?: ((val: string) => void) | undefined
    addButtonProps?: ButtonProps | undefined
    allSelected?: boolean | undefined
    isSearch?: boolean | undefined
    hideSort?: boolean | undefined
}

export function MultiCombobox<T extends object>({
    options,
    values,
    setValues,
    label,
    onAdd,
    isError,
    labelKey = "label" as keyof T,
    valueKey = "value" as keyof T,
    className,
    skeletonCount = 3,
    onSearchChange,
    addButtonProps,
    allSelected = false,
    isSearch = true,
    hideSort = false,
}: ComboboxProps<T>) {
    const [open, setOpen] = useState(false)
    const [inputValue, setInputValue] = useState("")

    const handleSelect = (option: T) => {
        const newValue = option[valueKey] as string | number | null
        const updatedValues =
            values?.find((v) => v === newValue) ?
                values?.filter((v) => v !== newValue)
            :   (values || []).concat(newValue)
        setValues(updatedValues)
        setInputValue("")
        if (onSearchChange) {
            onSearchChange("")
        }
    }
    const rf = useRef<NodeJS.Timeout>()

    const handleClickAdd = () => {
        onAdd ? onAdd?.() : undefined
    }

    const selectedSet = useMemo(() => new Set(values), [values])
    const sortedOptions = useMemo(() => {
        if (hideSort) {
            return options
        } else
            return options?.slice().sort((a, b) => {
                const aSelected = selectedSet.has(a[valueKey] as string | number | null)
                const bSelected = selectedSet.has(b[valueKey] as string | number | null)
                return (
                    aSelected === bSelected ? 0
                    : aSelected ? -1
                    : 1
                )
            })
    }, [selectedSet, options, hideSort, valueKey])

    function onValueChange(v: string) {
        setInputValue(v)
        if (onSearchChange) {
            if (rf.current) {
                clearTimeout(rf.current)
            }
            rf.current = setTimeout(() => {
                onSearchChange(v)
            }, DEBOUNCETIME)
        }
    }

    return (
        <Popover modal open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant={"outline"}
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        "w-full  relative justify-between  overflow-hidden px-2 hover:bg-card font-normal text-gray-400 hover:text-gray-400",
                        values && "font-medium text-foreground",
                        isError && "!border-destructive border",
                        className,
                    )}
                    {...addButtonProps}
                >
                    <div className={cn("flex min-w-0 flex-1 items-center justify-between gap-2 pl-2", !!values?.length && "pr-6")}>
                        <span className="min-w-0 truncate text-left">
                            {values?.length && values?.length < skeletonCount ?
                                options
                                    ?.filter((d) =>
                                        values?.includes(d[valueKey] as string | number | null),
                                    )
                                    .map((d) => d[labelKey])
                                    .join(", ")
                            : values?.length ?
                                values?.length + " ta tanlandi"
                            :   label}
                        </span>
                        <ChevronDown className="h-4 w-4 shrink-0 text-primary opacity-50" />

                    </div>
                    {!!values?.length && (
                        <span
                            className={cn(
                                "absolute cursor-pointer text-destructive top-[50%] translate-y-[-50%] right-1 p-1",
                                onAdd && "right-8",
                            )}
                        >
                            <X
                                className="text-red-500"
                                width={16}
                                onClick={() => setValues([])}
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
            <PopoverContent className="p-0">
                <Command shouldFilter={onSearchChange ? false : true}>
                    {isSearch && (
                        <CommandInput
                            value={inputValue}
                            onValueChange={onValueChange}
                            placeholder={"Qidirish"}
                            className="h-10"
                        />
                    )}
                    <CommandList>
                        <CommandEmpty>{"Mavjud emas"}</CommandEmpty>
                        <CommandGroup className="!overflow-y-scroll">
                            {allSelected && (
                                <CommandItem
                                    onSelect={() => {
                                        if (
                                            values?.length ==
                                            sortedOptions?.length
                                        ) {
                                            setValues([])
                                        } else
                                            setValues(
                                                sortedOptions?.map(
                                                    (f) => f[valueKey],
                                                ),
                                            )
                                    }}
                                >
                                    {"Barchasini tanlash"}
                                    <CheckIcon
                                        className={cn(
                                            "ml-auto h-4 w-4",
                                            (
                                                values?.length ==
                                                    sortedOptions?.length
                                            ) ?
                                                "opacity-100"
                                            :   "opacity-0",
                                        )}
                                    />
                                </CommandItem>
                            )}
                            {sortedOptions?.map((d, i: number) => (
                                <CommandItem
                                    key={i}
                                    onSelect={() => handleSelect(d)}
                                >
                                    {d[labelKey] as ReactNode}
                                    <CheckIcon
                                        className={cn(
                                            "ml-auto h-4 w-4",
                                            values?.includes(d[valueKey] as string | number | null) ?
                                                "opacity-100"
                                            :   "opacity-0",
                                        )}
                                    />
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}
