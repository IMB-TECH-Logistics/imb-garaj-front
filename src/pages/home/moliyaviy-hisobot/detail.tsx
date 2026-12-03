import DeleteModal from "@/components/custom/delete-modal"
import { Card, CardContent } from "@/components/ui/card"
import { useHasAction } from "@/constants/useUser"
import { useDownloadAsExcel } from "@/hooks/useDownloadAsExcel"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { amountText, num, onApiError } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import {
    MONTHLY_REPORTS,
    MonthlyReport,
    OverheadItem,
    OverheadKey,
    REPORT_DELETE,
    reportUrl,
} from "./api"
import { CommentCard } from "./detail-comment"
import { DetailHeader } from "./detail-header"
import { Items, Line, OfficeGroups, Section } from "./detail-lines"
import {
    LeasingSection,
    ManagementSection,
    RentSection,
    TaxSection,
} from "./detail-sections"
import { DistributionCard } from "./distribution-card"
import { RateEditor } from "./rate-editor"
import { TaxReport, TaxToggle } from "./tax-card"


const FinanceReportDetail = ({ id }: { id: number }) => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const canEdit = useHasAction("fin_report_control")
    const { data: r, isLoading } = useGet<MonthlyReport>(reportUrl(id))
    const { data: overheadItems = [] } = useGet<OverheadItem[]>(
        reportUrl(id, "overhead"),
        { params: { at: r?.computed_at ?? undefined }, enabled: !!r },
    )
    const [open, setOpen] = useState<Section | null>(null)
    const toggle = (s: Section) => () => setOpen(open === s ? null : s)
    const { openModal: openDelete } = useModal(REPORT_DELETE)
    const refresh = () =>
        qc.invalidateQueries({
            predicate: (q) => String(q.queryKey[0]).startsWith("kontragent"),
        })
    const excel = useDownloadAsExcel({
        url: reportUrl(id, "excel"),
        name: r ? `moliyaviy_hisobot_${r.month}` : "moliyaviy_hisobot",
    })
    const [feeUsd, setFeeUsd] = useState("")
    useEffect(
        () => setFeeUsd(r ? String(num(r.management_fee_usd)) : ""),
        [r?.management_fee_usd],
    )

    const form = useForm<{ comment: string }>({
        defaultValues: { comment: "" },
    })
    useEffect(() => {
        if (r) form.reset({ comment: r.comment })
    }, [r?.id, r?.updated])

    const { mutate: save, isPending: saving } = usePatch({
        onSuccess: () => {
            toast.success(t("messages.success_edit"))
            refresh()
        },
        onError: onApiError(t("messages.error")),
    })
    const { mutate: recalc, isPending: recalculating } = usePost({
        onSuccess: () => {
            toast.success(t("fin_report.recalculated"))
            refresh()
        },
        onError: onApiError(t("messages.error")),
    })

    if (isLoading || !r)
        return (
            <p className="text-sm text-muted-foreground">
                {t("fin_report.loading")}
            </p>
        )

    const formula = !r.leasing_mode && !!r.tax_params?.enabled
    const draft = r.status === "draft"
    const editable = canEdit && draft
    const byLine = (k: OverheadKey) => overheadItems.filter((i) => i.line === k)
    const rentParts = (["head", "trailer"] as const)
        .map((part) => {
            const rows = r.owners
                .flatMap((o) =>
                    o.vehicles.map((v) => ({ ...v, owner: o.name })),
                )
                .filter((v) => v.part === part)
                .sort((x, y) => x.plate.localeCompare(y.plate))
            return {
                part,
                rows,
                total: rows.reduce((acc, v) => acc + num(v.rent), 0),
                owners: [...new Set(rows.map((v) => v.owner))].join(", "),
            }
        })
        .filter((g) => g.rows.length > 0)

    return (
        <div className="flex flex-col gap-4">
            <DetailHeader
                r={r}
                id={id}
                draft={draft}
                editable={editable}
                recalc={recalc}
                recalculating={recalculating}
                excel={excel}
                openDelete={openDelete}
            />

            {(r.fleet > 0 || !!r.usd_rate || !!r.rate_missing) && <RateEditor report={r} />}

            {r.unpriced_count > 0 && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-sm text-amber-700 dark:text-amber-400">
                    {t("fin_report.unpriced_warning", {
                        count: r.unpriced_count,
                    })}
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,520px)_minmax(0,1fr)] gap-4 items-start">
                <div className="flex flex-col gap-4 min-w-0">
                    {formula && <TaxReport report={r} part="inputs" />}
                    {!formula && (
                    <Card>
                        <CardContent className="p-0">
                            <Line
                                label={t("fin_report.lines.income")}
                                value={num(r.income)}
                            />
                            <Line
                                label={t("fin_report.lines.trip_expense")}
                                value={-num(r.trip_expense)}
                            />
                            {(
                                ["trip_fuel", "trip_salary", "trip_other"] as const
                            ).map((k) => (
                                <Line
                                    key={k}
                                    sub
                                    label={t(`fin_report.lines.${k}`)}
                                    value={-num(r[k])}
                                />
                            ))}

                            <Line
                                label={t("fin_report.lines.other_expense")}
                                value={-num(r.other_expense)}
                                open={open === "other"}
                                onClick={toggle("other")}
                            />
                            {open === "other" && (
                                <>
                                    <Line
                                        sub
                                        label={t(
                                            "fin_report.lines.company_vehicle_expense",
                                        )}
                                        value={-num(r.company_vehicle_expense)}
                                    />
                                    {num(r.recoverable) > 0 && (
                                        <p className="pl-12 pr-4 py-1 text-xs text-muted-foreground border-b">
                                            {t("fin_report.recoverable_note", {
                                                amount: amountText(
                                                    r.recoverable,
                                                ),
                                            })}
                                        </p>
                                    )}
                                    <Line
                                        sub
                                        label={t(
                                            "fin_report.lines.other_kassa",
                                        )}
                                        value={-num(r.other)}
                                    />
                                    <Items items={byLine("other")} />
                                </>
                            )}

                            <Line
                                label={t("fin_report.lines.profit")}
                                value={num(r.profit)}
                                strong
                                tone="head"
                            />

                            {!r.leasing_mode && (
                            <>
                            <Line
                                label={t("fin_report.lines.tax")}
                                value={-num(r.tax_total)}
                                indent
                                open={open === "tax"}
                                onClick={toggle("tax")}
                            />
{open === "tax" && (
<TaxSection r={r} id={id} editable={editable} saving={saving} save={save} byLine={byLine} />
)}

                            </>
                            )}

                            <Line
                                label={
                                    r.leasing_mode ?
                                        t("fin_report.lines.office")
                                    :   t("fin_report.lines.management")
                                }
                                value={-num(r.management_total)}
                                indent
                                open={open === "management"}
                                onClick={toggle("management")}
                            />
                            {open === "management" && r.leasing_mode && (
                                <OfficeGroups items={byLine("management")} />
                            )}
{open === "management" && !r.leasing_mode && (
<ManagementSection r={r} id={id} editable={editable} saving={saving} save={save} byLine={byLine} feeUsd={feeUsd} setFeeUsd={setFeeUsd} />
)}

                            {(!r.leasing_mode || num(r.rent_total) !== 0) && (
                            <>
                            <Line
                                label={t("fin_report.lines.rent")}
                                value={-num(r.rent_total)}
                                indent
                                open={open === "rent"}
                                onClick={toggle("rent")}
                            />
{open === "rent" && (
<RentSection r={r} rentParts={rentParts} byLine={byLine} />
)}

                            </>
                            )}

                            <Line
                                label={t("fin_report.lines.net")}
                                value={num(r.net)}
                                strong
                                tone="total"
                            />

                            {r.leasing_mode && (
                                <>
                                    <Line
                                        label={t("fin_report.lines.leasing")}
                                        value={-num(r.leasing_total)}
                                        indent
                                        open={open === "leasing"}
                                        onClick={toggle("leasing")}
                                    />
{open === "leasing" && (
<LeasingSection r={r} id={id} editable={editable} saving={saving} save={save} />
)}
                                </>
                            )}
                        </CardContent>
                    </Card>
                    )}

                    {!formula && (
                    <p className="text-xs text-muted-foreground">
                        {t("fin_report.overhead_hint")}
                    </p>
                    )}

<CommentCard r={r} id={id} canEdit={canEdit} form={form} saving={saving} save={save} />
                </div>
                <div className="flex flex-col gap-4 min-w-0">
                    {!r.leasing_mode && !formula && <TaxToggle report={r} />}
                    {formula && <TaxReport report={r} overhead={overheadItems} part="calc" />}
                    <DistributionCard report={r} />
                </div>
            </div>

            <DeleteModal
                path={MONTHLY_REPORTS}
                id={id}
                name={r.month_label}
                modalKey={REPORT_DELETE}
                disableRefetch
                onSuccessAction={refresh}
                url="/moliyaviy-hisobot"
            />
        </div>
    )
}

export default FinanceReportDetail