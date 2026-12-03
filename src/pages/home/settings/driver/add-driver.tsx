import { Button } from "@/components/ui/button"
import { SETTINGS_DRIVERS } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { postRequest, usePost } from "@/hooks/usePost"
import { deleteRequest } from "@/hooks/useDelete"
import { useState } from "react"
import { handleFormError } from "@/lib/show-form-errors"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { driverSchema } from "@/lib/form-schemas/settings-simple"
import { useFieldArray, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { validateUsername } from "@/lib/reserved-username"
import type { DriverInfoType, DriversType } from '@/types/settings'
import { DriverPersonalSection, DriverPhonesSection, DriverDocumentsSection } from "./driver-sections-a"
import { DriverJobsSection, DriverSkillsSection, DriverExtraSection, DriverCredentialsSection } from "./driver-sections-b"
import type { DriverFormValues, DriverSectionCtx } from "./driver-form-parts"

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
    const sectionCls = page ? "md:col-span-2 px-4 py-6 border rounded-2xl bg-card shadow-sm" : "md:col-span-2 rounded-lg border bg-muted/20 p-4"
    const titleCls = page ? "font-bold text-xl mb-6" : "mb-3 text-sm font-semibold text-muted-foreground"
    const gridCls = page ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-5 items-start" : "grid md:grid-cols-2 gap-4 items-start"
    const queryClient = useQueryClient()
    const [uploading, setUploading] = useState(false)

    const form = useForm<DriverFormValues>({
        resolver: zodResolver(driverSchema(t, !!currentDriver?.id, validateUsername)) as never,
        defaultValues: {
            ...currentDriver,
            driver: {
                ...currentDriver?.driver,
                can_go_abroad: !!currentDriver?.driver?.can_go_abroad,
                license_categories: currentDriver?.driver?.license_categories ?? [],
                previous_jobs: currentDriver?.driver?.previous_jobs ?? [],
            } as DriverInfoType,
            password: "",
            photo_file: currentDriver?.driver?.photo || null,
        },
    })

    const { handleSubmit, reset } = form
    const jobs = useFieldArray({ control: form.control, name: "driver.previous_jobs" as never })
    const hadAccident = useWatch({ control: form.control, name: "driver.had_accident" as never })
    const health = useWatch({ control: form.control, name: "driver.health" as never })
    const convicted = useWatch({ control: form.control, name: "driver.convicted" as never })
    const adultBefore = new Date()
    adultBefore.setFullYear(adultBefore.getFullYear() - 18)
    const maritalOptions = [
        { id: "single", name: t("anketa.marital.single") },
        { id: "married", name: t("anketa.marital.married") },
        { id: "divorced", name: t("anketa.marital.divorced") },
        { id: "widowed", name: t("anketa.marital.widowed") },
    ]
    const healthOptions = [
        { id: "excellent", name: t("anketa.health.excellent") },
        { id: "satisfactory", name: t("anketa.health.satisfactory") },
    ]

    const syncPhoto = async (driverId: number) => {
        const value = form.getValues("photo_file")
        const had = !!currentDriver?.driver?.photo
        if (value instanceof File) {
            const fd = new FormData()
            fd.append("photo", value)
            await postRequest(`${SETTINGS_DRIVERS}/${driverId}/photo`, fd)
        } else if (!value && had) {
            await deleteRequest(`${SETTINGS_DRIVERS}/${driverId}/photo`)
        }
    }

    const onSuccess = async (saved: DriversType) => {
        const driverId = saved?.id ?? currentDriver?.id
        if (driverId) {
            setUploading(true)
            try {
                await syncPhoto(driverId)
            } catch {
                toast.error(t("driver_form.photo_failed"))
            } finally {
                setUploading(false)
            }
        }
        toast.success(
            currentDriver?.id ? t("messages.success_edit") : t("messages.success_add"),
        )
        reset()
        queryClient.invalidateQueries({
            predicate: (q) => String(q.queryKey[0]).startsWith(SETTINGS_DRIVERS),
        })
        onDone(saved)
    }

    const onError = (error: unknown) => handleFormError(error, form)

    const { mutate: postMutate, isPending: isPendingCreate } = usePost({
        onSuccess,
        onError,
    })

    const { mutate: updateMutate, isPending: isPendingUpdate } = usePatch({
        onSuccess,
        onError,
    })

    const isPending = isPendingCreate || isPendingUpdate || uploading

    const onSubmit = async (formValues: DriverFormValues) => {
        const { photo_file: _photo, ...values } = formValues
        const isValid = await form.trigger()

        if (!isValid) {
            toast.error(t("toast.error_fields"))
            return
        }

        const d = values.driver
        if (d) {
            if (d.had_accident !== true) d.accident_note = ""
            if (d.health !== "satisfactory") d.health_note = ""
            if (d.convicted !== true) d.convicted_note = ""
            if (d.license_issued_date && d.driver_license_date && d.license_issued_date >= d.driver_license_date) {
                form.setError("driver.license_issued_date", {
                    type: "manual",
                    message: t("anketa.issued_after_expiry"),
                })
                toast.error(t("anketa.issued_after_expiry"))
                return
            }
        }

        const phoneValue = values.driver.phone || ""
        const digitsOnly = phoneValue.replace(/\D/g, "")

        if (digitsOnly.length !== 9) {
            form.setError("driver.phone", {
                type: "manual",
                message: t("settings.driver.phone_12_digits"),
            })
            toast.error(t("toast.error_phone"))
            return
        }

        for (const key of ["relative_phone_1", "relative_phone_2"] as const) {
            const digits = (values.driver?.[key] || "").replace(/\D/g, "")
            if (digits.length > 0 && digits.length !== 9) {
                form.setError(`driver.${key}`, {
                    type: "manual",
                    message: t("settings.driver.phone_12_digits"),
                })
                toast.error(t("toast.error_phone"))
                return
            }
        }

        if (currentDriver?.id) {
            const { password, ...restValues } = values

            const payload = password ? values : restValues

            updateMutate(`${SETTINGS_DRIVERS}/${currentDriver.id}`, payload)
        } else {
            postMutate(SETTINGS_DRIVERS, values)
        }
    }
    const ctx: DriverSectionCtx = {
        form,
        page,
        sectionCls,
        titleCls,
        gridCls,
        currentDriver,
        adultBefore,
        maritalOptions,
        healthOptions,
        jobs,
        hadAccident,
        health,
        convicted,
    }
    return (
        <div className={page ? "w-full" : "w-full max-w-4xl mx-auto p-1"}>
            <form
                onSubmit={handleSubmit(onSubmit)}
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
