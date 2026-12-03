import { FormCheckbox } from "@/components/form/checkbox"
import { FormCombobox } from "@/components/form/combobox"
import FormInput from "@/components/form/input"
import FormTextarea from "@/components/form/textarea"
import { Button } from "@/components/ui/button"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { requiredSelect, requiredText } from "@/lib/required-schema"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { CONTRAGENT_TYPES, ContragentType, KONTRAGENT, Kontragent, kontragentUrl, onApiError, useRefreshFinance } from "./api"
import { CONTRAGENT_CREATE } from "./forms-consts"

export { CONTRAGENT_CREATE, CONTRAGENT_EDIT, CONTRAGENT_DELETE, CONTRAGENT_TX, CONTRAGENT_CASH, CONTRAGENT_ENTRY_EDIT } from "./forms-consts"
export { ContragentTxForm, CashForm } from "./forms-cash"
export { EntryEditForm } from "./forms-entry"
export const AddContragentForm = ({
    onCreated,
    fixedType,
    modalKey = CONTRAGENT_CREATE,
    initial,
}: {
    onCreated?: ((id: number) => void) | undefined
    fixedType?: ContragentType | undefined
    modalKey?: string | undefined
    initial?: Kontragent | undefined
}) => {
    const { t } = useTranslation()
    const { closeModal } = useModal(modalKey)
    const refresh = useRefreshFinance()
    const schema = z
        .object({
            name: requiredText(t, t("contragent.fields.name")),
            ...(fixedType ? {} : { type: requiredSelect(t, t("contragent.fields.type")) }),
        })
        .passthrough()
    const form = useForm<{ name: string; phone: string; inn: string; type: ContragentType | ""; comment: string; trip_collector: boolean }>({
        resolver: zodResolver(schema),
        defaultValues: initial ?
            { name: initial.name, phone: initial.phone, inn: initial.inn ?? "", type: initial.type, comment: initial.comment, trip_collector: !!initial.trip_collector }
        :   { name: "", phone: "", inn: "", type: fixedType ?? "", comment: "", trip_collector: false },
    })
    const { mutate: update, isPending: updating } = usePatch({
        onSuccess: () => {
            toast.success(t("messages.success_edit"))
            closeModal()
            refresh()
        },
        onError: onApiError(t("messages.error")),
    })
    const { mutate, isPending } = usePost({
        onSuccess: (data: { id: number }) => {
            toast.success(t("messages.success_add"))
            form.reset()
            closeModal()
            refresh()
            onCreated?.(data.id)
        },
        onError: onApiError(t("messages.error")),
    })

    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={form.handleSubmit((v) => {
                const payload = { name: v.name.trim(), phone: v.phone.trim(), inn: v.inn.replace(/\s/g, ""), type: fixedType ?? v.type, comment: v.comment.trim(), trip_collector: v.trip_collector }
                if (initial) update(kontragentUrl(initial.id), payload)
                else mutate(KONTRAGENT, payload)
            })}
        >
            <FormInput required name="name" label={t("contragent.fields.name")} methods={form} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {!fixedType && (
                    <FormCombobox
                        required
                        isSearch={false}
                        isClearIcon={false}
                        control={form.control}
                        name="type"
                        label={t("contragent.fields.type")}
                        options={CONTRAGENT_TYPES.map((type) => ({ id: type, name: t(`contragent.type.${type}`) }))}
                        valueKey="id"
                        labelKey="name"
                    />
                )}
                <FormInput name="phone" label={t("contragent.fields.phone")} placeholder="+998" methods={form} />
                <FormInput name="inn" label={t("contragent.fields.inn")} placeholder="123456789" inputMode="numeric" maxLength={14} methods={form} />
            </div>
            <FormTextarea name="comment" label={t("contragent.fields.comment")} methods={form} rows={3} />
            <div className="flex flex-col gap-1">
                <FormCheckbox control={form.control} name="trip_collector" label={t("contragent.fields.trip_collector")} />
                <p className="text-xs text-muted-foreground pl-6">{t("contragent.fields.trip_collector_hint")}</p>
            </div>
            <div className="flex justify-end">
                <Button className="min-w-32" type="submit" loading={isPending || updating}>{t("actions.save")}</Button>
            </div>
        </form>
    )
}
