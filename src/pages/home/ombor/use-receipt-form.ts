import { WAREHOUSE_RECEIPTS } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { useGet } from "@/hooks/useGet"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { KONTRAGENT_PURCHASES, onApiError, useKontragents, useRefreshFinance } from "@/pages/home/kontragent/api"
import { useSuppliersOn } from "@/hooks/use-vst-finance"
import { type PaymentMethod, useBankEnabled } from "@/components/custom/payment-method"
import type { ApiError } from "@/lib/api-error"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useMemo, useRef, useState } from "react"
import { useFieldArray, useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { useCatalog } from "./use-catalog"
import { centsToNumber, collectErrors, lineAmountCents, todayISO } from "./utils"
import { FormValues, ReceiptDetail, emptyLine, lotToLine } from "./receipt-types"
import { buildReceiptPayload, isUsedPriceChanged, paidOf, receiptResolver, receiptValidationError } from "./receipt-logic"

export const RECEIPT_MODAL_KEY = "wh-receipt"
export const RECEIPT_EDIT_MODAL_KEY = "wh-receipt-edit"

export const useReceiptForm = (receiptId?: number | undefined, initialProduct?: number | undefined) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { closeModal } = useModal(
        receiptId ? RECEIPT_EDIT_MODAL_KEY : RECEIPT_MODAL_KEY,
    )
    const { data: catalog } = useCatalog()
    const products = useMemo(() => catalog?.results ?? [], [catalog])
    const [serverError, setServerError] = useState("")
    const suppliersOn = useSuppliersOn()
    const bankEnabled = useBankEnabled()
    const [via, setVia] = useState<PaymentMethod>("kassa")
    const withSupplier = suppliersOn && !receiptId
    const { data: suppliers = [] } = useKontragents("supplier", withSupplier)
    const refreshFinance = useRefreshFinance()
    const pendingSupplier = useRef<{ supplier: number | null; paid: number; via: PaymentMethod } | null>(null)
    const purchase = usePost({
        onSuccess: (data: { payment_request: number | null; bank_transaction?: number | null | undefined }) => {
            if (data?.bank_transaction) toast.success(t("wh.receipt.bank_paid"))
            if (data?.payment_request) toast.success(t("wh.receipt.kassa_request_sent"))
            refreshFinance()
        },
        onError: onApiError(t("wh.receipt.kassa_request_failed")),
    })

    const form = useForm<FormValues>({
        defaultValues: {
            date: todayISO(),
            comment: "",
            price_fix_reason: "",
            lines: initialProduct ? [{ ...emptyLine(), product: initialProduct }] : [],
            supplier: "",
            paid_now: "",
        },
        resolver: receiptResolver(t),
    })
    const { control, handleSubmit } = form
    const { fields, append, remove } = useFieldArray({ control, name: "lines" })

    const { data: detail } = useGet<ReceiptDetail>(
        `${WAREHOUSE_RECEIPTS}/${receiptId}`,
        { enabled: !!receiptId },
    )
    useEffect(() => {
        if (!detail) return
        form.reset({
            date: detail.date,
            comment: detail.comment ?? "",
            price_fix_reason: "",
            lines: detail.lots.map(lotToLine),
        })
    }, [detail, form])

    const lines = useWatch({ control, name: "lines" })
    const priceFixReason = useWatch({ control, name: "price_fix_reason" }) ?? ""
    // Ishlatilgan (olingan) mahsulot narxi o'zgartirilsa — sabab majburiy
    const usedPriceChanged = isUsedPriceChanged(lines)

    const total = centsToNumber(
        lines.reduce(
            (sum, line) => sum + lineAmountCents(line.quantity, line.unit_price),
            0n,
        ),
    )

    const paidNowRaw = useWatch({ control, name: "paid_now" })
    const paidNow = paidOf(paidNowRaw, total)
    const debtLeft = Math.max(total - paidNow, 0)

    const serializedOf = (id: number | "") =>
        !!products.find((p) => p.id === Number(id))?.is_serialized

    const validationError = receiptValidationError(t, lines, serializedOf, usedPriceChanged, priceFixReason)

    const onSaved = {
        onSuccess: (data: { id?: number | undefined }) => {
            const pending = pendingSupplier.current
            if (pending && data?.id && (pending.supplier || pending.paid > 0)) {
                purchase.mutate(KONTRAGENT_PURCHASES, {
                    receipt: data.id,
                    kontragent: pending.supplier,
                    paid_now: pending.paid,
                    ...(bankEnabled ? { via: pending.via } : {}),
                })
            }
            pendingSupplier.current = null
            toast.success(t("wh.receipt.saved"))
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
    }
    const { mutate, isPending } = usePost(onSaved)
    const patch = usePatch(onSaved)

    const onSubmit = (values: FormValues) => {
        setServerError("")
        const paid = paidOf(values.paid_now, total)
        const supplier = values.supplier ? Number(values.supplier) : null
        const payVia: PaymentMethod = bankEnabled ? via : "kassa"
        const wantsPurchase = withSupplier
        if (wantsPurchase && paid < total && !supplier) {
            setServerError(t("wh.receipt.err_debt_needs_supplier"))
            return
        }
        if (wantsPurchase && paid > 0 && payVia === "bank" && !supplier) {
            setServerError(t("wh.receipt.err_bank_needs_supplier"))
            return
        }
        pendingSupplier.current = wantsPurchase ? { supplier, paid, via: payVia } : null
        const payload = buildReceiptPayload(values, receiptId, usedPriceChanged, serializedOf)
        if (receiptId) patch.mutate(`${WAREHOUSE_RECEIPTS}/${receiptId}`, payload)
        else mutate(WAREHOUSE_RECEIPTS, payload)
    }

    return {
        t, form, control, handleSubmit, fields, products, total, debtLeft, suppliers,
        withSupplier, bankEnabled, via, setVia, usedPriceChanged, detail,
        error: validationError || serverError, validationError, isPending: isPending || patch.isPending,
        onSubmit, onAdd: () => { setServerError(""); append(emptyLine()) }, onRemove: (index: number) => remove(index),
    }
}
