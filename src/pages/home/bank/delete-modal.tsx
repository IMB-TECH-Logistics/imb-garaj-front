import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { deleteRequest } from "@/hooks/useDelete"
import { useModal } from "@/hooks/useModal"
import type { ApiError } from "@/lib/api-error"
import { handleFormError } from "@/lib/show-form-errors"
import { useTenantRequest, withWriteTenant } from "@/lib/tenant-scope"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ReactNode, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

// G-87: bank yozuvini o'chirish — sabab majburiy (server ham talab qiladi), o'chirish tarixga yoziladi.
export const REASON_MAX = 1000

export default function BankDeleteModal({ modalKey, path, id, name, refetchKeys }: {
    modalKey: string
    path: string
    id: number | string | undefined
    name: ReactNode
    refetchKeys: unknown[]
}) {
    const { t } = useTranslation()
    const { closeModal } = useModal(modalKey)
    const queryClient = useQueryClient()
    const { scope } = useTenantRequest("")
    const [reason, setReason] = useState("")
    const [touched, setTouched] = useState(false)
    const trimmed = reason.trim()
    const close = () => {
        setReason("")
        setTouched(false)
        closeModal()
    }
    const { mutate, isPending } = useMutation<unknown, ApiError, { url: string; reason: string }>({
        mutationFn: ({ url, reason: r }) => deleteRequest(url, withWriteTenant(url, scope, { data: { reason: r } })),
        onSuccess: () => {
            toast.success(t("messages.success_delete"), { icon: "✅" })
            queryClient.refetchQueries({ predicate: (q) => refetchKeys.includes(q.queryKey[0]) })
            close()
        },
        onError: (error) => handleFormError(error),
    })
    const submit = () => {
        setTouched(true)
        if (!trimmed || id === undefined) return
        mutate({ url: `${path}/${id}`, reason: trimmed })
    }
    const showError = touched && !trimmed

    return (
        <Modal size="max-w-md" modalKey={modalKey} titleInChildren>
            <DialogHeader>
                <DialogTitle className="font-normal max-w-sm">
                    {name ? <span className="block font-medium mb-1 break-all">{name}</span> : null}
                    {t("ui.delete_modal.question")}
                </DialogTitle>
                <DialogDescription>{t("bank_page.delete_history_hint")}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-1.5">
                <label htmlFor="bank-delete-reason" className="text-sm font-medium">
                    {t("bank_page.delete_reason")} <span className="text-destructive">*</span>
                </label>
                <Textarea
                    id="bank-delete-reason"
                    value={reason}
                    maxLength={REASON_MAX}
                    placeholder={t("bank_page.delete_reason_placeholder")}
                    aria-invalid={showError}
                    onChange={(e) => setReason(e.target.value)}
                    onBlur={() => setTouched(true)}
                />
                {showError && <p className="text-xs text-destructive">{t("bank_page.delete_reason_required")}</p>}
            </div>
            <DialogFooter className="gap-2">
                <Button variant="outline" onClick={close} disabled={isPending}>
                    {t("actions.cancel")}
                </Button>
                <Button variant="destructive" onClick={submit} loading={isPending} disabled={!trimmed}>
                    {t("actions.delete")}
                </Button>
            </DialogFooter>
        </Modal>
    )
}
