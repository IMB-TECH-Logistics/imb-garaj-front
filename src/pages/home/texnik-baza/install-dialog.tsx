import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useTranslation } from "react-i18next"
import InstallFormFields from "./install-form-fields"
import InstallTireList from "./install-tire-list"
import { useInstallTire } from "./use-install-tire"
import type { Tire } from "./types"

type Props = {
    id: number
    target: { position: string; old?: Tire | undefined } | null
    label: (code: string) => string
    onClose: () => void
}

const InstallDialog = ({ id, target, label, onClose }: Props) => {
    const { t } = useTranslation()
    const s = useInstallTire(id, target, onClose)
    const actionLabel =
        target?.old ? t("tb.replace_tire") : t("tb.install_tire")

    return (
        <Dialog open={s.open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {actionLabel}
                        {target?.position ? ` · ${label(target.position)}` : ""}
                    </DialogTitle>
                </DialogHeader>

                <div className="flex flex-col gap-3">
                    <Input
                        placeholder={t("tb.search_tire")}
                        value={s.searchInput}
                        onChange={(e) => s.setSearchInput(e.target.value)}
                    />
                    <InstallTireList
                        list={s.list}
                        isLoading={s.isLoading}
                        lotId={s.lotId}
                        onPick={s.setLotId}
                    />
                    {s.errors.lot_id && (
                        <span className="text-xs text-destructive">
                            {s.errors.lot_id}
                        </span>
                    )}
                    <InstallFormFields
                        date={s.date}
                        setDate={s.setDate}
                        odometer={s.odometer}
                        setOdometer={s.setOdometer}
                        oldAction={s.oldAction}
                        setOldAction={s.setOldAction}
                        errors={s.errors}
                        old={target?.old}
                    />
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        {t("actions.cancel")}
                    </Button>
                    <Button
                        loading={s.isPending}
                        disabled={!s.lotId}
                        onClick={s.submit}
                    >
                        {actionLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default InstallDialog
