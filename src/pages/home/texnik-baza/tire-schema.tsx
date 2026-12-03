import { Button } from "@/components/ui/button"
import { TECH_BASE } from "@/constants/api-endpoints"
import { usePost } from "@/hooks/usePost"
import { handleFormError } from "@/lib/show-form-errors"
import { Settings2 } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import type { Axle, Tire } from "./types"
import InstallDialog from "./install-dialog"
import { positionsOf } from "./utils"
import { Wheel } from "./tire-wheel"
import { useInvalidate, LayoutDialog } from "./tire-layout-dialog"

type Props = {
    id: number
    axles: Axle[]
    tires: Tire[]
    canControl: boolean
}

export const usePositionLabel = (axles: Axle[]) => {
    const { t } = useTranslation()
    return (code: string) => {
        const match = /^(\d+)([LR])([OI])$/.exec(code)
        if (!match) return code
        const axle = Number(match[1])
        const side = match[2] === "L" ? t("tb.left") : t("tb.right")
        const dual = axles[axle - 1]?.dual
        const layer =
            dual ?
                `, ${match[3] === "O" ? t("tb.outer") : t("tb.inner")}`
            :   ""
        return `${t("tb.axle", { n: axle })}, ${side}${layer}`
    }
}

const TireSchema = ({ id, axles, tires, canControl }: Props) => {
    const { t } = useTranslation()
    const invalidate = useInvalidate()
    const label = usePositionLabel(axles)
    const [layoutOpen, setLayoutOpen] = useState(false)
    const [installTarget, setInstallTarget] = useState<{
        position: string
        old?: Tire | undefined
    } | null>(null)
    const positions = positionsOf(axles)

    const { mutate, isPending } = usePost({
        onSuccess: () => {
            toast.success(t("tb.moved_ok"))
            invalidate()
        },
        onError: (e: unknown) => handleFormError(e),
    })

    const move = (tire: Tire, position: string, date: string) => {
        const other = tires.find((x) => x.position === position)
        mutate(`${TECH_BASE}/${id}/tires/move`, {
            lot_id: tire.lot_id,
            position,
            date,
            ...(other ? { swap_with_lot_id: other.lot_id } : {}),
        })
    }

    const byPosition = new Map(tires.map((x) => [x.position, x]))
    const unplaced = tires.filter((x) => !x.position || !positions.includes(x.position))

    const wheelProps = {
        label,
        canControl,
        allTires: tires,
        positions,
        onMove: move,
        moving: isPending,
        onInstall: (position: string, old?: Tire) =>
            setInstallTarget({ position, old }),
    }

    const renderWheel = (code: string) => (
        <Wheel
            key={code}
            code={code}
            tire={byPosition.get(code)}
            {...wheelProps}
        />
    )

    return (
        <section className="rounded-lg border p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold">🛞 {t("tb.tire_schema")}</h2>
                {canControl && (
                    <Button
                        variant="ghost"
                        size="sm"
                        icon={<Settings2 size={14} />}
                        onClick={() => setLayoutOpen(true)}
                    >
                        {t("tb.edit_layout")}
                    </Button>
                )}
            </div>

            <div className="mx-auto flex flex-col items-center gap-3 py-2">
                <span className="text-xs text-muted-foreground">
                    ▲ {t("tb.front")}
                </span>
                {axles.map((axle, i) => {
                    const n = i + 1
                    return (
                        <div key={i} className="flex items-center gap-1">
                            <div className="flex gap-1">
                                {renderWheel(`${n}LO`)}
                                {axle.dual && renderWheel(`${n}LI`)}
                            </div>
                            <div className="h-1.5 w-8 sm:w-14 rounded bg-border" />
                            <div className="flex gap-1">
                                {axle.dual && renderWheel(`${n}RI`)}
                                {renderWheel(`${n}RO`)}
                            </div>
                        </div>
                    )
                })}
            </div>

            {unplaced.length > 0 && (
                <div className="flex flex-col gap-2 border-t pt-3">
                    <span className="text-xs text-muted-foreground">
                        {t("tb.unplaced")}
                    </span>
                    <div className="flex flex-wrap gap-2">
                        {unplaced.map((tire) => (
                            <Wheel
                                key={tire.lot_id}
                                code=""
                                tire={tire}
                                {...wheelProps}
                            />
                        ))}
                    </div>
                </div>
            )}

            <InstallDialog
                id={id}
                target={installTarget}
                label={label}
                onClose={() => setInstallTarget(null)}
            />

            <LayoutDialog
                id={id}
                axles={axles}
                open={layoutOpen}
                onOpenChange={setLayoutOpen}
            />
        </section>
    )
}

export default TireSchema
