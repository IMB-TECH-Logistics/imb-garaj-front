import { formatMoney } from "@/lib/format-money"
import { Package, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import type { WhProduct } from "./types"

export const highlight = (selected: boolean) => (selected ? "!bg-primary/10" : "")

export const ProductHeader = ({
    product,
    onClose,
}: {
    product: WhProduct
    onClose: () => void
}) => {
    const { t } = useTranslation()
    return (
        <div className="mb-3">
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                    <div className="size-11 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                        <Package size={22} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                            <h2 className="text-lg font-semibold leading-tight break-words">
                                {product.name}
                            </h2>
                            <span className="text-sm">
                                <span className="text-muted-foreground">{t("wh.total_left")}:</span>{" "}
                                <span className="font-semibold">
                                    {formatMoney(product.qty_left)} {product.unit_name}
                                </span>
                            </span>
                            <span className="text-sm">
                                <span className="text-muted-foreground">{t("form.amount")}:</span>{" "}
                                <span className="font-semibold">
                                    {formatMoney(product.value)} {t("page.som")}
                                </span>
                            </span>
                        </div>
                    </div>
                </div>
                <button
                    type="button"
                    className="text-primary shrink-0"
                    title={t("actions.close")}
                    onClick={onClose}
                >
                    <div className="bg-primary/20 p-1.5 rounded-md">
                        <X className="h-4 w-4" />
                    </div>
                    <span className="sr-only">{t("actions.close")}</span>
                </button>
            </div>
        </div>
    )
}
