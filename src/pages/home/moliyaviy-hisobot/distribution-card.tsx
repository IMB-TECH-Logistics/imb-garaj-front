import ConfirmAction from "@/components/custom/confirm-action"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useHasAction } from "@/constants/useUser"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { cn } from "@/lib/utils"
import { num, onApiError } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { format } from "date-fns"
import { CheckCircle2, Undo2 } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { InfoTip } from "./tax-card"
import { MonthlyReport, reportUrl } from "./api"
import { Money } from "./index"
import { addMoney, mulMoney, subMoney, sumMoneyBy } from "@/lib/money-math"

// Server HALF_EVEN (bankir yaxlitlash) bilan bir xil: aniq .5 juft songa (GARAJ-03-BIZ-11)
const roundEven = (v: number) => {
    const f = Math.floor(v)
    const d = v - f
    if (Math.abs(d - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1
    return Math.round(v)
}

const PCT_RE = /^(100(\.0{0,2})?|\d{0,2}(\.\d{0,2})?)$/

export const DistributionCard = ({ report }: { report: MonthlyReport }) => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const canEdit = useHasAction("fin_report_control")
    const draft = report.status === "draft"
    const editable = canEdit && draft
    const initial = useMemo(
        () => ({
            firm: String(num(report.firm_share)),
            shares: Object.fromEntries(
                report.shares.map((s) => [s.kontragent, String(num(s.pct))]),
            ) as Record<number, string>,
        }),
        [report.firm_share, report.shares],
    )
    const [firm, setFirm] = useState(initial.firm)
    const [shares, setShares] = useState(initial.shares)
    useEffect(() => {
        setFirm(initial.firm)
        setShares(initial.shares)
    }, [initial])
    const round2 = (v: number) => Math.round(v * 100) / 100
    const investorsTotal = round2(
        sumMoneyBy(Object.values(shares), (v) => num(v)),
    )
    const investorsPct = round2(subMoney(100, num(firm)))
    const valid =
        num(firm) >= 0 &&
        num(firm) <= 100 &&
        (report.shares.length ? investorsTotal === 100 : num(firm) === 100)
    const dirty =
        firm !== initial.firm ||
        report.shares.some(
            (s) => shares[s.kontragent] !== initial.shares[s.kontragent],
        )

    const refresh = () =>
        qc.invalidateQueries({
            predicate: (q) => String(q.queryKey[0]).startsWith("kontragent"),
        })
    const onError = onApiError(t("messages.error"))
    const { mutate: save, isPending: saving } = usePatch({
        onSuccess: () => (toast.success(t("messages.success_edit")), refresh()),
        onError,
    })
    const { mutate: approve, isPending: approving } = usePost({
        onSuccess: () => (
            toast.success(t("fin_report.dist.approved_ok")), refresh()
        ),
        onError,
    })
    const { mutate: unapprove, isPending: unapproving } = usePost({
        onSuccess: () => (
            toast.success(t("fin_report.dist.unapproved_ok")), refresh()
        ),
        onError,
    })

    const owner = (id: number) => report.owners.find((o) => o.kontragent === id)
    const net = num(report.net)
    const base = net > 0 ? net : 0
    const pool = mulMoney(base, investorsPct) / 100
    const investorsSum = sumMoneyBy(report.shares, (s) =>
        roundEven(mulMoney(pool, num(shares[s.kontragent] ?? "0")) / 100),
    )
    const pctInput = (value: string, onChange: (v: string) => void) =>
        editable ?
            <div className="flex justify-end">
                <Input
                    className="h-8 w-20 text-right"
                    type="text"
                    inputMode="decimal"
                    value={value}
                    onChange={(e) => {
                        const v = e.target.value.replace(",", ".")
                        if (PCT_RE.test(v)) onChange(v)
                    }}
                />
            </div>
        :   <span className="tabular-nums">{num(value)}%</span>

    return (
        <Card className="min-w-0">
            <CardContent className="p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-col">
                        <h2 className="flex items-center gap-1.5 text-base font-semibold">
                            {t("fin_report.dist.title")}
                            {draft && <InfoTip text={t("fin_report.dist.draft_hint")} />}
                        </h2>
                        <span className="text-xs text-muted-foreground">
                            {draft ?
                                null
                            :   t("fin_report.dist.approved_at", {
                                    date:
                                        report.approved_at ?
                                            format(
                                                new Date(report.approved_at),
                                                "dd.MM.yyyy HH:mm",
                                            )
                                        :   "",
                                    name: report.approved_by_name ?? "",
                                })
                            }
                        </span>
                    </div>
                </div>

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

                {!valid && (
                    <p className="text-xs text-destructive">
                        {t("fin_report.dist.must_100")}
                    </p>
                )}
                {net <= 0 && (
                    <p className="text-xs text-muted-foreground">
                        {t("fin_report.dist.no_profit")}
                    </p>
                )}
                {canEdit && (
                    <div className="flex justify-end gap-2">
                        {editable && dirty && (
                        <Button
                            loading={saving}
                            disabled={!valid}
                            onClick={() =>
                                save(reportUrl(report.id), {
                                    firm_share: num(firm),
                                    shares: report.shares.map((s) => ({
                                        kontragent: s.kontragent,
                                        pct: num(shares[s.kontragent]),
                                    })),
                                })
                            }
                        >
                            {t("actions.save")}
                        </Button>
                        )}
                        {draft ?
                            <ConfirmAction
                                title={t("fin_report.dist.approve_confirm_title")}
                                description={t("fin_report.dist.approve_confirm_desc")}
                                onConfirm={() => approve(reportUrl(report.id, "approve"), {})}
                                trigger={
                                    <Button loading={approving} disabled={dirty || !valid}>
                                        <CheckCircle2 className="w-4 h-4" />
                                        {t("fin_report.dist.approve")}
                                    </Button>
                                }
                            />
                        :   <ConfirmAction
                                title={t("fin_report.dist.unapprove_confirm_title")}
                                description={t("fin_report.dist.unapprove_confirm_desc")}
                                onConfirm={() => unapprove(reportUrl(report.id, "unapprove"), {})}
                                trigger={
                                    <Button variant="outline" loading={unapproving}>
                                        <Undo2 className="w-4 h-4" />
                                        {t("fin_report.dist.unapprove")}
                                    </Button>
                                }
                            />
                        }
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
