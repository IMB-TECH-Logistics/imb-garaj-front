import { useEffect } from "react"
import type { UseFormReturn } from "react-hook-form"
import type { QueryClient } from "@tanstack/react-query"
import type { TFunction } from "i18next"
import { toast } from "sonner"
import { usePost } from "@/hooks/usePost"
import { usePatch } from "@/hooks/usePatch"
import { MANAGERS_CASHFLOW, MANAGERS_EXPENSE_CATEGORIES, MANAGERS_EXPENSES } from "@/constants/api-endpoints"
import { FinanceRow } from "./types"
import { buildFinanceFormData, financeFormValues, type FinanceFormValues } from "./add-finance-parts"

/** AddFinanceForm yuborish: mutatsiyalar, reset effekti, muvaffaqiyat va onSubmit. */
export function useFinanceSubmit({ form, t, queryClient, clearKey, closeModal, editItem, isEdit, buildArgs }: {
    form: UseFormReturn<FinanceFormValues>
    t: TFunction
    queryClient: QueryClient
    clearKey: (key: string) => void
    closeModal: () => void
    editItem: FinanceRow | undefined
    isEdit: boolean
    buildArgs: Omit<Parameters<typeof buildFinanceFormData>[0], "data" | "isEdit" | "editItem">
}) {
    const { reset } = form
    const { mutate: postMutate, isPending: isPosting } = usePost()
    const { mutate: patchMutate, isPending: isPatching } = usePatch()
    const isPending = isPosting || isPatching

    useEffect(() => {
        reset(financeFormValues(editItem?.id ? editItem : undefined))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- forma faqat tahrir yozuvi id si o'zgarganda reset qilinadi; editItem obyekti qo'shilsa so'rov yangilanishida foydalanuvchi tahriri o'chadi
    }, [editItem?.id, reset])

    const handleSuccess = () => {
        const msg = isEdit
            ? t("messages.success_edit")
            : t("messages.success_add")
        toast.success(msg)
        queryClient.invalidateQueries({
            predicate: (q) => String(q.queryKey[0]).includes("cashflow"),
        })
        queryClient.invalidateQueries({ queryKey: [MANAGERS_EXPENSE_CATEGORIES] })
        clearKey(MANAGERS_EXPENSES)
        reset()
        closeModal()
    }

    const onSubmit = (data: FinanceFormValues) => {
        const fd = buildFinanceFormData({ data, ...buildArgs, isEdit, editItem })
        if (isEdit) {
            patchMutate(`${MANAGERS_EXPENSES}/${editItem!.id}`, fd, {
                onSuccess: handleSuccess,
            })
        } else {
            postMutate(MANAGERS_CASHFLOW, fd, {
                onSuccess: handleSuccess,
            })
        }
    }

    return { onSubmit, isPending }
}
