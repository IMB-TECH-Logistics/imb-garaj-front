import { addMoney, mulMoney, subMoney } from "@/lib/money-math"
import { roundMoney } from "@/lib/number-format"
import { cn } from "@/lib/utils"
import { num } from "@/pages/home/kontragent/api"
import { Link } from "@tanstack/react-router"
import { Dispatch, SetStateAction } from "react"
import { useTranslation } from "react-i18next"
import { MonthlyReport } from "./api"
import { Money } from "./index"


// Server ROUND_HALF_UP (G-78, GARAJ-02-CLEAN-33): 0,5 moduli bo'yicha oshadi.
// Eski nom (roundEven, HALF_EVEN) saqlanmadi: faqat shu faylda ishlatilgan.
export const roundEven = (v: number) => roundMoney(v)

export const PCT_RE = /^(100(\.0{0,2})?|\d{0,2}(\.\d{0,2})?)$/

export const DistributionTable = ({
    report,
    firm,
    setFirm,
    shares,
    setShares,
    pctInput,
    owner,
    net,
    base,
    pool,
    investorsPct,
    investorsTotal,
    investorsSum,
}: {
    report: MonthlyReport
    firm: string
    setFirm: Dispatch<SetStateAction<string>>
    shares: Record<number, string>
    setShares: Dispatch<SetStateAction<Record<number, string>>>
    pctInput: (value: string, onChange: (v: string) => void) => JSX.Element
    owner: (id: number) => MonthlyReport["owners"][number] | undefined
    net: number
    base: number
    pool: number
    investorsPct: number
    investorsTotal: number
    investorsSum: number
}) => {
    const { t } = useTranslation()
    return (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] table-fixed text-sm">
                        <colgroup>
                            <col className="w-[30%]" />
                            <col className="w-[16%]" />
                            <col className="w-[18%]" />
                            <col className="w-[18%]" />
                            <col className="w-[18%]" />
                        </colgroup>
                        <thead>
                            <tr className="text-muted-foreground text-xs border-b">
                                <th className="text-left font-medium py-2 pr-2">
                                    {t("fin_report.dist.who")}
                                </th>
                                <th className="text-right font-medium py-2 px-2">
                                    {t("fin_report.dist.pct")}
                                </th>
                                <th className="text-right font-medium py-2 px-2">
                                    {t("fin_report.dist.profit_share")}
                                </th>
                                <th className="text-right font-medium py-2 px-2">
                                    {report.leasing_mode ?
                                        t("fin_report.lines.leasing")
                                    :   t("fin_report.dist.rent")}
                                </th>
                                <th className="text-right font-medium py-2 pl-2">
                                    {t("fin_report.dist.to_kontragent")}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="border-b bg-muted/40">
                                <td className="py-2 pr-2 font-semibold">
                                    {t("fin_report.dist.net")}
                                </td>
                                <td className="py-2 px-2 text-right tabular-nums text-muted-foreground">
                                    100%
                                </td>
                                <td className="py-2 px-2 text-right">
                                    <Money value={net} strong />
                                </td>
                                <td colSpan={2} />
                            </tr>
                            <tr className="border-b">
                                <td className="py-2 pr-2 font-medium">
                                    {t("fin_report.dist.firm")}
                                </td>
                                <td className="py-2 px-2 text-right">
                                    {pctInput(firm, setFirm)}
                                </td>
                                <td className="py-2 px-2 text-right">
                                    <Money
                                        value={roundEven(
                                            mulMoney(base, num(firm)) / 100,
                                        )}
                                    />
                                </td>
                                <td className="py-2 px-2 text-right text-muted-foreground">
                                    —
                                </td>
                                <td className="py-2 pl-2 text-right text-muted-foreground">
                                    —
                                </td>
                            </tr>
                            {(report.shares.length > 0 || num(firm) === 100) && (
                                <tr className="border-b">
                                    <td className="py-2 pr-2 font-medium">
                                        {t("fin_report.dist.investors")}
                                    </td>
                                    <td className="py-2 px-2 text-right tabular-nums">
                                        {investorsPct}%
                                    </td>
                                    <td className="py-2 px-2 text-right">
                                        <Money value={roundEven(pool)} strong />
                                    </td>
                                    <td colSpan={2} />
                                </tr>
                            )}
                            {report.shares.map((s) => {
                                const o = owner(s.kontragent)
                                const pct = shares[s.kontragent] ?? "0"
                                const share = roundEven(
                                    mulMoney(pool, num(pct)) / 100,
                                )
                                return (
                                    <tr key={s.kontragent} className="border-b">
                                        <td className="py-2 pr-2 pl-4">
                                            <Link
                                                to="/kontragentlar/$id"
                                                params={{
                                                    id: String(s.kontragent),
                                                }}
                                                className="font-medium hover:underline"
                                            >
                                                {s.name}
                                            </Link>
                                        </td>
                                        <td className="py-2 px-2 text-right">
                                            {pctInput(pct, (v) =>
                                                setShares({
                                                    ...shares,
                                                    [s.kontragent]: v,
                                                }),
                                            )}
                                        </td>
                                        <td className="py-2 px-2 text-right">
                                            <Money value={share} />
                                        </td>
                                        <td className="py-2 px-2 text-right">
                                            <Money
                                                value={
                                                    report.leasing_mode ?
                                                        -num(o?.leasing)
                                                    :   num(o?.rent)
                                                }
                                            />
                                        </td>
                                        <td className="py-2 pl-2 text-right">
                                            <Money
                                                value={subMoney(addMoney(share, num(o?.rent)), num(o?.leasing))}
                                                strong
                                            />
                                        </td>
                                    </tr>
                                )
                            })}
                            <tr>
                                <td className="py-2 pr-2 pl-4 text-xs text-muted-foreground">
                                    {t("fin_report.dist.investors_total")}
                                </td>
                                <td
                                    className={cn(
                                        "py-2 px-2 text-right text-xs font-semibold tabular-nums",
                                        report.shares.length > 0 && investorsTotal !== 100 && "text-destructive",
                                    )}
                                >
                                    {investorsTotal}%
                                </td>
                                <td className="py-2 px-2 text-right">
                                    <Money value={investorsSum} strong />
                                </td>
                                <td colSpan={2} />
                            </tr>
                        </tbody>
                    </table>
                </div>
    )
}
