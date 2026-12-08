import DeleteModal from "@/components/custom/delete-modal"
import { useHasAction } from "@/constants/useUser"
import { useDownloadAsExcel } from "@/hooks/useDownloadAsExcel"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { num, onApiError } from "@/pages/home/kontragent/api"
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
import { Section } from "./detail-lines"
import { SimpleReportCard } from "./detail-simple-card"
import { DistributionCard } from "./distribution-card"
import { DuesList } from "./dues"
import { LateExpensesCard } from "./late-expenses-card"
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
        // eslint-disable-next-line react-hooks/exhaustive-deps -- boshqaruv haqi maydoni faqat serverdagi qiymat o'zgarganda yangilanadi; r obyekti qo'shilsa har so'rov yangilanishida foydalanuvchi kiritgan USD qiymati o'chadi
        [r?.management_fee_usd],
    )

    const form = useForm<{ comment: string }>({
        defaultValues: { comment: "" },
    })
    useEffect(() => {
        if (r) form.reset({ comment: r.comment })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- izoh formasi hisobot id/updated o'zgarganda to'ldiriladi; r obyekti qo'shilsa har so'rov yangilanishida kiritilgan izoh o'chadi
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
                    <SimpleReportCard
                        r={r}
                        id={id}
                        editable={editable}
                        saving={saving}
                        save={save}
                        byLine={byLine}
                        feeUsd={feeUsd}
                        setFeeUsd={setFeeUsd}
                        rentParts={rentParts}
                        open={open}
                        toggle={toggle}
                    />
                    )}

                    <LateExpensesCard report={r} />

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

            <section className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold">{t("fin_report.dues.title")}</h2>
                <DuesList report={id} />
            </section>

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