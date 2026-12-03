import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { TECH_BASE } from "@/constants/api-endpoints"
import { usePatch } from "@/hooks/usePatch"
import { handleFormError } from "@/lib/show-form-errors"
import { useQueryClient } from "@tanstack/react-query"
import { Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import type { Axle } from "./types"

export const useInvalidate = () => {
    const queryClient = useQueryClient()
    return () =>
        queryClient.invalidateQueries({
            predicate: (q) => String(q.queryKey[0]).startsWith(TECH_BASE),
        })
}

export const LayoutDialog = ({
    id,
    axles,
    open,
    onOpenChange,
}: {
    id: number
    axles: Axle[]
    open: boolean
    onOpenChange: (open: boolean) => void
}) => {
    const { t } = useTranslation()
    const invalidate = useInvalidate()
    const [draft, setDraft] = useState<Axle[]>(axles)

    const { mutate, isPending } = usePatch({
        onSuccess: () => {
            toast.success(t("tb.layout_saved"))
            invalidate()
            onOpenChange(false)
        },
        onError: (e: unknown) => handleFormError(e),
    })

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (next) setDraft(axles)
                onOpenChange(next)
            }}
        >
            <DialogContent className="max-w-sm">
                <DialogHeader>
                    <DialogTitle>{t("tb.edit_layout")}</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-2">
                    {draft.map((axle, i) => (
                        <div
                            key={i}
                            className="flex items-center justify-between gap-3 rounded-md border px-3 py-2"
                        >
                            <span className="text-sm font-medium">
                                {t("tb.axle", { n: i + 1 })}
                            </span>
                            <label className="flex items-center gap-2 text-sm">
                                {t("tb.dual")}
                                <Switch
                                    checked={axle.dual}
                                    onCheckedChange={(dual) =>
                                        setDraft(
                                            draft.map((a, j) =>
                                                j === i ? { dual } : a,
                                            ),
                                        )
                                    }
                                />
                            </label>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8 !text-red-500"
                                icon={<Trash2 size={16} />}
                                onClick={() =>
                                    setDraft(draft.filter((_, j) => j !== i))
                                }
                            />
                        </div>
                    ))}
                    <Button
                        variant="outline"
                        icon={<Plus size={16} />}
                        onClick={() => setDraft([...draft, { dual: true }])}
                    >
                        {t("tb.add_axle")}
                    </Button>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        {t("actions.cancel")}
                    </Button>
                    <Button
                        loading={isPending}
                        disabled={!draft.length}
                        onClick={() =>
                            mutate(`${TECH_BASE}/${id}`, { axles: draft })
                        }
                    >
                        {t("actions.save")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
