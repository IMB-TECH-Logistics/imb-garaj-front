import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus } from "lucide-react"
import { useTranslation } from "react-i18next"
import { num } from "./api"

type Props = {
    canEdit: boolean
    share: string
    savedShare: string | undefined
    saving: boolean
    onShare: (v: string) => void
    onSave: () => void
    onAdd: () => void
}

export const RentCardHeader = ({ canEdit, share, savedShare, saving, onShare, onSave, onAdd }: Props) => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col">
                <h2 className="text-base font-semibold">
                    {t("fin_report.rent_card.title")}
                </h2>
                <span className="text-xs text-muted-foreground">
                    {t("fin_report.rent_card.hint")}
                </span>
            </div>
            <div className="flex items-end gap-2">
                <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                    {t("fin_report.rent_card.dividend_share")}
                    <Input
                        className="w-24 text-right"
                        type="number"
                        min={0}
                        max={100}
                        value={share}
                        disabled={!canEdit}
                        onChange={(e) => onShare(e.target.value)}
                    />
                </label>
                {canEdit && num(share) !== num(savedShare) && (
                    <Button size="sm" loading={saving} onClick={onSave}>
                        {t("actions.save")}
                    </Button>
                )}
                {canEdit && (
                    <Button variant="outline" onClick={onAdd}>
                        <Plus className="w-4 h-4" />
                        {t("fin_report.rent_card.add")}
                    </Button>
                )}
            </div>
        </div>
    )
}
