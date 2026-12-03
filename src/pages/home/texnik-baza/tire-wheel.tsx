import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/datepicker"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import Select from "@/components/ui/select"
import { todayIso } from "@/lib/today-iso"
import { cn } from "@/lib/utils"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { fmtDate } from "../ombor/utils"
import type { Tire } from "./types"
import { STATUS_WHEEL, fmtKm } from "./utils"

export type WheelProps = {
    tire?: Tire | undefined
    code: string
    label: (code: string) => string
    canControl: boolean
    allTires: Tire[]
    positions: string[]
    onMove: (tire: Tire, position: string, date: string) => void
    moving: boolean
    onInstall: (position: string, old?: Tire) => void
}

export const Wheel = ({
    tire,
    code,
    label,
    canControl,
    allTires,
    positions,
    onMove,
    moving,
    onInstall,
}: WheelProps) => {
    const { t } = useTranslation()
    const [target, setTarget] = useState("")
    const [date, setDate] = useState(todayIso())

    const wheel = (
        <button
            type="button"
            disabled={!tire && !canControl}
            title={label(code)}
            className={cn(
                "flex h-14 w-9 sm:w-11 items-center justify-center rounded-md border-2 text-[10px] sm:text-xs font-semibold tabular-nums transition-transform",
                tire ?
                    STATUS_WHEEL[tire.status] + " hover:scale-105"
                :   STATUS_WHEEL.none + " opacity-60",
            )}
        >
            {tire && tire.pct !== null ? `${Math.round(tire.pct)}%` : ""}
        </button>
    )

    if (!tire) {
        if (!canControl) return wheel
        return (
            <Popover>
                <PopoverTrigger asChild>{wheel}</PopoverTrigger>
                <PopoverContent className="w-64 text-sm flex flex-col gap-3">
                    <div className="font-semibold">{label(code)}</div>
                    <Button size="sm" onClick={() => onInstall(code)}>
                        {t("tb.install_tire")}
                    </Button>
                </PopoverContent>
            </Popover>
        )
    }

    const options = positions
        .filter((p) => p !== tire.position)
        .map((p) => {
            const other = allTires.find((x) => x.position === p)
            return {
                value: p,
                label:
                    other ?
                        `${label(p)} · ${other.factory_number ?? other.product_name}`
                    :   label(p),
            }
        })

    return (
        <Popover>
            <PopoverTrigger asChild>{wheel}</PopoverTrigger>
            <PopoverContent className="w-72 text-sm flex flex-col gap-3">
                <div className="font-semibold">
                    {tire.position ? label(tire.position) : t("tb.unplaced")}
                </div>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                    <dt className="text-muted-foreground">
                        {t("tb.factory_number")}
                    </dt>
                    <dd className="text-right font-mono">
                        {tire.factory_number ?? "—"}
                    </dd>
                    <dt className="text-muted-foreground">{t("tb.product")}</dt>
                    <dd className="text-right">{tire.product_name}</dd>
                    <dt className="text-muted-foreground">
                        {t("tb.installed_at")}
                    </dt>
                    <dd className="text-right">{fmtDate(tire.installed_at)}</dd>
                    <dt className="text-muted-foreground">{t("tb.km_limit")}</dt>
                    <dd className="text-right tabular-nums">
                        {fmtKm(tire.km)}
                        {tire.km_limit ? ` / ${fmtKm(tire.km_limit)}` : ""}
                    </dd>
                </dl>
                {canControl && tire.position && (
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onInstall(tire.position, tire)}
                    >
                        {t("tb.replace_tire")}
                    </Button>
                )}
                {canControl && (
                    <div className="flex flex-col gap-2 border-t pt-3">
                        <span className="text-xs text-muted-foreground">
                            {t("tb.move_to")}
                        </span>
                        <Select
                            value={target}
                            setValue={setTarget}
                            options={options}
                            label={t("tb.choose_position")}
                        />
                        <DatePicker
                            fullWidth
                            date={date}
                            setDate={setDate}
                            placeholder={t("tb.date")}
                        />
                        <span className="text-xs text-muted-foreground">
                            {t("tb.swap_hint")}
                        </span>
                        <Button
                            size="sm"
                            disabled={!target}
                            loading={moving}
                            onClick={() => onMove(tire, target, date)}
                        >
                            {t("tb.move")}
                        </Button>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    )
}
