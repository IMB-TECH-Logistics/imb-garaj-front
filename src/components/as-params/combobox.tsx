import { useTranslation } from "react-i18next"
import { Button, ButtonProps } from "@/components/ui/button"
import { Command, CommandInput } from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { DEBOUNCETIME } from "@/constants/default"
import { cn } from "@/lib/utils"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { ChevronDown, X } from "lucide-react"
import { ReactNode, useEffect, useState } from "react"
import { prepareComboboxOptions } from "./combobox-options"
import { ParamComboboxList } from "./combobox-list"
import type { SearchParams } from '@/types/root'
import { looseSearch, type UrlSearch } from "@/lib/router-search"

type ParamComboboxProps<T extends object> = {
    options: T[]
    paramName: string
    label?: string | undefined
    labelKey?: keyof T | undefined
    valueKey?: keyof T | undefined
    isError?: boolean | undefined
    className?: string | undefined
    asloClear?: string[] | undefined
    defaultOpt?: T | undefined
    isSearch?: boolean | undefined
    isLoading?: boolean | undefined
    skeletonCount?: number | undefined
    onSearchChange?: ((val: string) => void) | undefined
    handleSelectItem?: ((option: SearchParams) => void) | undefined
    addButtonProps?: ButtonProps | undefined
    renderOption?: ((item: T) => ReactNode) | undefined
}

export function ParamCombobox<T extends object>({
    options=[],
    paramName,
    label,
    isError = false,
    className,
    asloClear = [],
    defaultOpt,
    labelKey = "name" as keyof T,
    valueKey = "id" as keyof T,
    isSearch = true,
    onSearchChange,
    skeletonCount = 5,
    isLoading,
    addButtonProps,
    handleSelectItem,
    renderOption,
}: ParamComboboxProps<T>) {
    const [inputValue, setInputValue] = useState("")
    const navigate = useNavigate()
    const { t } = useTranslation()
    const search = useSearch({ from: "/_main" }) as UrlSearch
    const currentValue = search[paramName]
    const [open, setOpen] = useState(false)

    useEffect(() => {
        if (defaultOpt) {
            navigate({
                search: looseSearch({
                    ...search,
                    [paramName]: defaultOpt[valueKey],
                }),
            })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [defaultOpt])

    const handleSelect = (option: T) => {
        const returnValue = option[valueKey]
        const updatedSearch = { ...search } as Record<
            string,
            string | undefined
        >
        updatedSearch[paramName] = returnValue as string | undefined
        updatedSearch["page"] = undefined

        asloClear.forEach((key) => {
            delete updatedSearch[key]
        })

        navigate({
            to: location.pathname,
            search: updatedSearch,
        })
        setOpen(false)
        setInputValue("")
        if (onSearchChange) {
            onSearchChange("")
        }
        if (handleSelectItem) {
            handleSelectItem(updatedSearch as SearchParams)
        }
    }

    const handleCancel = () => {
        const updatedSearch = {
            ...search,
            [paramName]: undefined,
            page: undefined,
        }
        asloClear.forEach((param) => {
            updatedSearch[param] = undefined
        })
        navigate({ search: looseSearch(updatedSearch) })
        setOpen(false)
    }

    const { selectedOption, sortedOptions } = prepareComboboxOptions(options, labelKey, valueKey, currentValue)

    return (
        <Popover modal open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant={"outline"}
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        "w-full  justify-between font-normal ",
                        currentValue && "font-medium !text-white",
                        isError && "!text-destructive",
                    )}
                    {...addButtonProps}
                >
                    {(selectedOption?.[labelKey] as ReactNode) ?? label}
                    <ChevronDown className="ml-auto h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className={cn("p-0 !min-w-full ", className)}>
                <Command shouldFilter={onSearchChange ? false : true}>
                    <div className="relative">
                        {isSearch && (
                            <>
                                <CommandInput
                                    placeholder={label}
                                    value={inputValue}
                                    onValueChange={(text) => {
                                        setInputValue(text)
                                        if (onSearchChange) {
                                            setTimeout(() => {
                                                onSearchChange(text)
                                            }, DEBOUNCETIME)
                                        }
                                    }}
                                />
                                {currentValue && (
                                    <span className="absolute cursor-pointer text-red-600 top-1.5 right-1 p-1">
                                        <X width={16} onClick={handleCancel} />
                                    </span>
                                )}
                            </>
                        )}
                    </div>
                    <ParamComboboxList
                        t={t}
                        items={sortedOptions}
                        labelKey={labelKey}
                        valueKey={valueKey}
                        currentValue={currentValue}
                        isLoading={isLoading}
                        skeletonCount={skeletonCount}
                        renderOption={renderOption}
                        onSelect={handleSelect}
                    />
                </Command>
            </PopoverContent>
        </Popover>
    )
}
