import { MANAGERS_ORDERS } from "@/constants/api-endpoints"
import { isNaqdPaymentTypeName } from "./payment-fields"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { useParams } from "@tanstack/react-router"
import { useEffect, useMemo, useRef } from "react"
import { useFieldArray, useForm } from "react-hook-form"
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
import { useReysDirectionSync, useReysNaqdSync, useReysTripPrefill } from "./use-reys-sync"
import { useReysSubmit } from "./use-reys-submit"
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

    const { directionsResponse, paymentTypesData, clientsData, cargoTypesResponse, tripData, managerVehicles, driverOptions, trailerOptions } = useReysLookups(id, currentTripOrder?.trip)

    const tripRange = useMemo(() => ({ start: tripData?.start, end: tripData?.end }), [tripData?.start, tripData?.end])

    useReysTripPrefill(form, setValue, currentTripOrder, { tripData, managerVehicles })

    const isNaqd = !!watch("is_naqd")
    const incomes = watch("incomes")
    const selectedPaymentTypeIds = new Set((incomes ?? []).map((inc) => inc.payment_type).filter(Boolean))
    const allPaymentTypes = paymentTypesData?.results ?? []

    useReysNaqdSync(setValue, currentTripOrder, paymentTypesData)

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

    useReysDirectionSync(setValue, currentTripOrder, directions, loadingValue, unloadingValue)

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

    const { existingImages, removedImageIds, previewIndex, setPreviewIndex, rasmInputRef, images, addImages, removeNewImage, removeExistingImage, previewItems } = useReysImages(control, currentTripOrder)

    const { approving, isPending, approveOnly, onSubmit } = useReysSubmit({
        t, id, currentTripOrder, reset, clearKey, closeModal, queryClient,
        matchedDirection, isLogisticsOrder, isDraft, images, removedImageIds, tripRange,
    })

    return (
        <>
            <form
                onSubmit={handleSubmit(onSubmit)}
                className="flex flex-col gap-4 max-h-[72vh] overflow-y-auto pr-1 no-scrollbar-x"
            >
                <ReysTripInfoSection
                    {...{ tripRange, control, form, setValue, watch, isLogisticsOrder, currentTripOrder, isReysActivity, isCityOnlyActivity, isGarajOrTamirActivity, isNaqd, isDraft, clientsData: clientsData ?? [], loadsData, unloadsData, logisticsLocked, loadingValue, unloadingValue, activityValue, cargoTypesData, driverOptions, trailerOptions, directionOptions, ACTIVITY_OPTIONS_TRANSLATED, STATUS_OPTIONS }}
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

