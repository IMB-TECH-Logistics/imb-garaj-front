import { PasswordField } from "@/components/form/password-field"
import { FormCombobox } from "@/components/form/combobox"
import FormInput from "@/components/form/input"
import { Switch } from "@/components/ui/switch"
import { Controller, type UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { validateUsername } from "@/lib/reserved-username"
import type { RolesType } from "@/types/settings/roles"
import type { UserType } from "@/types/settings"
import PermissionField from "./permission-field"

const SECTION = "md:col-span-2 rounded-lg border bg-muted/20 p-4"

export const UserPersonalSection = ({ form }: { form: UseFormReturn<UserType> }) => {
    const { t } = useTranslation()
    return (
        <section className={SECTION}>
            <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("settings.users.personal_info")}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput
                    required
                    name="first_name"
                    maxLength={50}
                    label={t("form.first_name")}
                    methods={form}
                    placeholder={`${t("form.example")}: Ali`}
                />

                <FormInput
                    required
                    name="last_name"
                    maxLength={50}
                    label={t("form.last_name")}
                    methods={form}
                    placeholder={`${t("form.example")}: Aliyev`}
                />
            </div>
        </section>
    )
}

export const UserLoginSection = ({ form, isEdit }: { form: UseFormReturn<UserType>; isEdit: boolean }) => {
    const { t } = useTranslation()
    return (
        <section className={SECTION}>
            <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("settings.common.login_and_password")}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                <FormInput
                    required
                    name="username"
                    registerOptions={{ validate: validateUsername }}
                    label={t("auth.username")}
                    methods={form}
                    placeholder={`${t("form.example")}: ali1`}
                />

                <PasswordField
                    required={!isEdit}
                    name="password"
                    label={t("auth.password")}
                    methods={form}
                    placeholder={
                        isEdit
                            ? t("form.enter_to_change")
                            : `${t("form.example")}: SecurePass123!`
                    }
                />
            </div>
        </section>
    )
}

type RoleProps = { form: UseFormReturn<UserType>; roles: { results?: RolesType[] } | undefined; isDriver: boolean; inheritedActions: RolesType["actions"] }

export const UserRoleSection = ({ form, roles, isDriver, inheritedActions }: RoleProps) => {
    const { t } = useTranslation()
    return (
        <section className={SECTION}>
            <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("settings.users.role_and_permissions")}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormCombobox
                    options={roles?.results ?? []}
                    required
                    name="role"
                    control={form.control}
                    labelKey="name"
                    valueKey="id"
                    label={t("form.user_role")}
                />

                {!isDriver && (
                    <label className="flex items-center justify-between gap-3 self-end rounded-lg border px-3 h-10">
                        <span className="text-sm font-medium">{t("settings.users.inherit_role")}</span>
                        <Controller
                            name="inherits_role"
                            control={form.control}
                            render={({ field }) => (
                                <Switch
                                    aria-label={t("settings.users.inherit_role")}
                                    checked={field.value ?? true}
                                    onCheckedChange={(checked) => field.onChange(checked)}
                                />
                            )}
                        />
                    </label>
                )}

                {!isDriver && (
                    <div className="md:col-span-2">
                        <PermissionField inherited={inheritedActions} />
                    </div>
                )}
            </div>
        </section>
    )
}
