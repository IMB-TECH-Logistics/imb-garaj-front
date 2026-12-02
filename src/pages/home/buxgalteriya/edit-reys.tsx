import { FormCheckbox } from "@/components/form/checkbox"
import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import { Button } from "@/components/ui/button"
import {
    COMMON_DIRECTIONS,
    MANAGERS_ORDERS,
    MANAGERS_RUNS,
    SETTINGS_SELECTABLE_CLIENT,
    VEHICLES,
    SETTINGS_SELECTABLE_REGION,
    SETTINGS_SELECTABLE_CARGO_TYPE,
} from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useMemo, useRef } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { ReysOrder } from "./cols"
import TushumList from "./tushum-list"
import { useTranslation } from "react-i18next"
import type { ListResponse } from '@/types/others'

type Option = { id: number; name: string }

type Direction = {
    id: number
    load: number
    load_name: string
    unload: number
    unload_name: string
    cargo_type: number
    cargo_type_name: string
}

type Vehicle = {
    id: number
    truck_number: string
    truck_type_name: string
}

type Client = { id: number; name: string }

type ReysFormValues = {
    client: number | null
    loading: number | null
    unloading: number | null
    cargo_type: number | null
    vehicle: number | null
    date: string
    direction: number | null
    status: string | null
    type: number | null
    out_of_contract: boolean
}

const ORDER_STATUS_OPTIONS: { id: string; labelKey: string }[] = [
    { id: "-1", labelKey: "status.draft" },
    { id: "0", labelKey: "status.pending" },
    { id: "1", labelKey: "status.started" },
    { id: "5", labelKey: "status.loading_status" },
    { id: "6", labelKey: "status.on_road" },
    { id: "7", labelKey: "status.unloading_status" },
    { id: "2", labelKey: "fin.edit_reys.status_finished" },
    { id: "3", labelKey: "status.cancelled" },
]

const ORDER_TYPE_OPTIONS: { id: number; labelKey: string }[] = [
    { id: 1, labelKey: "status.loaded" },
    { id: 2, labelKey: "status.empty" },
]


const withCurrent = (
    options: { id: number; name: string }[],
    id: number | null | undefined,
    name: string | null | undefined,
    deletedLabel: string,
) =>
    id && !options.some((option) => option.id === id) ?
        [...options, { id, name: `${name ?? id} (${deletedLabel})` }]
    :   options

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
            direction: (current as any)?.direction ?? null,
            status: current?.status != null ? String(current.status) : null,
            type: current?.type ?? null,
            out_of_contract: (current as any)?.out_of_contract ?? false,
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

    const { data: directionsResponse } = useGet<ListResponse<Direction>>(
        COMMON_DIRECTIONS,
        { params: { page_size: 10000 } },
    )

    const { data: clientsData } = useGet<Client[]>(SETTINGS_SELECTABLE_CLIENT, {
        params: { model_name: "client" },
    })

    const { data: vehiclesData } = useGet<ListResponse<Vehicle>>(VEHICLES, {
        params: { page_size: 10000 },
    })

    const directions = useMemo(
        () => directionsResponse?.results ?? [],
        [directionsResponse],
    )

    const directionOptions = useMemo(
        () =>
            directions.map((d) => ({
                id: d.id,
                name: `${d.load_name} → ${d.unload_name} (${d.cargo_type_name})`,
            })),
        [directions],
    )

    const { data: regionsData } = useGet<{ id: number; name: string }[]>(
        SETTINGS_SELECTABLE_REGION,
    )

    const { data: cargoTypesReference } = useGet<{ id: number; name: string }[]>(
        SETTINGS_SELECTABLE_CARGO_TYPE,
        { params: { model_name: "cargo-type" } },
    )

    const loadsData = useMemo(
        () => withCurrent(regionsData ?? [], current?.loading, current?.loading_name, t("fin.edit_reys.deleted_suffix")),
        [regionsData, current?.loading, current?.loading_name, t],
    )

    const unloadsData = useMemo(
        () => withCurrent(regionsData ?? [], current?.unloading, current?.unloading_name, t("fin.edit_reys.deleted_suffix")),
        [regionsData, current?.unloading, current?.unloading_name, t],
    )

    const cargoTypesData = useMemo(
        () =>
            withCurrent(
                cargoTypesReference ?? [],
                current?.cargo_type,
                current?.cargo_type_name,
                t("fin.edit_reys.deleted_suffix"),
            ),
        [cargoTypesReference, current?.cargo_type, current?.cargo_type_name, t],
    )

    const vehicleOptions = useMemo(
        () =>
            (vehiclesData?.results ?? []).map((v) => ({
                id: v.id,
                label:
                    v.truck_type_name ?
                        `${v.truck_number} — ${v.truck_type_name}`
                    :   v.truck_number,
            })),
        [vehiclesData],
    )

    const vehiclePrefilledRef = useRef(false)
    useEffect(() => {
        if (vehiclePrefilledRef.current) return
        const list = vehiclesData?.results
        if (!list?.length) return
        if (current?.truck_number) {
            const match = list.find(
                (v) => v.truck_number === current.truck_number,
            )
            if (match) setValue("vehicle", match.id)
        }
        vehiclePrefilledRef.current = true
    }, [vehiclesData, current?.truck_number, setValue])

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
            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormCombobox
                        isClearIcon={false}
                        label={t("form.company_name")}
                        name="client"
                        control={control}
                        addButtonProps={{ disabled: logisticsLocked("client") }}
                        options={clientsData ?? []}
                        valueKey="id"
                        labelKey="name"
                        placeholder={t("form.company_name")}
                    />

                    <FormDatePicker
                        fullWidth
                        label={t("form.date")}
                        control={control}
                        name="date"
                        placeholder={t("form.select_date")}
                        className="w-full"
                        disabled={isLogisticsOrder}
                    />
                </div>
            </section>

            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormCombobox
                        isClearIcon={false}
                        label={t("form.loading_location")}
                        name="loading"
                        control={control}
                        addButtonProps={{ disabled: logisticsLocked("loading") }}
                        options={loadsData}
                        valueKey="id"
                        labelKey="name"
                        placeholder={t("form.loading_location")}
                    />

                    <FormCombobox
                        isClearIcon={false}
                        label={t("form.unloading_location")}
                        name="unloading"
                        control={control}
                        addButtonProps={{ disabled: logisticsLocked("unloading") }}
                        options={unloadsData}
                        valueKey="id"
                        labelKey="name"
                        placeholder={t("form.unloading_location")}
                    />
                </div>
            </section>

            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormCombobox
                        isClearIcon={false}
                        label={t("form.cargo_type")}
                        name="cargo_type"
                        control={control}
                        addButtonProps={{ disabled: logisticsLocked("cargo_type") }}
                        options={cargoTypesData}
                        valueKey="id"
                        labelKey="name"
                        placeholder={t("form.cargo_type")}
                    />

                    <FormCombobox
                        isClearIcon={false}
                        label={t("form.trip_type")}
                        name="type"
                        control={control}
                        addButtonProps={{ disabled: isLogisticsOrder }}
                        options={typeOptions}
                        valueKey="id"
                        labelKey="name"
                        placeholder={t("form.trip_type")}
                    />

                    <FormCombobox
                        isClearIcon={false}
                        label={t("form.truck")}
                        name="vehicle"
                        control={control}
                        options={vehicleOptions}
                        valueKey="id"
                        labelKey="label"
                        placeholder={t("form.truck")}
                    />

                    <FormCombobox
                        isClearIcon={false}
                        label={t("table.status")}
                        name="status"
                        control={control}
                        addButtonProps={{ disabled: isLogisticsOrder }}
                        options={statusOptions}
                        valueKey="id"
                        labelKey="name"
                        placeholder={t("table.status")}
                    />

                    <div className="md:col-span-2">
                        <FormCheckbox
                            control={control}
                            name="out_of_contract"
                            label={t("form.out_of_contract")}
                        />
                    </div>
                </div>
            </section>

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

export default EditReysModal
