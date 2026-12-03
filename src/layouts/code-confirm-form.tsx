import FormInput from "@/components/form/input"
import { Button } from "@/components/ui/button"
import { useDownloadAsExcel } from "@/hooks/useDownloadAsExcel"
import { useSearch } from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"

export default function CodeConfirmForm() {
    const { t } = useTranslation()
    const form = useForm<{ password: string }>()
    const search = useSearch({ from: "__root__" }) as {
        downloadUrl?: string | undefined
        downloadParams?: Record<string, unknown> | undefined
    }
    const downloadUrl = search?.downloadUrl ?? ""

    const { downloadWithPassword, isFetching } = useDownloadAsExcel({
        url: downloadUrl,
        params: search?.downloadParams,
    })

    const handleSubmit = (vals: { password: string }) => {
        downloadWithPassword(vals.password, downloadUrl)
    }

    return (
        <form
            className="w-full flex flex-col gap-3"
            onSubmit={form.handleSubmit(handleSubmit)}
        >
            <FormInput methods={form} name="password" placeholder={t("auth.password")} />
            <Button type="submit" loading={isFetching}>
                {t("actions.download")}
            </Button>
        </form>
    )
}
