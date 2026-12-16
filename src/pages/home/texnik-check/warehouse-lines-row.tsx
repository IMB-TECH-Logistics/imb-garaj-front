import { FormNumberInput } from "@/components/form/number-input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Combobox } from "@/components/ui/combobox"
import Select from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { Trash2 } from "lucide-react"
import { Fragment } from "react"
import type { Control } from "react-hook-form"
import { useTranslation } from "react-i18next"
import type { ExpenseForm, LineValues } from "./types"
import type { LineCheckResult } from "./use-line-check"
import { GRID, buildLotOptions, LotOption, ProductOption } from "./warehouse-lines-parts"
import { SerialLotOption, StockErrorRow } from "./warehouse-lines-extra"

type RowProps = {
    index: number
    line: LineValues
    lines: LineValues[]
    check: LineCheckResult
    products: ProductOption[]
    positionOptions: { value: string; label: string }[]
    control: Control<ExpenseForm>
    changeProduct: (index: number, value: unknown) => void
    changeLot: (index: number, value: unknown) => void
    update: (index: number, value: LineValues) => void
    remove: (index: number) => void
}

export const WarehouseLineRow = ({
    index,
    line,
    lines,
    check,
    products,
    positionOptions,
    control,
    changeProduct,
    changeLot,
    update,
    remove,
}: RowProps) => {
    const { t } = useTranslation()
    const c = check.checks[index]
    const product = products.find(
        (p) => p.id === line.product,
    )
    const unit = product?.unit_name ?? ""
    const lots =
        line.product ? check.lotsOf(line.product) : []
    const serialized = !!product?.is_serialized
    const auto = !serialized
    const lotOptions = buildLotOptions(lots, lines, index, serialized, unit, check)

    return (
        <Fragment>
            <div className={GRID}>
                <Combobox
                    options={products}
                    value={line.product}
                    setValue={(v) =>
                        changeProduct(index, v)
                    }
                    label={t("wh.tech.choose_product")}
                    valueKey="id"
                    labelKey="name"
                    isError={c?.product}
                    className={cn(
                        "min-w-0",
                        auto && "sm:col-span-2",
                    )}
                />
                {!auto && <Combobox
                    options={lotOptions}
                    value={line.lot}
                    setValue={(v) =>
                        changeLot(index, v)
                    }
                    label={
                        serialized ?
                            t("texnik.serial.choose_piece")
                        :   t("wh.tech.choose_lot")
                    }
                    contentClassName={
                        serialized ? "min-w-72" : undefined
                    }
                    renderOption={
                        serialized ?
                            (o: LotOption) => <SerialLotOption option={o} />
                        :   undefined
                    }
                    valueKey="id"
                    labelKey="name"
                    disabledKey="disabled"
                    isError={c?.lot}
                    className="min-w-0"
                    addButtonProps={{
                        disabled: !line.product,
                    }}
                />}
                {serialized ?
                    <FormNumberInput
                        key="odometer"
                        hideError
                        control={control}
                        name={`items.${index}.odometer`}
                        allowNegative={false}
                        decimalScale={0}
                        placeholder={t("texnik.serial.odometer")}
                    />
                :   <FormNumberInput
                        key="quantity"
                        hideError
                        control={control}
                        name={`items.${index}.quantity`}
                        allowNegative={false}
                        decimalScale={2}
                        suffix={
                            (unit ? ` ${unit}` : undefined) as string
                        }
                        placeholder="0"
                        className={
                            c?.quantity || c?.stock ?
                                "!border-destructive"
                            :   undefined
                        }
                    />
                }
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0 !text-red-500"
                    title={t("actions.delete")}
                    icon={<Trash2 size={16} />}
                    onClick={() => remove(index)}
                />
            </div>
            {serialized && positionOptions.length > 0 && (
                <div className="-mt-1.5 sm:max-w-sm">
                    <Select
                        value={line.position ?? ""}
                        setValue={(v) =>
                            update(index, {
                                ...lines[index]!,
                                position: v,
                            })
                        }
                        options={positionOptions}
                        label={t("tb.position_optional")}
                    />
                </div>
            )}
            {product?.is_fuel && (
                <div className="-mt-1.5">
                    <Badge>{t("wh.fuel.from_reserve")}</Badge>
                </div>
            )}
            {c?.stock && (
                <StockErrorRow />
            )}
        </Fragment>
    )
}
