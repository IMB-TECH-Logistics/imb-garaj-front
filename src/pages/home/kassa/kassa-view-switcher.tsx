import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useTranslation } from "react-i18next"

export const KassaViewSwitcher = ({ view, onChange }: { view: string; onChange: (val: string) => void }) => {
    const { t } = useTranslation()
    return (
        <Tabs value={view} onValueChange={onChange}>
            <TabsList className="h-9">
                <TabsTrigger value="transactions">
                    {t("page.transactions")}
                </TabsTrigger>
                <TabsTrigger value="requests">
                    {t("kassa.requests_tab")}
                </TabsTrigger>
                <TabsTrigger value="logs">
                    {t("kassa_log.title")}
                </TabsTrigger>
                <TabsTrigger value="report">
                    {t("kassa.report_tab")}
                </TabsTrigger>
            </TabsList>
        </Tabs>
    )
}
