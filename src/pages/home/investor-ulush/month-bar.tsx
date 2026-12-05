import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { Plus } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

type Props = {
    month: string
    version: string | null
    versions: string[]
    editable: boolean
    busy: boolean
    onMonth: (month: string) => void
    onCreate: (month: string) => void
}

export const MonthBar = ({ month, version, versions, editable, busy, onMonth, onCreate }: Props) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const [open, setOpen] = useState(false)
    const [draft, setDraft] = useState(month)
    const hasOwn = versions.includes(month)
    const source = [...versions].reverse().find((v) => v <= draft) ?? versions[0]
    const exists = versions.includes(draft)
    return (
        <div className="flex flex-wrap items-center gap-2">
            {version ? (
                <Badge variant={hasOwn ? "default" : "outline"} className="font-normal">
                    {hasOwn
                        ? t("investor_shares.own_list", { defaultValue: "Shu oyning o'z ro'yxati" })
                        : t("investor_shares.uses_list", { defaultValue: "{{month}} ro'yxati amal qiladi", month: label(version) })}
                </Badge>
            ) : (
                <span className="text-sm text-muted-foreground">{t("investor_shares.no_list", { defaultValue: "Ro'yxat yo'q" })}</span>
            )}
            <input
                type="month"
                aria-label={t("investor_shares.pick_month", { defaultValue: "Oy" })}
                value={month}
                onChange={(e) => e.target.value && onMonth(e.target.value)}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-auto cursor-pointer")}
            />
            {editable && (
                <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => {
                        setDraft(month)
                        setOpen(true)
                    }}
                >
                    <Plus className="h-4 w-4" />
                    {t("investor_shares.new_list", { defaultValue: "Yangi oy ro'yxati" })}
                </Button>
            )}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t("investor_shares.new_list", { defaultValue: "Yangi oy ro'yxati" })}</DialogTitle>
                        <DialogDescription>
                            {t("investor_shares.new_list_hint", {
                                defaultValue: "Ro'yxat tanlangan oydan boshlab, keyingi ro'yxatgacha amal qiladi. Oldingi ro'yxat nusxa qilib olinadi, keyin egalarini o'zgartirasiz.",
                            })}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-3">
                        <label className="flex flex-col gap-1 text-sm font-medium">
                            {t("investor_shares.from_month", { defaultValue: "Qaysi oydan amal qiladi" })}
                            <input type="month" value={draft} onChange={(e) => setDraft(e.target.value)} className="h-9 rounded-md border bg-background px-2 text-sm" />
                        </label>
                        {exists ? (
                            <p className="text-sm text-destructive">{t("investor_shares.list_exists", { defaultValue: "Bu oy uchun ro'yxat allaqachon bor." })}</p>
                        ) : (
                            source && (
                                <p className="text-sm text-muted-foreground">
                                    {t("investor_shares.copy_from", { defaultValue: "Nusxa olinadi: {{month}} ro'yxati", month: label(source) })}
                                </p>
                            )
                        )}
                        {!!versions.length && (
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs text-muted-foreground">{t("investor_shares.lists", { defaultValue: "Bor ro'yxatlar:" })}</span>
                                {versions.map((v) => (
                                    <Badge key={v} variant="outline" className="font-normal">
                                        {label(v)}
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setOpen(false)}>
                            {t("actions.cancel")}
                        </Button>
                        <Button
                            disabled={!draft || exists || busy}
                            onClick={() => {
                                onCreate(draft)
                                setOpen(false)
                            }}
                        >
                            {t("actions.add")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
