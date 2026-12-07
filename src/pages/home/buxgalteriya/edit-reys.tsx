import { Button } from "@/components/ui/button"
import { MANAGERS_ORDERS, MANAGERS_RUNS, MANAGERS_TRIPS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { reysDateOutOfRange, formatRangeDay } from "@/lib/reys-date-range"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { useMemo } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { ReysOrder } from "./cols"
import TushumList from "./tushum-list"
import { useTranslation } from "react-i18next"
import { ReysFormValues, ORDER_STATUS_OPTIONS, ORDER_TYPE_OPTIONS } from "./edit-reys-parts"
import { useEditReysLookups } from "./edit-reys-lookups"
import { ClientDateSection, PlacesSection, CargoSection } from "./edit-reys-sections"

const EditReysModal = () => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { closeModal } = useModal("edit-reys")
    const { getData, clearKey } = useGlobalStore()
    const current = getData<ReysOrder>(MANAGERS_RUNS)
    const statusOptions = useMemo(
        () => ORDER_STATUS_OPTIONS.map((o) => ({ id: o.id, name: t(o.labelKey) })),
        [t],
    )
    const typeOptions = useMemo(
        () => ORDER_TYPE_OPTIONS.map((o) => ({ id: o.id, name: t(o.labelKey) })),
        [t],
    )

    const form = useForm<ReysFormValues>({
        defaultValues: {
            client: current?.client ?? null,
            loading: current?.loading ?? null,
            unloading: current?.unloading ?? null,
            cargo_type: current?.cargo_type ?? null,
            vehicle: null,
            date: current?.date ?? "",
            direction: (current as ReysExtra | undefined)?.direction ?? null,
            status: current?.status != null ? String(current.status) : null,
            type: current?.type ?? null,
            out_of_contract: (current as ReysExtra | undefined)?.out_of_contract ?? false,
        },
    })

    const { handleSubmit, control, setValue } = form

    // S-06-03: integratsiyadan (logistikadan) kelgan buyurtma ma'lumotlari tahrirlanmaydi.
    const externalId = String(current?.external_id ?? "").trim()
    const isLogisticsOrder =
        !!current?.id && !!externalId && !externalId.startsWith("garaj:")
    const logisticsLocked = (
        field: "client" | "loading" | "unloading" | "cargo_type",
    ) => {
        const value = current?.[field]
        return isLogisticsOrder && value != null && (value as unknown) !== ""
    }
    // G-66: sana tanlagichda aylanma oralig'idan tashqari kunlar o'chiriladi
    const { data: tripData } = useGet<{ start?: string | null | undefined; end?: string | null | undefined }>(
        `${MANAGERS_TRIPS}/${current?.trip}`,
        { enabled: !!current?.trip },
    )
    const tripRange = useMemo(() => ({ start: tripData?.start, end: tripData?.end }), [tripData?.start, tripData?.end])
    const { clientsData, loadsData, unloadsData, cargoTypesData, vehicleOptions } =
        useEditReysLookups(current, setValue, t)

    const onSuccess = () => {
        toast.success(t("messages.success_edit"))
        clearKey(MANAGERS_RUNS)
        closeModal()
        queryClient.refetchQueries({ queryKey: [MANAGERS_RUNS] })
    }

    const { mutate, isPending } = usePatch({ onSuccess })

    const onSubmit = (values: ReysFormValues) => {
        if (!current?.id) {
            toast.error(t("page.order_id_not_found"))
            return
        }

        // G-66: sana o'zgargan bo'lsa aylanma oralig'iga mos bo'lishi shart (backend ham rad etadi)
        const outOfRange =
            !isLogisticsOrder && values.date !== current.date ? reysDateOutOfRange(values.date, tripRange) : null
        if (outOfRange) {
            toast.error(
                outOfRange === "before"
                    ? t("trips.create_reys.date_before_trip", { date: formatRangeDay(tripRange.start!) })
                    : t("trips.create_reys.date_after_trip", { date: formatRangeDay(tripRange.end!) }),
            )
            return
        }

        const payload: Record<string, unknown> = {}
        if (values.client !== null) payload.client = values.client
        if (values.loading !== null) payload.loading = values.loading
        if (values.unloading !== null) payload.unloading = values.unloading
        if (values.cargo_type !== null) payload.cargo_type = values.cargo_type
        if (values.direction !== null) payload.direction = values.direction
        if (values.status !== null) payload.status = Number(values.status)
        if (values.type !== null) payload.type = values.type
        if (values.date) payload.date = values.date
        payload.out_of_contract = values.out_of_contract

        mutate(`${MANAGERS_ORDERS}/${current.id}`, payload)
    }

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
            <ClientDateSection control={control} t={t} clientsData={clientsData} logisticsLocked={logisticsLocked} isLogisticsOrder={isLogisticsOrder} tripRange={tripRange} />

            <PlacesSection control={control} t={t} loadsData={loadsData} unloadsData={unloadsData} logisticsLocked={logisticsLocked} />

            <CargoSection control={control} t={t} cargoTypesData={cargoTypesData} typeOptions={typeOptions} vehicleOptions={vehicleOptions} statusOptions={statusOptions} logisticsLocked={logisticsLocked} isLogisticsOrder={isLogisticsOrder} />

            {current?.id ?
                <TushumList orderId={current.id} />
            :   null}
            <div className="md:col-span-2 flex justify-end pt-2">
                <Button type="submit" loading={isPending} className="min-w-36">
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}

/** Fields the backend returns but ReysOrder does not declare. */
type ReysExtra = { direction?: number | null | undefined; out_of_contract?: boolean | undefined }

export default EditReysModal
