import { Button } from "@/components/ui/button"
import { ArrowDownCircle, ArrowUpCircle, Send } from "lucide-react"
import { useTranslation } from "react-i18next"

type Props = { canRequest: boolean; canGarage: boolean; openRequest: () => void; openIncome: () => void; openExpense: () => void }

export const VstActionButtons = ({ canRequest, canGarage, openRequest, openIncome, openExpense }: Props) => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-wrap gap-2">
            {canRequest && (
                <Button className="flex-1 min-w-[45%]" onClick={openRequest}>
                    <Send size={16} />
                    {t("vst.new_request")}
                </Button>
            )}
            {canGarage && (
                <Button variant="outline" className="flex-1 min-w-[45%]" onClick={openIncome}>
                    <ArrowDownCircle size={16} />
                    {t("vst.garage_income")}
                </Button>
            )}
            {canGarage && (
                <Button variant="outline" className="flex-1 min-w-[45%]" onClick={openExpense}>
                    <ArrowUpCircle size={16} />
                    {t("vst.garage_expense")}
                </Button>
            )}
        </div>
    )
}
