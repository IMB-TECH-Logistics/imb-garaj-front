import type { ListResponse } from "@/types/others"
import { Button } from "@/components/ui/button"
import { SETTINGS_ROLES, SETTINGS_USERS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useNavigate, useParams } from "@tanstack/react-router"
import { useHasAction } from "@/constants/useUser"
import Forbidden from "@/components/custom/forbidden"
import { ArrowLeft } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { userSchema } from "@/lib/form-schemas/settings-simple"
import { FormProvider, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { validateUsername } from "@/lib/reserved-username"
import type { RolesType } from '@/types/settings/roles'
import type { UserType } from '@/types/settings'
import type { ApiError } from "@/lib/api-error"
import { UserLoginSection, UserPersonalSection, UserRoleSection } from "./user-form-sections"

const UserFormPage = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { id } = useParams({ strict: false })
    const hasControl = useHasAction("settings_users_control")

    const { data: userData, error: userError } = useGet<UserType>(
        id ? `${SETTINGS_USERS}/${id}` : "",
        { enabled: !!id, options: { retry: false } },
    )
    const { data: userRole } = useGet<ListResponse<RolesType>>(SETTINGS_ROLES)

    const form = useForm<UserType>({
        resolver: zodResolver(userSchema(t, !!id, validateUsername)) as never,
        values: (id && userData ? { ...userData, password: "" } : undefined) as UserType,
        defaultValues: {
            first_name: "",
            last_name: "",
            username: "",
            password: "",
            role: 2,
            actions: [],
            inherits_role: true,
        },
    })

    const { handleSubmit, control } = form

    const selectedRole = useWatch({ control, name: "role" })
    const roles = (userRole?.results as RolesType[]) ?? []
    const isDriver = Number(selectedRole) === 1

    // Rol ruxsatlari xodimga NUSXALANMAYDI: backend ularni `effective_actions`
    // (rol ∪ shaxsiy) sifatida o'zi qo'shadi. Bu yerda ular faqat meros
    // ko'rinishida — belgilangan va o'zgartirib bo'lmaydigan holatda — chiziladi,
    // xodimga esa faqat qo'shimcha ruxsatlar yoziladi.
    const inheritsRole = useWatch({ control, name: "inherits_role" }) ?? true
    const inheritedActions = !inheritsRole
        ? []
        :
        roles.find((r) => Number(r.id) === Number(selectedRole))?.actions ?? []

    const queryClient = useQueryClient()

    const { mutateAsync: postMutate, isPending: isPendingCreate } = usePost()
    const { mutateAsync: updateMutate, isPending: isPendingUpdate } = usePatch()
    const isPending = isPendingCreate || isPendingUpdate

    const onSubmit = async (values: UserType) => {
        try {
            if (isDriver) values = { ...values, actions: [] }
            if (id) {
                const { password, ...rest } = values
                await updateMutate(`${SETTINGS_USERS}/${id}`, password ? values : rest)
            } else {
                await postMutate(SETTINGS_USERS, values)
            }
            queryClient.removeQueries({ queryKey: [SETTINGS_USERS] })
            toast.success(
                id ? t("messages.success_edit") : t("messages.success_add"),
            )
            navigate({ to: "/users" })
        } catch { }
    }

    // POST /users/ va PATCH /users/<pk>/ — settings_users_control (ro'yxatdagi hasControl bilan bir xil)
    if (!hasControl) return <Forbidden to="/users" />

    if (id && !userData && !userError) {
        return (
            <div className="py-20 text-center text-sm text-muted-foreground">
                {t("settings.users.permissions_loading")}
            </div>
        )
    }

    if (id && (userError as ApiError | null)?.response?.status === 404) {
        return (
            <div className="flex flex-col items-center justify-center gap-4 py-20 text-muted-foreground">
                <p className="text-lg font-medium">{t("page.not_found")}</p>
                <Button variant="outline" onClick={() => navigate({ to: "/users" })}>
                    <ArrowLeft size={16} className="mr-2" />
                    {t("page.back_to_list")}
                </Button>
            </div>
        )
    }

    return (
        <div className="p-4">
            <div className="flex items-center gap-3 mb-6">
                <Button aria-label={t("actions.back")}
                    size="icon"
                    onClick={() => navigate({ to: "/users" })}
                    className="shrink-0"
                >
                    <ArrowLeft className="h-4" />
                </Button>
                <h1 className="text-xl font-semibold">
                    {id ? t("settings.users.edit_title") : t("settings.users.add_title")}
                </h1>
            </div>

            <FormProvider {...form}>
                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="grid grid-cols-1 md:grid-cols-2 gap-4"
                >
                    <UserPersonalSection form={form} />
                    <UserLoginSection form={form} isEdit={!!id} />
                    <UserRoleSection form={form} roles={userRole} isDriver={isDriver} inheritedActions={inheritedActions} />

                    <div className="md:col-span-2 flex justify-end pt-4">
                        <Button
                            className="min-w-36"
                            type="submit"
                            loading={isPending}
                        >
                            {t("actions.save")}
                        </Button>
                    </div>
                </form>
            </FormProvider>
        </div>
    )
}

export default UserFormPage
