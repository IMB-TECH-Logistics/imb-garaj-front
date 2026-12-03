import { MANAGERS_ORDERS, MANAGERS_ORDERS_INTEGRATION_COUNT } from "@/constants/api-endpoints"
import { isNaqdPaymentTypeName } from "./payment-fields"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { useParams } from "@tanstack/react-router"
import { useEffect, useMemo, useRef } from "react"
import { useFieldArray, useForm } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useStatusOptions, useActivityOptions } from "./create-reys-options"
import { ReysIncomesSection } from "./reys-incomes-section"
import { ReysImagesSection } from "./reys-images-section"
import { ReysImagePreviewDialog } from "./reys-image-preview-dialog"
import { ReysTripInfoSection } from "./create-reys-trip-section"
import { ReysFormFooter } from "./create-reys-footer"
import { buildReysDefaultValues, type ReysFormValues } from "./create-reys-defaults"
import { parsePoint } from "./order-point"
import { createReysResolver, type CreateReysOpts } from "@/lib/form-schemas/r10b"
import { useReysImages, useReysLookups } from "./use-create-reys"
import { useReysDirections } from "./use-reys-directions"
import { buildReysFormData } from "./create-reys-formdata"
import type { TripOrdersRow } from '@/types/trip'


const AddTripOrders = () => {
    const { t } = useTranslation()
    const STATUS_OPTIONS = useStatusOptions()
    const ACTIVITY_OPTIONS_TRANSLATED = useActivityOptions()
    const { id } = useParams({ strict: false })
    const queryClient = useQueryClient()
    const { getData, clearKey } = useGlobalStore()
    const { closeModal } = useModal(MANAGERS_ORDERS)
    const currentTripOrder = getData<TripOrdersRow>(MANAGERS_ORDERS)

    const existingPayment = currentTripOrder?.payments?.[0]
    // majburiy maydonlar faoliyat turi / naqd / integratsiya buyurtmasiga bog'liq: resolver joriy holatni o'qiydi
    const optsRef = useRef<CreateReysOpts>({
        isLogisticsOrder: false,
        pointsRequired: !currentTripOrder?.id,
        parsePoint,
        isNaqdPaymentType: () => false,
    })
    const resolver = useMemo(() => createReysResolver(t, () => optsRef.current), [t])

    const form = useForm<ReysFormValues>({
        resolver,
        defaultValues: buildReysDefaultValues(currentTripOrder, id),
    })

    const directionPrefilledRef = useRef(false)


    const { handleSubmit, control, reset, watch, setValue } = form
    const {
        fields: incomeFields,
        append: appendIncome,
        remove: removeIncome,
    } = useFieldArray({
        control,
        name: "incomes",
    })

    const loadingValue = watch("loading")
    const unloadingValue = watch("unloading")
    const cargoTypeValue = watch("cargo_type")
    const directionValue = watch("direction")
    const activityValue = watch("activity") as string

    const isReysActivity = !activityValue || activityValue === "1"
    const isGarajOrTamirActivity =
        activityValue === "2" || activityValue === "3"
    const isCityOnlyActivity = activityValue === "4" || activityValue === "5"

    useEffect(() => {
        if (!isReysActivity) form.unregister(["load_point", "unload_point"], { keepDefaultValue: true })
    }, [isReysActivity, form])

    const prevLoadingRef = useRef(loadingValue)
    const prevUnloadingRef = useRef(unloadingValue)

    const { directionsResponse, paymentTypesData, clientsData, cargoTypesResponse, tripData, managerVehicles, driverOptions, trailerOptions } = useReysLookups(id)

    useEffect(() => {
        if (currentTripOrder?.id || !tripData) return
        if (!form.getValues("driver") && tripData.driver) setValue("driver", tripData.driver)
        if (!form.getValues("trailer_number") && tripData.vehicle) {
            const trailer = managerVehicles?.results?.find((v) => v.id === tripData.vehicle)?.trailer_number
            if (trailer) setValue("trailer_number", trailer)
        }
    }, [tripData, managerVehicles, currentTripOrder?.id, form, setValue])

    const isNaqd = !!watch("is_naqd")
    const incomes = watch("incomes")
    const selectedPaymentTypeIds = new Set((incomes ?? []).map((inc) => inc.payment_type).filter(Boolean))
    const allPaymentTypes = paymentTypesData?.results ?? []

    useEffect(() => {
        if (!currentTripOrder?.id) return
        const existingPtId =
            existingPayment?.payment_type ??
            (currentTripOrder?.payment_type as number | undefined)
        if (!existingPtId) return
        const pt = paymentTypesData?.results?.find(
            (p) => p.id === Number(existingPtId),
        )
        if (pt && isNaqdPaymentTypeName(pt.name)) {
            setValue("is_naqd", true)
        }
    }, [
        paymentTypesData,
        currentTripOrder?.id,
        existingPayment?.payment_type,
        currentTripOrder?.payment_type,
        setValue,
    ])

    const clientValue = watch("client")
    const {
        directions,
        loadsData,
        unloadsData,
        cargoTypesData,
        matchedDirection,
        directionOptions,
    } = useReysDirections({
        directionsResponse,
        cargoTypesResponse,
        isNaqd,
        clientValue,
        loadingValue,
        unloadingValue,
        cargoTypeValue,
        directionValue,
    })

    useEffect(() => {
        if (directionPrefilledRef.current) return
        if (!directions.length) return
        const dirId = currentTripOrder?.direction
        if (!dirId) return
        const dir = directions.find((d) => d.id === Number(dirId))
        if (!dir) return
        setValue("loading", dir.load)
        setValue("unloading", dir.unload)
        setValue("cargo_type", dir.cargo_type)
        prevLoadingRef.current = dir.load
        prevUnloadingRef.current = dir.unload
        directionPrefilledRef.current = true
    }, [directions, currentTripOrder?.direction, setValue])

    useEffect(() => {
        if (prevLoadingRef.current !== loadingValue) {
            setValue("unloading", null)
            setValue("cargo_type", null)
            prevLoadingRef.current = loadingValue
        }
    }, [loadingValue, setValue])

    useEffect(() => {
        if (prevUnloadingRef.current !== unloadingValue) {
            setValue("cargo_type", null)
            prevUnloadingRef.current = unloadingValue
        }
    }, [unloadingValue, setValue])

    const isDraft = currentTripOrder?.status === -1
    // S-06-03: integratsiyadan (logistikadan) kelgan buyurtma ma'lumotlari tahrirlanmaydi.
    const externalId = String(currentTripOrder?.external_id ?? "").trim()
    const isLogisticsOrder =
        !!currentTripOrder?.id && !!externalId && !externalId.startsWith("garaj:")
    optsRef.current = {
        isLogisticsOrder,
        pointsRequired: !currentTripOrder?.id,
        parsePoint,
        isNaqdPaymentType: (paymentTypeId) =>
            isNaqdPaymentTypeName(allPaymentTypes.find((pt) => pt.id === paymentTypeId)?.name),
    }
    const logisticsLocked = (
        field: "loading" | "unloading" | "date" | "client" | "cargo_type",
    ) => {
        const value = currentTripOrder?.[field]
        return isLogisticsOrder && value != null && value !== ""
    }

    const finalize = (approved: boolean) => {
        toast.success(
            approved
                ? t("reys_confirm.approved")
                : currentTripOrder?.id
                  ? t("messages.success_edit")
                  : t("messages.success_add"),
        )
        reset()
        clearKey(MANAGERS_ORDERS)
        closeModal()
        queryClient.refetchQueries({ queryKey: [MANAGERS_ORDERS] })
        queryClient.invalidateQueries({
            queryKey: [MANAGERS_ORDERS_INTEGRATION_COUNT],
        })
    }

    const onSuccess = () => finalize(false)

    const submittingRef = useRef(false)
    const { mutate: create, isPending: creating } = usePost({ onSuccess })
    const { mutate: update, isPending: updating } = usePatch({})
    const { mutate: approve, isPending: approving } = usePost({})
    const isPending = creating || updating || approving

    const runApprove = (orderId: number) => {
        approve(
            `${MANAGERS_ORDERS}/${orderId}/approve`,
            {},
            {
                onSuccess: () => finalize(true),
                onError: () => toast.error(t("reys_confirm.error")),
            },
        )
    }

    const approveOnly = () => {
        if (!currentTripOrder?.id) return
        runApprove(currentTripOrder.id)
    }

    const onSubmit = (data: ReysFormValues) => {
        const activity = Number(data.activity) || 1
        const isReysSel = activity === 1
        const isCityOnlySel = activity === 4 || activity === 5
        const isNaqdSel = !!data.is_naqd

        if (isReysSel && !isNaqdSel && !matchedDirection) {
            toast.error(t("page.direction_config_not_found"))
            return
        }

        const formData = buildReysFormData({
            data,
            activity,
            isReysSel,
            isCityOnlySel,
            isNaqdSel,
            matchedDirection,
            id,
            isLogisticsOrder,
            currentTripOrder,
            images,
            removedImageIds,
        })

        if (submittingRef.current) return
        submittingRef.current = true
        const release = () => {
            submittingRef.current = false
        }

        if (currentTripOrder?.id) {
            if (!isDraft) {
                formData.append("status", String(Number(data.status)))
            }
            update(`${MANAGERS_ORDERS}/${currentTripOrder.id}`, formData, {
                onSettled: release,
                onSuccess: () => {
                    if (isDraft) {
                        runApprove(currentTripOrder.id)
                    } else {
                        finalize(false)
                    }
                },
            })
        } else {
            create(MANAGERS_ORDERS, formData, { onSettled: release })
        }
    }

    const { existingImages, removedImageIds, previewIndex, setPreviewIndex, rasmInputRef, images, addImages, removeNewImage, removeExistingImage, previewItems } = useReysImages(control, currentTripOrder)

    return (
        <>
            <form
                onSubmit={handleSubmit(onSubmit)}
                className="flex flex-col gap-4 max-h-[72vh] overflow-y-auto pr-1 no-scrollbar-x"
            >
                <ReysTripInfoSection
                    {...{ control, form, setValue, watch, isLogisticsOrder, currentTripOrder, isReysActivity, isCityOnlyActivity, isGarajOrTamirActivity, isNaqd, isDraft, clientsData: clientsData ?? [], loadsData, unloadsData, logisticsLocked, loadingValue, unloadingValue, activityValue, cargoTypesData, driverOptions, trailerOptions, directionOptions, ACTIVITY_OPTIONS_TRANSLATED, STATUS_OPTIONS }}
                />

                {isReysActivity && isNaqd && (
                    <ReysIncomesSection
                        control={control}
                        incomeFields={incomeFields}
                        allPaymentTypes={allPaymentTypes}
                        selectedPaymentTypeIds={selectedPaymentTypeIds}
                        incomes={incomes}
                        removeIncome={removeIncome}
                        appendIncome={appendIncome}
                    />
                )}

                <ReysImagesSection
                    previewItems={previewItems}
                    existingImages={existingImages}
                    images={images}
                    setPreviewIndex={setPreviewIndex}
                    removeExistingImage={removeExistingImage}
                    removeNewImage={removeNewImage}
                    addImages={addImages}
                    rasmInputRef={rasmInputRef}
                />

                <ReysFormFooter isDraft={isDraft} approving={approving} isPending={isPending} approveOnly={approveOnly} />
            </form>

            <ReysImagePreviewDialog previewIndex={previewIndex} setPreviewIndex={setPreviewIndex} previewItems={previewItems} />
        </>
    )
}

export default AddTripOrders

