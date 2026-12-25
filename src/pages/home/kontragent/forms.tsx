import { FormCheckbox } from "@/components/form/checkbox"
import { FormCombobox } from "@/components/form/combobox"
import FormInput from "@/components/form/input"
import FormTextarea from "@/components/form/textarea"
import { Button } from "@/components/ui/button"
import { useConfirm } from "@/hooks/useConfirm"
import { getRequest } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { requiredSelect, requiredText } from "@/lib/required-schema"
import { useTranslation } from "react-i18next"
import { useState } from "react"
import { useTenantRequest, withReadTenant } from "@/lib/tenant-scope"
import { toast } from "sonner"
import { CONTRAGENT_TYPES, ContragentType, LIST_TYPES, KONTRAGENT, Kontragent, kontragentUrl, onApiError, useRefreshFinance } from "./api"
import { CONTRAGENT_CREATE } from "./forms-consts"
import { needsNameCheck, sameNameOthers } from "./dublikat"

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
    const confirm = useConfirm()
    const { scope } = useTenantRequest(KONTRAGENT)
    // G-91: nom tekshiruvi + tasdiq oynasi davomida tugma o'chiq (tez qayta bosish nusxa yaratmasin)
    const [checking, setChecking] = useState(false)
    const schema = z
        .object({
            name: requiredText(t, t("contragent.fields.name")),
            ...(fixedType ? {} : { type: requiredSelect(t, t("contragent.fields.type")) }),
        })
        .passthrough()
    const form = useForm<{ name: string; phone: string; inn: string; type: ContragentType | ""; comment: string; trip_collector: boolean; main_partner: boolean }>({
        resolver: zodResolver(schema),
        defaultValues: initial ?
            { name: initial.name, phone: initial.phone, inn: initial.inn ?? "", type: initial.type, comment: initial.comment, trip_collector: !!initial.trip_collector, main_partner: !!initial.main_partner }
        :   { name: "", phone: "", inn: "", type: fixedType ?? "", comment: "", trip_collector: false, main_partner: false },
    })
    const warnDuplicate = (data: { warning?: string } | undefined) => {
        if (data?.warning) toast.warning(t("contragent.duplicate_saved"))
    }
    const { mutate: update, isPending: updating } = usePatch({
        onSuccess: (data: { warning?: string } | undefined) => {
            toast.success(t("messages.success_edit"))
            warnDuplicate(data)
            closeModal()
            refresh()
        },
        onError: onApiError(t("messages.error")),
    })
    const { mutate, isPending } = usePost({
        onSuccess: (data: { id: number; warning?: string }) => {
            toast.success(t("messages.success_add"))
            warnDuplicate(data)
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
            onSubmit={form.handleSubmit(async (v) => {
                if (checking || isPending || updating) return
                const payload = { name: v.name.trim(), phone: v.phone.trim(), inn: v.inn.replace(/\s/g, ""), type: fixedType ?? v.type, comment: v.comment.trim(), trip_collector: v.trip_collector, main_partner: v.main_partner }
                if (needsNameCheck(payload.name, payload.inn, initial?.name)) {
                    setChecking(true)
                    try {
                        const list = await getRequest(KONTRAGENT, { ...withReadTenant(scope), params: { name: payload.name } })
                            .then((data: Kontragent[] | { results?: Kontragent[] }) => (Array.isArray(data) ? data : (data?.results ?? [])))
                            .catch(() => [] as Kontragent[])
                        const same = sameNameOthers(list, payload.name, initial?.id)
                        if (same.length && !(await confirm({
                            title: t("contragent.duplicate_title"),
                            description: t("contragent.duplicate_name", { name: payload.name, names: same.map((k) => (k.inn ? `${k.name} (${k.inn})` : k.name)).join(", ") }),
                        }))) return
                    } finally {
                        setChecking(false)
                    }
                }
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
                        options={(initial?.type === "investor" ? CONTRAGENT_TYPES : LIST_TYPES).map((type) => ({ id: type, name: t(`contragent.type.${type}`) }))}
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
            <div className="flex flex-col gap-1">
                <FormCheckbox control={form.control} name="main_partner" label={t("contragent.fields.main_partner", { defaultValue: "Asosiy hamkor" })} />
                <p className="text-xs text-muted-foreground pl-6">
                    {t("contragent.fields.main_partner_hint", { defaultValue: "Reyslar puli shu kontragentdan kutiladi: sahifasida oyma-oy hisob chiqadi." })}
                </p>
            </div>
            <div className="flex justify-end">
                <Button className="min-w-32" type="submit" loading={isPending || updating || checking}>{t("actions.save")}</Button>
            </div>
        </form>
    )
}
