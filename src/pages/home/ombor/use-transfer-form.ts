import { WAREHOUSE_OTHER_STOCK, WAREHOUSE_TRANSFERS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePost } from "@/hooks/usePost"
import { transferResolver } from "@/lib/form-schemas/r10b"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useMemo, useRef, useState } from "react"
import { useFieldArray, useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import type { WhOtherStock } from "./types"
import { centsToNumber, collectErrors, lineAmountCents, toNumber, todayISO } from "./utils"
import { FormValues, emptyLine } from "./transfer-line-card"
import { transferValidationError } from "./transfer-validation"

import type { ListResponse } from '@/types/others'
import type { ApiError } from "@/lib/api-error"

export const TRANSFER_MODAL_KEY = "wh-transfer"

export const useTransferForm = (fromTenant: number | undefined) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { closeModal } = useModal(TRANSFER_MODAL_KEY)
    const [serverError, setServerError] = useState("")

    // Qator xabari tanlangan mahsulot birligiga (unit_name) bog'liq: resolver joriy zaxirani o'qiydi
    const stockRef = useRef<WhOtherStock[]>([])
    const resolver = useMemo(() => transferResolver(t, () => stockRef.current), [t])

    const form = useForm<FormValues>({
        resolver,
        defaultValues: {
            from_tenant: fromTenant ?? "",
            date: todayISO(),
            comment: "",
            lines: [],
        },
    })
    const { control, handleSubmit } = form
    const { fields, append, remove, replace } = useFieldArray({
        control,
        name: "lines",
    })

    const source = useWatch({ control, name: "from_tenant" })
    const lines = useWatch({ control, name: "lines" })

    const { data: stockData } = useGet<ListResponse<WhOtherStock>>(
        WAREHOUSE_OTHER_STOCK,
        { params: { tenant: source, page_size: 10000 }, enabled: !!source },
    )
    const stock = useMemo(
        () => (source ? (stockData?.results ?? []) : []),
        [stockData, source],
    )

    stockRef.current = stock

    useEffect(() => {
        if (fromTenant && !fields.length) append(emptyLine())
    // eslint-disable-next-line react-hooks/exhaustive-deps -- faqat mount'da bir marta bitta bo'sh qator qo'shiladi; fields.length qo'shilsa qatorlar o'chirilganda qayta paydo bo'ladi
    }, [])

    useEffect(() => {
        if (fields.length) replace([])
    // eslint-disable-next-line react-hooks/exhaustive-deps -- source o'zgarganda qatorlar tozalanadi; fields.length qo'shilsa qator qo'shilishi bilan darhol tozalanib qoladi
    }, [source])

    const stockOf = (id: number | "") =>
        stock.find((s) => s.product === Number(id))

    const total = centsToNumber(
        lines.reduce(
            (sum, line) =>
                sum +
                lineAmountCents(
                    line.quantity,
                    stockOf(line.product)?.avg_price ?? 0,
                ),
            0n,
        ),
    )

    const validationError = transferValidationError(t, source, lines, stockOf)

    const { mutate, isPending } = usePost({
        onSuccess: () => {
            toast.success(t("wh.transfer.saved"))
            closeModal()
            queryClient.invalidateQueries({
                predicate: (query) =>
                    String(query.queryKey[0]).startsWith("warehouse/"),
            })
        },
        onError: (error: ApiError) => {
            const messages = collectErrors(error?.response?.data)
            setServerError(messages.join(" · ") || t("messages.error"))
        },
    })

    const onSubmit = (values: FormValues) => {
        setServerError("")
        mutate(WAREHOUSE_TRANSFERS, {
            from_tenant: Number(values.from_tenant),
            date: values.date,
            comment: values.comment.trim() || undefined,
            lines: values.lines.map((line) => ({
                product: Number(line.product),
                quantity:
                    stockOf(line.product)?.is_serialized ?
                        Math.trunc(toNumber(line.quantity))
                    :   line.quantity,
            })),
        })
    }

    const error = validationError || serverError

    return {
        t, form, control, handleSubmit, fields, append, remove, source, stock, total,
        validationError, error, setServerError, onSubmit, isPending,
    }
}
