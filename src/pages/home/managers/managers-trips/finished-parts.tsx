import type { Control } from "react-hook-form"
import type { ManagerTrips } from "@/types/managers"
import type { ErrorLike } from "@/lib/api-error"
import { AlertTriangle, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import FileUpload from "@/components/form/file-upload"
import { Button } from "@/components/ui/button"

export const errorTextOf = (e: unknown, fallback: string) => {
    const d = (e as ErrorLike | undefined)?.response?.data as Record<string, unknown> | undefined
    if (!d) return fallback
    if (d.detail) return String(d.detail)
    const first = Object.values(d)[0]
    return Array.isArray(first) ? String(first[0]) : typeof first === "string" ? first : fallback
}

export const unconfirmedCount = (e: unknown) => {
    const v = (e as { response?: { data?: { unconfirmed_orders?: unknown } | undefined } | undefined } | undefined)?.response?.data?.unconfirmed_orders
    const n = Number(Array.isArray(v) ? v[0] : v)
    return n > 0 ? n : null
}

export function SalaryStatusBanner({ canFinish, paidOrders, totalOrders, unpaidCount, goToSalaryPage }: {
    canFinish: boolean
    paidOrders: number
    totalOrders: number
    unpaidCount: number
    goToSalaryPage: () => void
}) {
    const { t } = useTranslation()
    return (
            <div
                className={`mb-4 rounded-md border p-3 flex flex-col gap-2 ${
                    canFinish
                        ? "border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20"
                        : "border-amber-200 bg-amber-50 dark:bg-amber-950/20"
                }`}
            >
                <div className="flex items-start gap-2">
                    <AlertTriangle
                        size={16}
                        className={
                            canFinish ? "text-emerald-600" : "text-amber-600"
                        }
                    />
                    <div className="flex-1 text-sm">
                        <div className="font-medium">
                            {t("trips.finish.salary_status", { paid: paidOrders, total: totalOrders })}
                        </div>
                        {!canFinish && (
                            <div className="text-[12px] text-muted-foreground mt-0.5">
                                {t("trips.finish.unpaid_hint", { count: unpaidCount })}
                            </div>
                        )}
                    </div>
                </div>
                {!canFinish && (
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="self-end"
                        onClick={goToSalaryPage}
                    >
                        {t("trips.finish.go_to_salary")}
                    </Button>
                )}
            </div>
    )
}

export function FinishEndImage({ endImage, endMileage, control, onRemove }: {
    endImage: File | string | null
    endMileage: unknown
    control: Control<ManagerTrips>
    onRemove: () => void
}) {
    const { t } = useTranslation()
    return (
        <>
                {endImage ? (
                    <div className="relative w-24 h-24">
                        <img
                            src={
                                endImage instanceof File
                                    ? URL.createObjectURL(endImage)
                                    : endImage
                            }
                            alt=""
                            className="w-24 h-24 object-cover rounded-md"
                        />
                        <button aria-label={t("actions.close")}
                            type="button"
                            onClick={() => onRemove()}
                            className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center"
                        >
                            <X width={12} />
                        </button>
                    </div>
                ) : endMileage ? (
                    <FileUpload
                        control={control}
                        name="end_mileage_image"
                        multiple={false}
                        isPaste={true}
                        hideClearable={true}
                    />
                ) : null}
        </>
    )
}

export function UnconfirmedWarning({ count, closing, onForce }: { count: number; closing: boolean; onForce: () => void }) {
    const { t } = useTranslation()
    return (
                <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 flex items-center justify-between gap-3 text-sm">
                    <span>
                        {t("trips.finish.unconfirmed_warning", { count })}
                    </span>
                    <Button
                        type="button"
                        variant="destructive"
                        loading={closing}
                        onClick={onForce}
                    >
                        {t("trips.finish.close_anyway")}
                    </Button>
                </div>
    )
}
