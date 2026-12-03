import { ChevronLeft, ChevronRight } from "lucide-react"
import * as React from "react"
import { DayPicker } from "react-day-picker"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { uz } from "date-fns/locale"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "./select-primitives"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

function Calendar({
    className,
    classNames,
    showOutsideDays = true,
    ...props
}: CalendarProps) {
    const handleCalendarChange = (
        _value: string | number,
        _e: React.ChangeEventHandler<HTMLSelectElement>,
    ) => {
        const _event = {
            target: {
                value: String(_value),
            },
        } as React.ChangeEvent<HTMLSelectElement>
        _e(_event)
    }

    return (
        <DayPicker
            showOutsideDays={showOutsideDays}
            className={cn("p-3", className)}
            locale={uz}
            classNames={{
                months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                month: "space-y-4",
                caption: "flex justify-center pt-1 relative items-center",
                caption_label: cn(
                    "text-sm font-medium",
                    !props.captionLayout ? "" : "hidden",
                ),
                nav: "space-x-1 flex items-center",
                caption_dropdowns:
                    "flex gap-1 mr-1 w-full justify-center items-center",
                nav_button: cn(
                    buttonVariants({ variant: "outline" }),
                    "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
                ),
                nav_button_previous: "absolute left-1",
                nav_button_next: "absolute right-1",
                table: "w-full border-collapse space-y-1",
                head_row: "flex",
                head_cell:
                    "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
                row: "flex w-full mt-2",
                cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                day: cn(
                    buttonVariants({ variant: "ghost" }),
                    "h-9 w-9 p-0 font-medium text-foreground aria-selected:opacity-100",
                ),
                day_range_end: "day-range-end",
                day_selected:
                    "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                day_today: "bg-accent text-accent-foreground",
                day_outside:
                    "day-outside text-muted-foreground font-normal opacity-40 aria-selected:bg-accent/50 aria-selected:text-muted-foreground aria-selected:opacity-30",
                day_disabled: "text-muted-foreground font-normal opacity-25 cursor-not-allowed",
                day_range_middle:
                    "aria-selected:bg-accent aria-selected:text-accent-foreground",
                day_hidden: "invisible",
                ...classNames,
            }}
            components={{
                IconLeft: () => <ChevronLeft className="h-4 w-4" />,
                IconRight: () => <ChevronRight className="h-4 w-4" />,
                Dropdown: ({ ...props }) => (
                    <Select
                        {...props}
                        onValueChange={(value) => {
                            if (props.onChange) {
                                handleCalendarChange(value, props.onChange)
                            }
                        }}
                        value={props.value as string}
                    >
                        <SelectTrigger
                            className={cn(
                                buttonVariants({ variant: "ghost" }),
                                "pl-2 pr-1 py-2 h-7 w-fit font-medium [.is-between_&]:hidden [.is-end_&]:hidden [.is-start.is-end_&]:flex",
                            )}
                        >
                            <SelectValue placeholder={props?.caption}>
                                {props?.caption}
                            </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="max-h-[var(--radix-popper-available-height);] overflow-y-auto scrolling-auto min-w-[var(--radix-popper-anchor-width)]">
                            {props.children &&
                                React.Children.map(props.children, (child) => (
                                    <SelectItem
                                        value={
                                            (child as React.ReactElement<{ value: string; children?: React.ReactNode | undefined }>)
                                                ?.props?.value
                                        }
                                        className="min-w-[var(--radix-popper-anchor-width)]"
                                    >
                                        {
                                            (child as React.ReactElement<{ value: string; children?: React.ReactNode | undefined }>)
                                                ?.props?.children
                                        }
                                    </SelectItem>
                                ))}
                        </SelectContent>
                    </Select>
                ),
            }}
            captionLayout="dropdown"
            fromYear={new Date().getFullYear() - 100}
            toYear={new Date().getFullYear() + 50}
            {...props}
        />
    )
}
Calendar.displayName = "Calendar"

export { Calendar }
