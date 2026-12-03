import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePost } from "@/hooks/usePost"
import { useQueryClient } from "@tanstack/react-query"
import { useMemo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { rentAddSchema } from "@/lib/form-schemas/r10b"
import { useForm, type Resolver } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { num, onApiError } from "./api"
import { PriceFields } from "./rent-price-fields"
import { RENT_ADD, VEHICLE_RENTS, refreshKontragent } from "./rent-common"

type VehicleOption = { id: number; truck_number: string }

type RentAddValues = {
        vehicle: number | ""
        part: "head" | "trailer"
        monthly_usd: number | ""
        vat_percent: number | ""
        since: string
        price_usd: number | ""
        price_rate: number | ""
    }

export const AddRentForm = ({ kontragentId }: { kontragentId: number }) => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const { closeModal } = useModal(RENT_ADD)
    const { data: vehiclesData, isLoading } = useGet<
        { results: VehicleOption[] } | VehicleOption[]
    >("vehicles", { params: { page_size: 10000 } })
    const vehicles = useMemo(
        () =>
            Array.isArray(vehiclesData) ? vehiclesData : (
                (vehiclesData?.results ?? [])
            ),
        [vehiclesData],
    )
    const form = useForm<RentAddValues>({
        resolver: zodResolver(useMemo(() => rentAddSchema(t), [t])) as unknown as Resolver<RentAddValues>,
        defaultValues: {
            vehicle: "",
            part: "head",
            monthly_usd: "",
            vat_percent: 12,
            since: "",
            price_usd: "",
            price_rate: "",
        },
    })
    const { mutate: add, isPending } = usePost({
        onSuccess: () => {
            toast.success(t("messages.success_add"))
            form.reset()
            closeModal()
            refreshKontragent(qc)
        },
        onError: onApiError(t("messages.error")),
    })
    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={form.handleSubmit((v) =>
                add(VEHICLE_RENTS, {
                    vehicle: Number(v.vehicle),
                    part: v.part,
                    kontragent: kontragentId,
                    monthly_usd: num(v.monthly_usd),
                    vat_percent: num(v.vat_percent),
                    since: v.since || null,
                    price_usd: num(v.price_usd),
                    price_rate: v.price_rate === "" ? null : num(v.price_rate),
                }),
            )}
        >
            <FormCombobox
                required
                control={form.control}
                name="vehicle"
                label={t("fin_report.vehicle")}
                options={vehicles.map((v) => ({
                    id: v.id,
                    name: v.truck_number,
                }))}
                isLoading={isLoading}
                valueKey="id"
                labelKey="name"
            />
            <FormCombobox
                required
                isSearch={false}
                isClearIcon={false}
                control={form.control}
                name="part"
                label={t("fin_report.rent_card.part")}
                options={[
                    { id: "head", name: t("fin_report.part.head") },
                    { id: "trailer", name: t("fin_report.part.trailer") },
                ]}
                valueKey="id"
                labelKey="name"
            />
            <FormNumberInput
                required
                control={form.control}
                name="monthly_usd"
                label={t("fin_report.rent_card.monthly_usd")}
                thousandSeparator=" "
                decimalScale={0}
                allowNegative={false}
                registerOptions={{
                    validate: (v: unknown) =>
                        Number(v) > 0 || t("investors.errors.gt_zero"),
                }}
            />
            <div className="flex flex-col gap-3">
                <FormNumberInput
                    control={form.control}
                    name="vat_percent"
                    label={t("fin_report.rent_card.vat_percent")}
                    decimalScale={2}
                    allowNegative={false}
                />
                <FormDatePicker
                    control={form.control}
                    name="since"
                    label={t("fin_report.rent_card.since")}
                />
            </div>
            <PriceFields control={form.control} />
            <div className="flex justify-end gap-2 pt-1">
                <Button
                    type="button"
                    variant="outline"
                    className="min-w-28"
                    onClick={closeModal}
                >
                    {t("actions.cancel")}
                </Button>
                <Button type="submit" className="min-w-32" loading={isPending}>
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}
