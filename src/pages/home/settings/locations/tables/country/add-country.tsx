import FormInput from "@/components/form/input"
import { Button } from "@/components/ui/button"
import { SETTINGS_COUNTRIES } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { nameSchema } from "@/lib/required-schema"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import type { RolesType } from '@/types/settings/roles'

const AddCountriesModal = () => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { closeModal } = useModal("country-modal")
    const { getData, clearKey } = useGlobalStore()
    const currentRole = getData<RolesType>(SETTINGS_COUNTRIES)

    const form = useForm<RolesType>({
        resolver: zodResolver(nameSchema(t, t("form.country"))) as never,
        defaultValues: currentRole as RolesType,
    })

    const { handleSubmit, reset } = form

    const onSuccess = () => {
        toast.success(
            currentRole?.id ? t("messages.success_edit") : t("messages.success_add"),
        )
        reset()
        clearKey(SETTINGS_COUNTRIES)
        closeModal()
        queryClient.refetchQueries({ queryKey: [SETTINGS_COUNTRIES] })
    }

    const { mutate: postMutate, isPending: isPendingCreate } = usePost({
        onSuccess,
    })

    const { mutate: updateMutate, isPending: isPendingUpdate } = usePatch({
        onSuccess,
    })

    const isPending = isPendingCreate || isPendingUpdate

    const onSubmit = (values: RolesType) => {
        if (currentRole?.id) {
            updateMutate(`${SETTINGS_COUNTRIES}/${currentRole.id}`, values)
        } else {
            postMutate(SETTINGS_COUNTRIES, values)
        }
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <FormInput
                required
                name="name"
                label={t("form.country")}
                maxLength={20}
                methods={form}
            />

            <div className="flex items-center justify-end  mt-3">
                <Button
                    className="min-w-36 w-full md:w-max"
                    type="submit"
                    loading={isPending}
                >
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}

export default AddCountriesModal
