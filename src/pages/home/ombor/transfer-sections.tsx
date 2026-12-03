import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import FormTextarea from "@/components/form/textarea"
import { Button } from "@/components/ui/button"
import { formatMoney } from "@/lib/format-money"
import { Package, Plus } from "lucide-react"
import type { FieldArrayWithId, UseFormReturn } from "react-hook-form"
import type { TFunction } from "i18next"
import type { WhOtherStock } from "./types"
import { FormValues, TenantOption, emptyLine, TransferLineCard } from "./transfer-line-card"

type Fields = FieldArrayWithId<FormValues, "lines", "id">[]

export const TransferSourceSection = ({ t, form, tenants, fromTenant, source, fields, stock, append, remove, setServerError }: {
    t: TFunction
    form: UseFormReturn<FormValues>
    tenants: TenantOption[]
    fromTenant: number | undefined
    source: number | ""
    fields: Fields
    stock: WhOtherStock[]
    append: (v: ReturnType<typeof emptyLine>) => void
    remove: (i: number) => void
    setServerError: (v: string) => void
}) => {
    const { control } = form
    return (
        <section className="rounded-lg border bg-muted/20 p-4 flex flex-col gap-4">
                <FormCombobox
                    required
                    name="from_tenant"
                    label={t("wh.transfer.from")}
                    control={control}
                    options={tenants}
                    valueKey="id"
                    labelKey="name"
                    addButtonProps={
                        fromTenant ? { disabled: true } : undefined
                    }
                />
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-medium text-sm">{t("wh.products")}</span>
                    <Button
                        type="button"
                        size="sm"
                        icon={<Plus size={16} />}
                        disabled={!source}
                        onClick={() => {
                            setServerError("")
                            append(emptyLine())
                        }}
                    >
                        {t("wh.receipt.add_manual")}
                    </Button>
                </div>
                <div className="flex flex-col gap-3 max-h-[45vh] overflow-y-auto no-scrollbar-x">
                    {fields.length ?
                        fields.map((field, index) => (
                            <TransferLineCard
                                key={field.id}
                                index={index}
                                form={form}
                                stock={stock}
                                onRemove={() => remove(index)}
                            />
                        ))
                    :   <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
                            <Package size={28} className="text-primary" />
                            <div>{t("wh.receipt.no_lines")}</div>
                        </div>
                    }
                </div>
            </section>
    )
}

export const TransferMetaSection = ({ t, form }: { t: TFunction; form: UseFormReturn<FormValues> }) => {
    const { control } = form
    return (
            <section className="rounded-lg border bg-muted/20 p-4 flex flex-col gap-4">
                <FormDatePicker
                    required
                    fullWidth
                    name="date"
                    label={t("form.date")}
                    control={control}
                />
                <FormTextarea
                    name="comment"
                    label={t("form.comment")}
                    methods={form}
                />
            </section>
    )
}

export const TransferFooter = ({ t, total, error, validationError, isPending }: {
    t: TFunction
    total: number
    error: string
    validationError: string
    isPending: boolean
}) => (
    <>
            <div className="rounded-lg bg-muted/60 p-3 flex items-center justify-between gap-3">
                <div className="font-medium">{t("page.total")}</div>
                <div className="font-medium tabular-nums">
                    {formatMoney(total)} {t("page.som")}
                </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-1">
                {error && (
                    <span className="text-xs text-destructive">{error}</span>
                )}
                <Button
                    type="submit"
                    className="min-w-36"
                    disabled={!!validationError}
                    loading={isPending}
                >
                    {t("wh.transfer.submit")}
                </Button>
            </div>
    </>
)
