import { formatMoney } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"
import { n, type LedgerRow } from "./parts"
import { formatDateTime } from "./types"

export const VstLedgerBody = ({ ledger }: { ledger: { balance: string; rows: LedgerRow[] } | undefined }) => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col gap-2 max-h-[70vh] overflow-auto">
            <div className="flex justify-between text-sm font-semibold">
                <span>{t("vst.in_hand")}</span>
                <span>{formatMoney(n(ledger?.balance))} {t("page.som")}</span>
            </div>
            <div className="divide-y text-sm">
                {(ledger?.rows ?? []).map((r, i) => (
                    <div key={`${r.id}-${i}`} className="grid grid-cols-[120px_1fr_110px_110px] gap-2 py-1">
                        <span className="text-muted-foreground">{formatDateTime(r.date)}</span>
                        <span className="truncate">
                            {r.action === 2 ? t("vst.advance") : r.action === "settlement" ? t("vst.settlement") : r.category || "—"}
                            {r.comment ? ` — ${r.comment}` : ""}
                        </span>
                        <span className={cn("text-right", n(r.amount) < 0 ? "text-destructive" : "text-green-600")}>
                            {formatMoney(n(r.amount))}
                        </span>
                        <span className="text-right text-muted-foreground">{r.balance != null ? formatMoney(n(r.balance)) : ""}</span>
                    </div>
                ))}
            </div>
        </div>
    )
}
