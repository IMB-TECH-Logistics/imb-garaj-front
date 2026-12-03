import { useTranslation } from "react-i18next"
import { fmtDate } from "../ombor/utils"
import type { Passport } from "./types"

export const PassportCouplings = ({ couplings }: { couplings: Passport["couplings"] }) => {
    const { t } = useTranslation()
    return (
            <section className="rounded-lg border p-4 flex flex-col gap-3">
                <h2 className="font-semibold">🔗 {t("tb.couplings")}</h2>
                {!couplings.length ?
                    <p className="text-sm text-muted-foreground">
                        {t("tb.couplings_empty")}
                    </p>
                :   <ul className="flex flex-col divide-y text-sm">
                        {couplings.map((c) => (
                            <li
                                key={c.id}
                                className="flex flex-wrap items-center justify-between gap-2 py-2"
                            >
                                <span className="font-medium">
                                    {c.truck.plate} + {c.trailer.plate}
                                </span>
                                <span className="text-muted-foreground tabular-nums">
                                    {fmtDate(c.start)} –{" "}
                                    {c.end ? fmtDate(c.end) : t("tb.coupling_until")}
                                </span>
                            </li>
                        ))}
                    </ul>
                }
            </section>
    )
}
