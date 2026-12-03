import FormInput from "@/components/form/input"
import { addDeviceResolver } from "@/lib/form-schemas/h2"
import { Button } from "@/components/ui/button"
import { MONITORING_GPS_DEVICES } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { usePost } from "@/hooks/usePost"
import { useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { ADD_DEVICE_MODAL, DeviceOption, DeviceForm } from "./link-device-shared"

export function AddDeviceForm({
    onCreated,
}: {
    onCreated: (device: DeviceOption) => void
}) {
    const { t } = useTranslation()
    const { closeModal } = useModal(ADD_DEVICE_MODAL)
    const queryClient = useQueryClient()
    const form = useForm<DeviceForm>({ resolver: addDeviceResolver(t) })
    const { handleSubmit, reset } = form
    const { mutate, isPending } = usePost<unknown, DeviceOption>()

    const onSubmit = (data: DeviceForm) => {
        const imei = data.imei.trim()
        mutate(
            MONITORING_GPS_DEVICES,
            { imei, name: data.name?.trim() || imei },
            {
                onSuccess: (device: DeviceOption) => {
                    toast.success(t("toast.device_added"))
                    queryClient.invalidateQueries({
                        queryKey: [MONITORING_GPS_DEVICES],
                    })
                    onCreated(device)
                    reset()
                    closeModal()
                },
            },
        )
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
            <FormInput
                required
                methods={form}
                name="imei"
                label="IMEI"
                placeholder={t("mon.link.imei_placeholder")}
            />
            <FormInput
                methods={form}
                name="name"
                label={t("form.name")}
                placeholder={t("mon.link.name_placeholder")}
            />
            <Button type="submit" className="w-full" disabled={isPending}>
                {t("actions.save")}
            </Button>
        </form>
    )
}
