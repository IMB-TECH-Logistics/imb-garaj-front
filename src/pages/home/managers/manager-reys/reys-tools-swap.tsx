import type { TFunction } from "i18next"
import { Button } from "@/components/ui/button"
import { MANAGERS_TRIPS } from "@/constants/api-endpoints"
import { useConfirm } from "@/hooks/useConfirm"
import { usePost } from "@/hooks/usePost"
import { ArrowDown, ArrowUp } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import type { ManagerOrders } from '@/types/managers'
import { errorText, useRefreshTrip } from "./reys-tools-shared"

export type SwapPreview = {
    breaks_before: number
    breaks_after: number
    worse: boolean
    impossible: { from_place: string; to_place: string; km: number; minutes: number; need_minutes: number }[]
}

export const hm = (t: TFunction, minutes: number) =>
    minutes >= 60 ? t("reys_order.hm", { h: Math.floor(minutes / 60), m: minutes % 60 }) : t("reys_order.m", { m: minutes })

/** ↑ / ↓ — qo'shni tugagan reys bilan o'rin (holat vaqtlari) almashtirish.
 *  Avval oldindan ko'rish: zanjir uzilishi va imkonsiz bo'sh yurishlar ogohlantiriladi,
 *  qarorni menejer qiladi. */
export function useSwapOrders(tripId?: string) {
    const { t } = useTranslation()
    const refresh = useRefreshTrip()
    const confirm = useConfirm()
    const { mutate, mutateAsync, isPending } = usePost<unknown, SwapPreview>({})

    const swap = async (current: ManagerOrders, other?: ManagerOrders) => {
        if (!tripId || !other) return
        const url = `${MANAGERS_TRIPS}/${tripId}/swap-orders`
        let preview: SwapPreview
        try {
            preview = await mutateAsync(url, { first: current.id, second: other.id, preview: true })
        } catch (e: unknown) {
            toast.error(errorText(e, t("reys_order.swap_error")))
            return
        }
        const ok = await confirm({
            title: preview.worse ? t("reys_order.swap_worse_title") : t("reys_order.swap_title"),
            description: (
                <span className="flex flex-col gap-2 text-left">
                    <span>
                        {current.loading_name} → {current.unloading_name} ⇄ {other.loading_name} → {other.unloading_name}
                    </span>
                    <span className={preview.breaks_after > preview.breaks_before ? "font-medium text-destructive" : preview.breaks_after < preview.breaks_before ? "font-medium text-green-600" : ""}>
                        {t("reys_order.breaks", { before: preview.breaks_before, after: preview.breaks_after })}
                    </span>
                    {preview.impossible.map((row) => (
                        <span key={`${row.from_place}-${row.to_place}-${row.minutes}`} className="font-medium text-destructive">
                            ⚠ {t("reys_order.impossible_leg", {
                                from: row.from_place,
                                to: row.to_place,
                                km: Math.round(row.km),
                                time: hm(t, row.minutes),
                                need: hm(t, row.need_minutes),
                            })}
                        </span>
                    ))}
                    {preview.worse && <span>{t("reys_order.swap_worse_hint")}</span>}
                </span>
            ),
        })
        if (!ok) return
        mutate(
            url,
            { first: current.id, second: other.id },
            {
                onSuccess: () => {
                    toast.success(t("reys_order.swapped"))
                    refresh()
                },
                onError: (e: unknown) => toast.error(errorText(e, t("reys_order.swap_error"))),
            },
        )
    }
    return { swap, isPending }
}

export function SwapArrows({
    onUp,
    onDown,
    disabled,
    title,
}: {
    onUp?: (() => void) | undefined
    onDown?: (() => void) | undefined
    disabled?: boolean | undefined
    title?: string | undefined
}) {
    const { t } = useTranslation()
    return (
        <span className="inline-flex items-center gap-1">
            <Button
                size="sm"
                variant="ghost"
                className="h-3 p-0"
                title={title ?? t("reys_order.move_up")}
                disabled={disabled || !onUp}
                icon={<ArrowUp size={15} />}
                onClick={(e) => {
                    e.stopPropagation()
                    onUp?.()
                }}
            />
            <Button
                size="sm"
                variant="ghost"
                className="h-3 p-0"
                title={title ?? t("reys_order.move_down")}
                disabled={disabled || !onDown}
                icon={<ArrowDown size={15} />}
                onClick={(e) => {
                    e.stopPropagation()
                    onDown?.()
                }}
            />
        </span>
    )
}
