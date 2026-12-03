import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import type { OmborSearchParams } from "./types"
import { OwedPart } from "./debts-owed"
import { MinePart } from "./debts-mine"

const DebtsSection = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { dtab } = useSearch({ strict: false }) as OmborSearchParams
    const active = dtab === "mine" ? "mine" : "owed"

    return (
        <div className="flex flex-col w-full gap-3">
            <Tabs
                value={active}
                onValueChange={(value) =>
                    navigate({
                        search: (prev: Record<string, unknown>) => ({
                            ...prev,
                            dtab: value === "owed" ? undefined : value,
                            creditor: undefined,
                            page: undefined,
                            ppage: undefined,
                            hpage: undefined,
                        }),
                    } as never)
                }
            >
                <TabsList>
                    <TabsTrigger value="owed">{t("wh.debt.owed_to_me")}</TabsTrigger>
                    <TabsTrigger value="mine">{t("wh.debt.my_debt")}</TabsTrigger>
                </TabsList>
            </Tabs>
            {active === "owed" ? <OwedPart /> : <MinePart />}
        </div>
    )
}

export default DebtsSection
