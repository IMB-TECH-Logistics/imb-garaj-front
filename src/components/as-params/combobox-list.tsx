import { CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command"
import { cn } from "@/lib/utils"
import { CheckIcon } from "lucide-react"
import { ReactNode } from "react"
import type { TFunction } from "i18next"
import { Skeleton } from "../ui/skeleton"

type Props<T extends object> = {
    t: TFunction
    items: T[]
    labelKey: keyof T
    valueKey: keyof T
    currentValue: unknown
    isLoading: boolean | undefined
    skeletonCount: number
    renderOption: ((item: T) => ReactNode) | undefined
    onSelect: (item: T) => void
}

export function ParamComboboxList<T extends object>({ t, items, labelKey, valueKey, currentValue, isLoading, skeletonCount, renderOption, onSelect }: Props<T>) {
    return (
        <CommandList>
            <CommandEmpty>{t("ui.common.no_options")}</CommandEmpty>
            <CommandGroup>
                {items.map((d, i) => {
                    const optionValue = d[valueKey]

                    return (
                        <CommandItem
                            key={i}
                            onSelect={() => onSelect(d)}
                            className="text-nowrap"
                        >
                            {renderOption ?
                                renderOption(d)
                            :   (d[labelKey] as ReactNode)}
                            <CheckIcon
                                className={cn(
                                    "ml-auto h-4 w-4",
                                    (
                                        String(currentValue) ===
                                            String(optionValue)
                                    ) ?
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
    )
}
