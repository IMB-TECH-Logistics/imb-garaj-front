import { useTranslation } from "react-i18next"
import * as React from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button, ButtonProps } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { DateRange, SelectRangeEventHandler } from "react-day-picker";
import { useDateLocale } from "../custom/use-date-locale";

export function DatePickerWithRange({
    className,
    disabled,
    date,
    setDate,
    addButtonProps,
    dateFormat = "dd/MM/yyyy",
    startFreshOnOpen = false,
}: {
    date: DateRange | undefined;
    setDate: SelectRangeEventHandler;
    disabled?: boolean | undefined;
} & {
    className?: React.HTMLAttributes<HTMLDivElement> | undefined;
     addButtonProps?: ButtonProps | undefined
     dateFormat?: string | undefined
     startFreshOnOpen?: boolean | undefined
}) {
    const { t } = useTranslation()
    const locale = useDateLocale()
    const fresh = React.useRef(false)
    const onSelect: SelectRangeEventHandler = (range, day, modifiers, e) => {
        if (startFreshOnOpen && fresh.current) {
            fresh.current = false
            setDate({ from: day, to: day }, day, modifiers, e)
            return
        }
        setDate(range, day, modifiers, e)
    }
    return (
        <div className={cn("grid gap-2 w-full", className)}>
            <Popover onOpenChange={(open) => { fresh.current = open }}>
                <PopoverTrigger asChild>
                    <Button
                        id="date"
                        variant={"outline"}
                        className={cn(
                            "w-full justify-start text-left font-normal hover:text-foreground",
                            !date && "text-muted-foreground"
                        )}
                        disabled={disabled}
                        {...addButtonProps}
                    >
                        <CalendarIcon className={cn("h-4 w-4")} />
                        {date?.from ? (
                            date.to ? (
                                <>
                                    {format(date.from, dateFormat)} -{" "}
                                    {format(date.to, dateFormat)}
                                </>
                            ) : (
                                format(date.from, dateFormat)
                            )
                        ) : (
                            <span>{t("ui.date_picker.select_days")}</span>
                        )}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={date?.from as Date}
                        selected={date}
                        onSelect={onSelect}
                        numberOfMonths={2}
                        locale={locale}
                    />
                </PopoverContent>
            </Popover>
        </div>
    );
}
