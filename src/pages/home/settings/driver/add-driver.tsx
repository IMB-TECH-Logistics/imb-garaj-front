import { Button } from "@/components/ui/button"
import { SETTINGS_DRIVERS } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useTranslation } from "react-i18next"
import type { DriversType } from '@/types/settings'
import { DriverPersonalSection, DriverPhonesSection, DriverDocumentsSection } from "./driver-sections-a"
import { DriverJobsSection, DriverSkillsSection, DriverExtraSection, DriverCredentialsSection } from "./driver-sections-b"
import { useDriverForm } from "./use-driver-form"

export const DriverForm = ({
    currentDriver,
    onDone,
    page = false,
    onCancel,
}: {
    currentDriver?: DriversType | null | undefined
    onDone: (saved: DriversType) => void
    page?: boolean | undefined
    onCancel?: (() => void) | undefined
}) => {
    const { t } = useTranslation()
    const { form, ctx, onSubmit, isPending } = useDriverForm({ currentDriver, onDone, page, t })
    return (
        <div className={page ? "w-full" : "w-full max-w-4xl mx-auto p-1"}>
            <form
                onSubmit={form.handleSubmit(onSubmit)}
                className={page ? "grid md:grid-cols-2 gap-6 my-4" : "grid md:grid-cols-2 gap-4"}
            >
                <DriverPersonalSection {...ctx} />
                <DriverPhonesSection {...ctx} />
                <DriverDocumentsSection {...ctx} />
                <DriverJobsSection {...ctx} />
                <DriverSkillsSection {...ctx} />
                <DriverExtraSection {...ctx} />
                <DriverCredentialsSection {...ctx} />

                <div className="flex items-center justify-end gap-3 md:col-span-2">
                    {page && onCancel && (
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={isPending}
                            onClick={onCancel}
                        >
                            {t("actions.cancel")}
                        </Button>
                    )}
                    <Button
                        className={page ? "min-w-28" : "min-w-36 w-full md:w-max"}
                        type="submit"
                        loading={isPending}
                    >
                        {t("actions.save")}
                    </Button>
                </div>
            </form>
        </div>
    )
}

const AddDriverModal = () => {
    const { closeModal } = useModal("create")
    const { getData, clearKey } = useGlobalStore()
    const currentDriver = getData<DriversType>(SETTINGS_DRIVERS)
    return (
        <DriverForm
            currentDriver={currentDriver}
            onDone={() => {
                clearKey(SETTINGS_DRIVERS)
                closeModal()
            }}
        />
    )
}

export default AddDriverModal
