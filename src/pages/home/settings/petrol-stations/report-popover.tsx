import { Button, buttonVariants } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { ChevronLeft, ChevronRight, Download } from "lucide-react"
import { useTranslation } from "react-i18next"

export const PetrolReportPopover = ({
    open,
    onOpenChange,
    year,
    setYear,
    isDownloading,
    months,
    onSelect,
}: {
    open: boolean
    onOpenChange: (v: boolean) => void
    year: number
    setYear: (fn: (y: number) => number) => void
    isDownloading: boolean
    months: string[][]
    onSelect: (idx: number) => void
}) => {
    const { t } = useTranslation()
    return (
                        <Popover open={open} onOpenChange={onOpenChange}>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="shrink-0" disabled={isDownloading} loading={isDownloading}>
                                    <Download size={16} className="mr-1" />
                                    {t("actions.download")}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[280px] p-3" align="end">
                                <div className="flex justify-center relative items-center mb-2">
                                    <span className="text-sm font-medium">{year}</span>
                                    <button aria-label={t("actions.prev")}
                                        onClick={() => setYear(y => y - 1)}
                                        className={cn(buttonVariants({ variant: "outline" }), "absolute left-0 h-7 w-7 p-0 flex items-center justify-center")}
                                    >
                                        <ChevronLeft size={14} />
                                    </button>
                                    <button aria-label={t("actions.next")}
                                        onClick={() => setYear(y => y + 1)}
                                        className={cn(buttonVariants({ variant: "outline" }), "absolute right-0 h-7 w-7 p-0 flex items-center justify-center")}
                                    >
                                        <ChevronRight size={14} />
                                    </button>
                                </div>
                                <table className="w-full border-collapse">
                                    <tbody>
                                        {months.map((row, ri) => (
                                            <tr key={ri} className="flex w-full">
                                                {row.map((name, ci) => {
                                                    const idx = ri * 4 + ci
                                                    return (
                                                        <td key={idx} className="h-10 w-1/4 text-center p-0">
                                                            <button
                                                                onClick={() => onSelect(idx)}
                                                                className={cn(buttonVariants({ variant: "ghost" }), "h-full w-full p-0 font-normal text-sm")}
                                                            >
                                                                {name}
                                                            </button>
                                                        </td>
                                                    )
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </PopoverContent>
                        </Popover>
    )
}
