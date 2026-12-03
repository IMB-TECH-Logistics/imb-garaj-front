import ParamDateRange from "@/components/as-params/date-picker-range"
import { InlineBreadcrumb } from "@/components/header/breadcrumbs"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import type { TFunction } from "i18next"

export const ManagersTripsHead = ({ t, counts, vehicleLabel, hasControl, handleAdd, addDisabled, isError, isNotFound }: {
    t: TFunction
    counts: (number | undefined)[]
    vehicleLabel: string
    hasControl: boolean
    handleAdd: () => void
    addDisabled: boolean
    isError: boolean
    isNotFound: boolean
}) => (
    <div className="mb-4">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                <InlineBreadcrumb
                    counts={counts}
                    trailing={<span>{vehicleLabel}</span>}
                />
            </div>
            <div className="flex items-center gap-3">
                <ParamDateRange
                    from="from_date"
                    to="to_date"
                />
                {/* <Button
                    variant="outline"
                    onClick={openAlertSettings}
                    title={t("alerts.vehicle_settings.title")}
                    aria-label={t("alerts.vehicle_settings.title")}
                >
                    <BellRing size={16} />
                    <span className="hidden lg:inline">{t("alerts.vehicle_settings.title")}</span>
                </Button> */}
                {hasControl && (
                    <Button onClick={handleAdd} disabled={addDisabled}>
                        <Plus size={16} />
                        {t("actions.start")}
                    </Button>
                )}
            </div>
        </div>
        {isError && (
            <p className="py-10 text-center text-destructive">
                {isNotFound ? t("page.not_found") : t("messages.error")}
            </p>
        )}
    </div>
)
