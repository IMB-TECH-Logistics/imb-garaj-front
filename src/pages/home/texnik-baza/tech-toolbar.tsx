import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useTranslation } from "react-i18next"
import type { TechKind } from "./types"

export const TechToolbar = ({ kind, onKindChange, searchInput, onSearchInput }: {
    kind: TechKind
    onKindChange: (kind: TechKind) => void
    searchInput: string
    onSearchInput: (value: string) => void
}) => {
    const { t } = useTranslation()
    return (
    <div className="flex flex-wrap items-center gap-3">
        <Tabs
            value={kind}
            onValueChange={(v) => onKindChange(v as TechKind)}
        >
            <TabsList>
                <TabsTrigger value="truck">{t("tb.truck")}</TabsTrigger>
                <TabsTrigger value="trailer">
                    {t("tb.trailer")}
                </TabsTrigger>
            </TabsList>
        </Tabs>
        <Input
            wrapperClassName="w-full sm:w-72"
            placeholder={t("tb.search")}
            value={searchInput}
            onChange={(e) => onSearchInput(e.target.value)}
        />
    </div>
    )
}
