import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { RefreshCw } from "lucide-react"
import { useTranslation } from "react-i18next"

// GARAJ-05-UI-13: overview yuklanmagan yoki xato bo'lsa panel «0 so'm» ko'rsatmasin
export const OverviewState = ({ error, status, onRetry, bare }: { error: boolean; status?: number | undefined; onRetry: () => void; bare?: boolean | undefined }) => {
    const { t } = useTranslation()
    const body = error ? (
        <>
            <p className="text-sm text-destructive">{t("messages.load_error", { status: status ?? "—" })}</p>
            <Button variant="outline" size="sm" onClick={onRetry}>
                <RefreshCw size={14} />
                {t("actions.refresh")}
            </Button>
        </>
    ) : (
        <p className="text-sm text-muted-foreground animate-pulse">{t("messages.loading")}</p>
    )
    if (bare) return <div role="status" aria-live="polite" className="flex flex-col gap-3 items-start">{body}</div>
    return (
        <Card className="lg:h-full min-h-0 overflow-hidden" role="status" aria-live="polite">
            <CardContent className="p-3 flex flex-col gap-3 items-start">{body}</CardContent>
        </Card>
    )
}
