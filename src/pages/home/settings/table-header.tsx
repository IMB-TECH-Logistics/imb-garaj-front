import ParamInput from "@/components/as-params/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useModal } from "@/hooks/useModal"
import { formatMoney } from "@/lib/format-money"
import { useGlobalStore } from "@/store/global-store"
import { PlusCircle } from "lucide-react"
import { ReactNode, useRef } from "react"
import { useTranslation } from "react-i18next"

interface TableHeaderProps {
    fileName: string
    storeKey?: string | undefined
    url: string
    searchKey?: string | undefined
    pageKey: string
    onAdd?: (() => void) | undefined
    count?: number | undefined
    title?: ReactNode | undefined
    extraTitle?: ReactNode | undefined
    extraLeft?: ReactNode | undefined
    extraRight?: ReactNode | undefined
    extraBeforeAdd?: ReactNode | undefined
}

const TableHeader = ({
    fileName,
    storeKey,
    searchKey,
    pageKey,
    onAdd,
    count,
    title,
    extraTitle,
    extraLeft,
    extraRight,
    extraBeforeAdd,
}: TableHeaderProps) => {
    const { t } = useTranslation()
    const { openModal: openCreateModal } = useModal("create")
    const { clearKey } = useGlobalStore()

    const handleAdd = () => {
        if (onAdd) {
            onAdd()
            return
        }

        if (storeKey) {
            clearKey(storeKey)
        }

        openCreateModal()
    }

    const lastCount = useRef<number>()
    if (count !== undefined) {
        lastCount.current = count
    }

    const showTitle = !!title || lastCount.current !== undefined

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            {showTitle && (
                <div className="flex items-center gap-2">
                    {title ?? (
                        <>
                            <h1 className="text-xl font-semibold">{fileName}</h1>

                            <Badge className="text-sm">
                                {formatMoney(lastCount.current)}
                            </Badge>
                        </>
                    )}

                    {extraTitle}
                </div>
            )}

            <div
                className={
                    showTitle ?
                        "flex flex-wrap items-center justify-end gap-3 ml-auto min-w-0"
                    :   "flex flex-wrap items-center justify-between gap-3 w-full"
                }
            >
                {extraLeft}

                {searchKey && (
                    <div className={showTitle ? "w-full sm:w-72" : "flex-1 min-w-48"}>
                        <ParamInput
                            fullWidth
                            searchKey={searchKey}
                            pageKey={pageKey}
                        />
                    </div>
                )}

                {/* <DownloadAsExcel url={"settings_url"} name={`${fileName}`} /> */}

                {extraBeforeAdd}

                {(onAdd || storeKey) && (
                    <Button
                        className="flex items-center gap-2 shrink-0"
                        onClick={handleAdd}
                        icon={<PlusCircle size={18} />}
                    >
                        {t("actions.add")}
                    </Button>
                )}

                {extraRight}
            </div>
        </div>
    )
}

export default TableHeader
