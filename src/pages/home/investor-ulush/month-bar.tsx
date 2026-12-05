import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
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
    const [draft, setDraft] = useState("")
    const hasOwn = versions.includes(month)
    return (
        <Card className="min-w-0">
            <CardContent className="flex flex-col gap-3 p-3">
                <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 text-sm font-medium">
                        {t("investor_shares.pick_month", { defaultValue: "Oy" })}
                        <input
                            type="month"
                            value={month}
                            onChange={(e) => e.target.value && onMonth(e.target.value)}
                            className="h-9 rounded-md border bg-background px-2 text-sm"
                        />
                    </label>
                    <span className="text-sm text-muted-foreground">
                        {version
                            ? hasOwn
                                ? t("investor_shares.own_list", { defaultValue: "Shu oyning o'z ro'yxati" })
                                : t("investor_shares.uses_list", { defaultValue: "{{month}} dagi ro'yxat amal qiladi", month: label(version) })
                            : t("investor_shares.no_list", { defaultValue: "Ro'yxat yo'q" })}
                    </span>
                    {editable && !hasOwn && (
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => onCreate(month)}>
                            {t("investor_shares.create_for_month", { defaultValue: "{{month}} uchun alohida ro'yxat ochish", month: label(month) })}
                        </Button>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">{t("investor_shares.lists", { defaultValue: "Ro'yxatlar (qaysi oydan amal qiladi):" })}</span>
                    {versions.map((v) => (
                        <button key={v} type="button" onClick={() => onMonth(v)}>
                            <Badge variant={v === version ? "default" : "outline"}>{label(v)}</Badge>
                        </button>
                    ))}
                    {editable && (
                        <span className="ml-auto flex items-center gap-2">
                            <input type="month" value={draft} onChange={(e) => setDraft(e.target.value)} className="h-8 rounded-md border bg-background px-2 text-xs" />
                            <Button size="sm" variant="secondary" disabled={!draft || busy || versions.includes(draft)} onClick={() => onCreate(draft)}>
                                {t("investor_shares.new_list", { defaultValue: "Yangi oy ro'yxati" })}
                            </Button>
                        </span>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}
