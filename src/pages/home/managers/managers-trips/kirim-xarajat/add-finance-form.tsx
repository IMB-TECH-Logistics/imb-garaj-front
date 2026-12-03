import { Button } from "@/components/ui/button"
import { formatDate } from "@/lib/format-date"
import { useEffect, useMemo } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { reqMsg, requiredValue, formSchema } from "@/lib/required-schema"
import { FormCombobox } from "@/components/form/combobox"
import { FormNumberInput } from "@/components/form/number-input"
import { FormDatePicker } from "@/components/form/date-picker"
import FormTextarea from "@/components/form/textarea"
import FileUpload from "@/components/form/file-upload"
import { useModal } from "@/hooks/useModal"
import { toast } from "sonner"
import { useGet } from "@/hooks/useGet"
import { usePost } from "@/hooks/usePost"
import { usePatch } from "@/hooks/usePatch"
import { useGlobalStore } from "@/store/global-store"
import { DRIVER_SALARIES, MANAGERS_CASHFLOW, MANAGERS_EXPENSE_CATEGORIES, MANAGERS_EXPENSES, MANAGERS_ORDERS, SETTINGS_REGIONS, SETTINTS_PAYMENT_TYPE } from "@/constants/api-endpoints"
import { useQueryClient } from "@tanstack/react-query"
import { useUser } from "@/constants/useUser"
import { useTranslation } from "react-i18next"
import { isWithinMoneyLimit } from "@/lib/money-limit"
import { FinanceRow } from "./types"
import { SalaryRouteBox, buildFinanceFormData, financeFormValues, type FinanceFormValues } from "./add-finance-parts"
import { PetrolStationField } from "./petrol-station-field"
import type { ListResponse } from '@/types/others'


export function AddFinanceForm({
    type,
    isFuel,
    tripId,
    selectedCategoryId,
    selectedCategoryCode,
    action,
    modalKey = "kirim-xarajat-add",
    defaultPaymentMethod,
    advanceId,
}: {
    advanceId?: number | undefined
    defaultPaymentMethod?: number | undefined
    modalKey?: string | undefined
    type: "tushum" | "xarajat"
    categoryName: string
    isFuel: boolean
    tripId?: number | undefined
    selectedCategoryId: number | null
    selectedCategoryCode: string | null
    action: 1 | -1
}) {
    const { t } = useTranslation()
    const { closeModal } = useModal(modalKey)
    const { getData, clearKey } = useGlobalStore()
    const queryClient = useQueryClient()
    const editItem = getData(MANAGERS_EXPENSES) as FinanceRow | undefined
    const isEdit = !!editItem?.id
    // Zapravka moduli o'chiq tenantda stansiya maydoni ko'rsatilmaydi va yuborilmaydi.
    const { data: profile } = useUser()
    const withStation =
        isFuel && !(profile?.disabled_modules ?? []).includes("settings_petrol_stations")

    const isOrderCategory = type === "tushum" && selectedCategoryCode === "order"
    const isCodedExpense = type === "xarajat" && !!selectedCategoryCode
    const showOrderSelect = isOrderCategory || type === "xarajat"
    const orderRequired = isOrderCategory || isCodedExpense

    const form = useForm<FinanceFormValues>({
        defaultValues: financeFormValues(editItem),
        resolver: zodResolver(
            formSchema({
                ...(isFuel ? { quantity: requiredValue(reqMsg.number(t, t("trips.kirim.quantity_liters"))) } : {}),
                amount: requiredValue(reqMsg.number(t, t("form.amount")), (v) => isWithinMoneyLimit(v) || t("validation.max_amount")),
                ...(showOrderSelect && orderRequired ? { order: requiredValue(reqMsg.select(t, t("trips.kirim.order"))) } : {}),
                comment: requiredValue(reqMsg.textarea(t, t("form.comment"))),
            }),
        ),
    })
    const { handleSubmit, control, reset, watch, setValue } = form
    const { data: paymentTypes } = useGet<ListResponse<{ id: number; name: string; method?: number | undefined }>>(SETTINTS_PAYMENT_TYPE, {
        params: { page_size: 1000000 },
    })
    useEffect(() => {
        if (isEdit || !defaultPaymentMethod) return
        const list = (paymentTypes?.results ?? paymentTypes ?? []) as unknown as { id: number; method?: number | undefined }[]
        const match = Array.isArray(list) ? list.find((x) => x.method === defaultPaymentMethod) : undefined
        if (match) setValue("payment_type", match.id)
    }, [paymentTypes, defaultPaymentMethod, isEdit, setValue])

    const { data: ordersData } = useGet<ListResponse<{ id: number; loading: number; unloading: number; loading_name: string; unloading_name: string; date?: string | undefined }>>(
        MANAGERS_ORDERS,
        { params: { trip: tripId, page_size: 10000 }, enabled: showOrderSelect && !!tripId },
    )
    const orderOptions = useMemo(() =>
        (ordersData?.results ?? []).map((o) => ({
            ...o,
            label: `${o.date ? `${formatDate(o.date)} · ` : ""}${o.loading_name} → ${o.unloading_name}`,
        })),
        [ordersData],
    )

    const isSalaryExpense = type === "xarajat" && selectedCategoryCode === "salary"
    const selectedOrderId = watch("order")
    const fromRegion = watch("from_region")
    const toRegion = watch("to_region")
    const deductFromBalance = watch("deduct_from_balance")

    useEffect(() => {
        if (!isSalaryExpense || isEdit) return
        const ord = ordersData?.results?.find((o) => Number(o.id) === Number(selectedOrderId))
        if (ord) {
            setValue("from_region", ord.loading)
            setValue("to_region", ord.unloading)
        }
    }, [isSalaryExpense, isEdit, selectedOrderId, ordersData, setValue])

    const { data: salaryLookup } = useGet<ListResponse<{ current_amount?: { amount?: number | string | undefined } | undefined }>>(
        DRIVER_SALARIES,
        {
            params: {
                from_region: fromRegion || undefined,
                to_region: toRegion || undefined,
                page_size: 1,
            },
            enabled: isSalaryExpense && !!fromRegion && !!toRegion,
        },
    )

    useEffect(() => {
        if (!isSalaryExpense || isEdit) return
        const cfg = salaryLookup?.results?.[0]
        const amt = cfg?.current_amount?.amount
        if (amt != null) {
            setValue("amount", amt)
        }
    }, [isSalaryExpense, isEdit, salaryLookup, setValue])

    const { data: regionsData } = useGet<ListResponse<{ id: number; name: string }>>(
        SETTINGS_REGIONS,
        { params: { page_size: 10000 }, enabled: isSalaryExpense },
    )
    const regionOptions = regionsData?.results ?? []

    useEffect(() => {
        if (!isSalaryExpense || isEdit) return
        const targetMethod = deductFromBalance ? 1 : 3
        const match = paymentTypes?.results?.find(
            (p) => p.method === targetMethod,
        )
        if (match) setValue("payment_type", match.id)
    }, [isSalaryExpense, isEdit, deductFromBalance, paymentTypes, setValue])

    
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
        const fd = buildFinanceFormData({ data, tripId, selectedCategoryId, action, isEdit, withStation, showOrderSelect, advanceId, editItem })
        if (isEdit) {
            patchMutate(`${MANAGERS_EXPENSES}/${editItem.id}`, fd, {
                onSuccess: handleSuccess,
            })
        } else {
            postMutate(MANAGERS_CASHFLOW, fd, {
                onSuccess: handleSuccess,
            })
        }
    }

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-3 max-h-[75vh] overflow-y-auto pr-1 no-scrollbar-x"
        >
            {isFuel && (
                <>
                    {withStation && (
                        <PetrolStationField
                            control={control}
                            current={isEdit ? { id: editItem?.petrol_station, name: editItem?.petrol_station_name } : undefined}
                        />
                    )}
                    <FormNumberInput
                        required
                        control={control}
                        label={t("trips.kirim.quantity_liters")}
                        name="quantity"
                        placeholder={t("trips.common.example_value", { value: "120.5" })}
                        decimalScale={2}
                        allowNegative={false}
                    />
                </>
            )}
            <div className="flex gap-3">
                <div className="flex-1 min-w-0">
                    <FormNumberInput
                        required
                        control={control}
                        label={t("form.amount")}
                        name="amount"
                        placeholder={t("trips.common.example_value", { value: "123 000" })}
                        thousandSeparator=" "
                        decimalScale={2}
                    />
                </div>
                {!(withStation && !isEdit) && (
                    <div className="flex-1 min-w-0">
                        <FormCombobox
                            control={control}
                            label={t("form.payment_type")}
                            name="payment_type"
                            options={paymentTypes?.results ?? []}
                            valueKey="id"
                            labelKey="name"
                        />
                    </div>
                )}
            </div>
            {isSalaryExpense && (
                <SalaryRouteBox
                    regionOptions={regionOptions}
                    salaryLookup={salaryLookup}
                    fromRegion={fromRegion}
                    toRegion={toRegion}
                    deductFromBalance={deductFromBalance}
                    setValue={setValue}
                    control={control}
                />
            )}
            {showOrderSelect && (
                <FormCombobox
                    required={orderRequired}
                    control={control}
                    label={orderRequired ? t("trips.kirim.order") : t("trips.kirim.order_optional")}
                    name="order"
                    options={orderOptions}
                    valueKey="id"
                    labelKey="label"
                    placeholder={t("form.order_type")}
                />
            )}
            {(
                <FormDatePicker
                    label={t("form.date")}
                    control={control}
                    name="date"
                    placeholder={t("trips.kirim.date_today")}
                    calendarProps={{ disabled: { after: new Date() } }}
                />
            )}
            <FormTextarea required label={t("form.comment")} methods={form} name="comment" />
            <FileUpload
                control={control}
                name="receipt"
                multiple={false}
                isPaste={true}
                hideClearable={true}
                label={t("form.receipt_optional")}
            />
            <Button className="w-full" type="submit" disabled={isPending}>
                {isPending ? t("messages.loading") : t("actions.save")}
            </Button>
        </form>
    )
}
