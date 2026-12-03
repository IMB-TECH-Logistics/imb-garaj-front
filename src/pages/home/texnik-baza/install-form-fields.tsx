import { DatePicker } from "@/components/ui/datepicker"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useTranslation } from "react-i18next"
import type { OldAction } from "./install-types"
import type { Tire } from "./types"

type Props = {
    date: string
    setDate: (d: string) => void
    odometer: string
    setOdometer: (v: string) => void
    oldAction: OldAction
    setOldAction: (v: OldAction) => void
    errors: Record<string, string>
    old: Tire | undefined
}

const InstallFormFields = ({
    date, setDate, odometer, setOdometer, oldAction, setOldAction, errors, old,
}: Props) => {
    const { t } = useTranslation()
    const oldActions: { value: OldAction; label: string }[] = [
        { value: "remove", label: t("tb.old_remove") },
        { value: "repair", label: t("tb.old_repair") },
        { value: "write_off", label: t("tb.old_write_off") },
    ]
    return (
        <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5 text-sm">
                    {t("tb.date")}
                    <DatePicker
                        fullWidth
                        date={date}
                        setDate={setDate}
                        placeholder={t("tb.date")}
                        calendarProps={{
                            disabled: { after: new Date() },
                        }}
                    />
                    {errors.date && (
                        <span className="text-xs text-destructive">
                            {errors.date}
                        </span>
                    )}
                </div>
                <label className="flex flex-col gap-1.5 text-sm">
                    {t("tb.odometer_optional")}
                    <Input
                        type="number"
                        min={0}
                        value={odometer}
                        onChange={(e) => setOdometer(e.target.value)}
                    />
                    {errors.odometer && (
                        <span className="text-xs text-destructive">
                            {errors.odometer}
                        </span>
                    )}
                </label>
            </div>
            {errors.position && (
                <span className="text-xs text-destructive">
                    {errors.position}
                </span>
            )}

            {old && (
                <div className="flex flex-col gap-2 text-sm">
                    <span className="text-muted-foreground">
                        {t("tb.old_tire_action", {
                            number: old.factory_number ?? old.product_name,
                        })}
                    </span>
                    <RadioGroup
                        value={oldAction}
                        onValueChange={(v) => setOldAction(v as OldAction)}
                    >
                        {oldActions.map((a) => (
                            <label key={a.value} className="flex items-center gap-2">
                                <RadioGroupItem value={a.value} />
                                {a.label}
                            </label>
                        ))}
                    </RadioGroup>
                    {errors.old_action && (
                        <span className="text-xs text-destructive">
                            {errors.old_action}
                        </span>
                    )}
                </div>
            )}
        </>
    )
}

export default InstallFormFields
