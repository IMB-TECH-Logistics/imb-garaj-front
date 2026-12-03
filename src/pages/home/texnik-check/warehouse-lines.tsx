import { Button } from "@/components/ui/button"
import { TECH_BASE, WAREHOUSE_PRODUCTS } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useQueryClient } from "@tanstack/react-query"
import { Plus } from "lucide-react"
import { useMemo } from "react"
import type { UseFormReturn } from "react-hook-form"
import { useFieldArray, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"
import type { VehicleExpenseRow } from "./cols"
import type { Passport } from "../texnik-baza/types"
import { positionsOf } from "../texnik-baza/utils"
import { usePositionLabel } from "../texnik-baza/tire-schema"
import type { ExpenseForm, SerialProduct } from "./types"
import type { LineCheckResult } from "./use-line-check"
import { buildProducts } from "./warehouse-lines-parts"
import { WarehouseLineRow } from "./warehouse-lines-row"

import { LinesHeader } from "./warehouse-lines-extra"
import type { ListResponse } from '@/types/others'

type Props = {
    form: UseFormReturn<ExpenseForm>
    current: VehicleExpenseRow | null
    check: LineCheckResult
}

const WarehouseLines = ({ form, current, check }: Props) => {
    const { t } = useTranslation()
    useQueryClient()
    const { control } = form
    const { fields, append, remove, update } = useFieldArray({
        control,
        name: "items",
    })
    const lines = useWatch({ control, name: "items" })
    const vehicleId = useWatch({ control, name: "vehicle" })
    const canSeeBase = useHasAction("tech_base_view")

    const { data: passport } = useGet<Passport>(`${TECH_BASE}/${vehicleId}`, {
        enabled: canSeeBase && !!vehicleId,
        options: { retry: false, meta: { skipGlobalError: true } },
    })
    const axles = passport?.axles ?? []
    const positionLabel = usePositionLabel(axles)
    const positionOptions = positionsOf(axles).map((code) => ({
        value: code,
        label: positionLabel(code),
    }))

    const { data } = useGet<ListResponse<SerialProduct>>(WAREHOUSE_PRODUCTS, {
        params: { in_stock: 1, page_size: 10000 },
    })

    const products = useMemo(() => buildProducts(data?.results, current), [data, current])

    const changeProduct = (index: number, value: unknown) => {
        const next = value ? Number(value) : null
        if (next === lines[index]?.product) return
        update(index, {
            product: next,
            lot: null,
            quantity:
                products.find((p) => p.id === next)?.is_serialized ?
                    "1"
                :   (lines[index]?.quantity ?? ""),
            odometer: "",
            position: "",
        })
    }

    const changeLot = (index: number, value: unknown) => {
        update(index, {
            ...lines[index]!,
            lot: value ? Number(value) : null,
        })
    }

    return (
        <fieldset className="flex flex-col w-full col-span-2">
            <div className="flex items-center justify-between gap-2 flex-wrap pb-1.5">
                <span className="font-medium select-none text-sm">
                    {t("wh.tech.block")}
                </span>
                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        size="sm"
                        icon={<Plus size={16} />}
                        onClick={() =>
                            append({
                                product: null,
                                lot: null,
                                quantity: "",
                                odometer: "",
                                position: "",
                                                })
                        }
                    >
                        {t("wh.tech.add_product")}
                    </Button>
                </div>
            </div>

            <div className="rounded-lg bg-muted/60 p-3 text-sm flex flex-col gap-3">
                {fields.length ?
                    <>
                        <LinesHeader showFactory={lines.some((l) => !check.isAuto(l))} />
                        {fields.map((field, index) => {
                            const line = lines[index]
                            if (!line) return null
                            return (
                                <WarehouseLineRow
                                    key={field.id}
                                    index={index}
                                    line={line}
                                    lines={lines}
                                    check={check}
                                    products={products}
                                    positionOptions={positionOptions}
                                    control={control}
                                    changeProduct={changeProduct}
                                    changeLot={changeLot}
                                    update={update}
                                    remove={remove}
                                />
                            )
                        })}
                    </>
                :   <div className="text-muted-foreground text-center py-2">
                        {t("wh.receipt.no_lines")}
                    </div>
                }
            </div>
        </fieldset>
    )
}

export default WarehouseLines
