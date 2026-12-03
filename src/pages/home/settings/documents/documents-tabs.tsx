import ParamTabs from "@/components/as-params/tabs"
import { useTranslation } from "react-i18next"
import type { DocumentAlerts } from "./types"

const CountBadge = ({ count }: { count: number }) =>
    count > 0 && (
        <span className="ml-1 rounded-full bg-red-600 text-white text-[11px] font-bold min-w-5 h-5 px-1.5 inline-flex items-center justify-center">
            {count}
        </span>
    )

export const DocumentsTabs = ({ alerts }: { alerts: DocumentAlerts | undefined }) => {
    const { t } = useTranslation()
    return (
        <ParamTabs
            paramName="tab"
            dontCleanOthers={false}
            className="mb-4"
            options={[
                {
                    value: "drivers",
                    label: (
                        <>
                            {t("documents_page.tab_drivers")}
                            <CountBadge count={alerts?.drivers ?? 0} />
                        </>
                    ),
                },
                {
                    value: "vehicles",
                    label: (
                        <>
                            {t("documents_page.tab_vehicles")}
                            <CountBadge count={alerts?.vehicles ?? 0} />
                        </>
                    ),
                },
            ]}
        />
    )
}
