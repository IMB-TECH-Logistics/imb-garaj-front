import FormTextarea from "@/components/form/textarea"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { usePatch } from "@/hooks/usePatch"
import { UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { MonthlyReport, reportUrl } from "./api"

export const CommentCard = ({
    r,
    id,
    canEdit,
    form,
    saving,
    save,
}: {
    r: MonthlyReport
    id: number
    canEdit: boolean
    form: UseFormReturn<{ comment: string }>
    saving: boolean
    save: ReturnType<typeof usePatch>["mutate"]
}) => {
    const { t } = useTranslation()
    return (
        <>
                    {canEdit ?
                        <Card>
                            <CardContent className="p-4 flex flex-col gap-3">
                                <FormTextarea
                                    name="comment"
                                    label={t("fin_report.comment")}
                                    methods={form}
                                    rows={2}
                                />
                                <div className="flex justify-end">
                                    <Button
                                        loading={saving}
                                        onClick={form.handleSubmit((v) =>
                                            save(reportUrl(id), {
                                                comment: v.comment.trim(),
                                            }),
                                        )}
                                    >
                                        {t("actions.save")}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    : r.comment ?
                        <p className="text-sm text-muted-foreground">
                            {t("fin_report.comment")}: {r.comment}
                        </p>
                    :   null}
        </>
    )
}
