import { parseDay, todayDate } from "@/lib/today-iso"
import { useTranslation } from "react-i18next"
import { DateRange, SelectRangeEventHandler } from "react-day-picker";
import { X } from "lucide-react";
import { endOfMonth, format, startOfMonth } from "date-fns";
import { cn } from "@/lib/utils";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { DatePickerWithRange } from "../form/date-range-picker";
import { useEffect, useRef } from "react";
import { ButtonProps } from "../ui/button";
import { toast } from "sonner";
import { looseSearch, type UrlSearch } from "@/lib/router-search"

interface IProps {
    name?: string | undefined;
    dateFormat?: string | undefined;
    className?: string | undefined;
    date?: DateRange | undefined;
    setDate?: SelectRangeEventHandler;
    disabled?: boolean | undefined;
    from?: string | undefined;
    to?: string | undefined;
    defaultValue?: DateRange | undefined;
    clearable?: boolean | undefined
     addButtonProps?: ButtonProps | undefined
}

export function isValidDateParam(value?: string) {
    return !!value && !Number.isNaN(new Date(value).getTime());
}

export function isReversedRange(fromDate?: string, toDate?: string) {
    if (!fromDate || !toDate) return false;
    const start = new Date(fromDate).getTime();
    const end = new Date(toDate).getTime();
    return !Number.isNaN(start) && !Number.isNaN(end) && start > end;
}

export function useDefaultRangeApplied(from = "from_date", to = "to_date") {
    const search = useSearch({ strict: false }) as Record<string, unknown>;
    const hasRange = !!search[from] || !!search[to];
    const waiting = useRef(!hasRange);
    if (hasRange) waiting.current = false;
    return !waiting.current;
}

export default function ParamDateRange({
    name: _name = "date",
    dateFormat = "yyy-MM-dd",
    className,
    from = "from",
    to = "to",
    disabled,
    defaultValue,
    clearable = true,
    addButtonProps,
    ...props
}: IProps) {
    const navigate = useNavigate();
    const { t } = useTranslation()
    const search = useSearch({ from: "/_main" }) as UrlSearch;

    const fromDateString = search[from];
    const toDateString = search[to];
    const isReversed = isReversedRange(fromDateString, toDateString);
    const isInvalid =
        (!!fromDateString && !isValidDateParam(fromDateString)) ||
        (!!toDateString && !isValidDateParam(toDateString));
    const initialApplied = useRef(false);

    useEffect(() => {
        if (isInvalid) {
            navigate({
                search: looseSearch({
                    ...search,
                    [from]: defaultValue?.from
                        ? format(defaultValue.from, dateFormat)
                        : undefined,
                    [to]: defaultValue?.to
                        ? format(defaultValue.to, dateFormat)
                        : undefined,
                    page: undefined,
                }),
                replace: true,
            });
            toast.warning(t("ui.date_picker.invalid_format"), {
                id: "invalid-date-range",
            });
            return;
        }
        if (isReversed) {
            const fallback = defaultValue ?? {
                from: startOfMonth(todayDate()),
                to: endOfMonth(todayDate()),
            };
            navigate({
                search: looseSearch({
                    ...search,
                    [from]: fallback.from ? format(fallback.from, dateFormat) : undefined,
                    [to]: fallback.to ? format(fallback.to, dateFormat) : undefined,
                    page: undefined,
                }),
                replace: true,
            });
            setTimeout(() =>
                toast.warning(t("ui.date_picker.reversed_range"), {
                    id: "reversed-date-range",
                }),
            );
            return;
        }
        if (defaultValue && !fromDateString && !toDateString && !initialApplied.current) {
            initialApplied.current = true;
            navigate({
                search: looseSearch({
                    ...search,
                    [from]: defaultValue?.from ? format(defaultValue.from, dateFormat) : undefined,
                    [to]: defaultValue?.to ? format(defaultValue.to, dateFormat) : undefined,
                }),
                replace: true,
            });
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- faqat URL sana parametrlari o'zgarganda tekshiriladi; navigate/search qo'shilsa o'z navigate'i bilan sikl (search har navigatsiyada yangilanadi)
    }, [fromDateString, toDateString]);

    const parsedDate: DateRange | undefined = {
        from: isValidDateParam(fromDateString) ? parseDay(fromDateString!) : undefined,
        to: isValidDateParam(toDateString) ? parseDay(toDateString!) : undefined,
    };

    const handleOnChange = (range: DateRange | undefined) => {
        if (!disabled) {
            navigate({
                search: looseSearch({
                    ...search,
                    [from]: range?.from
                        ? format(range.from, dateFormat)
                        : undefined,
                    [to]: range?.to ? format(range.to, dateFormat) : undefined,
                    page: undefined,
                }),
            });
        }
    };

    function reset() {
        if (!disabled) {
            navigate({
                search: looseSearch({
                    ...search,
                    [from]: undefined,
                    [to]: undefined,
                    page: undefined,
                }),
            });
        }
    }

    return (
        <div
            className={cn(
                "relative flex items-center justify-between min-w-64 w-max",
                className
            )}
        >
            <DatePickerWithRange
                date={parsedDate}
                setDate={handleOnChange}
                disabled={disabled}
                addButtonProps={addButtonProps}
                {...props}
            />
            {(parsedDate.from || parsedDate.to) && !disabled && clearable && (
                <X
                    onClick={reset}
                    size={16}
                    className="text-destructive absolute right-2 cursor-pointer"
                />
            )}
        </div>
    );
}
