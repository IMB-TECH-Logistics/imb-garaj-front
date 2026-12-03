import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"

export function ReysFormFooter({ isDraft, approving, isPending, approveOnly }: { isDraft: boolean; approving: boolean; isPending: boolean; approveOnly: () => void }) {
    const { t } = useTranslation()
    return (
                <div className="flex justify-end gap-2 pt-1">
                    {isDraft && (
                        <Button
                            type="button"
                            variant="outline"
                            loading={approving}
                            disabled={isPending}
                            onClick={approveOnly}
                        >
                            {t("actions.confirm")}
                        </Button>
                    )}
                    <Button type="submit" loading={isPending} disabled={isPending}>
                        {isDraft ? t("trips.create_reys.save_and_approve") : t("actions.save")}
                    </Button>
                </div>
    )
}
