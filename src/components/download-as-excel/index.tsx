import { useTranslation } from "react-i18next"
import { useDownloadAsExcel } from "@/hooks/useDownloadAsExcel"
import { backgroundExcelJobs } from "@/lib/background-excel"
import { Download } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "../ui/button"
import type { ButtonVariant } from '@/types/others'

type Props = {
    url: string
    name: string
    children?: ReactNode | undefined
    icon?: ReactNode | undefined
    variant?: ButtonVariant | undefined
    className?: string | undefined
    fileType?: string | undefined
    params?: Record<string, unknown> | undefined
}

const DownloadAsExcel = ({
    url,
    name,
    children,
    icon = <Download width={16} />,
    variant = "secondary",
    className,
    fileType,
    params,
}: Props) => {
const { t } = useTranslation()
    const { trigger, isFetching } = useDownloadAsExcel({
        url,
        name,
        fileType,
        params,
        asyncJobs: backgroundExcelJobs(url),
    })
    return (
        <Button
            variant={variant}
            icon={icon}
            loading={isFetching}
            onClick={trigger}
            className={className}
        >
            {children ?? t("actions.download")}
        </Button>
    )
}

export default DownloadAsExcel
