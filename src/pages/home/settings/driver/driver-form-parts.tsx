import { Button } from "@/components/ui/button"
import { Controller } from "react-hook-form"
import { useTranslation } from "react-i18next"
import type { DriversType } from '@/types/settings'
import type { Control, Path, UseFormReturn, UseFieldArrayReturn } from "react-hook-form"

export const YesNo = ({
    control,
    name,
    label,
}: {
    control: Control<DriverFormValues>
    name: Path<DriverFormValues>
    label: string
}) => {
    const { t } = useTranslation()
    return (
        <Controller
            control={control}
            name={name}
            render={({ field }) => (
                <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium">{label}</span>
                    <div className="flex gap-2">
                        {[true, false].map((v) => (
                            <Button
                                key={String(v)}
                                type="button"
                                size="sm"
                                variant={field.value === v ? "default" : "outline"}
                                onClick={() => field.onChange(field.value === v ? null : v)}
                            >
                                {v ? t("actions.yes") : t("actions.no")}
                            </Button>
                        ))}
                    </div>
                </div>
            )}
        />
    )
}

const LICENSE_CATEGORIES = ["A", "B", "C", "D", "E", "CE", "DE"]

export const CategoryPicker = ({ control, label }: { control: Control<DriverFormValues>; label: string }) => (
    <Controller
        control={control}
        name="driver.license_categories"
        render={({ field }) => {
            const value: string[] = Array.isArray(field.value) ? field.value : []
            return (
                <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium">{label}</span>
                    <div className="flex flex-wrap gap-2">
                        {LICENSE_CATEGORIES.map((c) => {
                            const on = value.includes(c)
                            return (
                                <Button
                                    key={c}
                                    type="button"
                                    size="sm"
                                    className="min-w-10"
                                    variant={on ? "default" : "outline"}
                                    onClick={() =>
                                        field.onChange(on ? value.filter((x) => x !== c) : [...value, c])
                                    }
                                >
                                    {c}
                                </Button>
                            )
                        })}
                    </div>
                </div>
            )
        }}
    />
)

export type DriverFormValues = DriversType & { photo_file?: File | string | null | undefined }

export type DriverSectionCtx = {
    form: UseFormReturn<DriverFormValues>
    page: boolean
    sectionCls: string
    titleCls: string
    gridCls: string
    currentDriver?: DriversType | null | undefined
    adultBefore: Date
    maritalOptions: { id: string; name: string }[]
    healthOptions: { id: string; name: string }[]
    jobs: UseFieldArrayReturn<DriverFormValues, never, "id">
    hadAccident: unknown
    health: unknown
    convicted: unknown
}
