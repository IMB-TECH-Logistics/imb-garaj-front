import { FormCombobox } from "@/components/form/combobox"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PETROL_STATIONS_OTHER_VEHICLES } from "@/constants/api-endpoints"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"

import type { Control } from "react-hook-form"
import type { FormValues, OtherVehicleOption } from "./add-expense-types"

// bivariant on purpose: callers pass react-query mutate functions with their own option types
type Fn = { bivarianceHack(url: string, payload?: unknown): void }["bivarianceHack"]

type Props = {
    control: Control<FormValues>
    otherVehicles: OtherVehicleOption[] | undefined
    fuelUnit: (fuel?: string) => string
    isAdding: boolean
    setIsAdding: (v: boolean) => void
    newNumber: string
    setNewNumber: (v: string) => void
    newComment: string
    setNewComment: (v: string) => void
    newFuel: "methane" | "diesel"
    setNewFuel: (v: "methane" | "diesel") => void
    addError: string
    setAddError: (v: string) => void
    editingId: number | null
    setEditingId: (v: number | null) => void
    selectedOtherVehicle: OtherVehicleOption | undefined
    deleteOtherVehicle: Fn
    updateOtherVehicle: Fn
    createOtherVehicle: Fn
    isDeleting: boolean
    isUpdating: boolean
    isCreating: boolean
}

export const OtherVehiclePanel = ({
    control,
    otherVehicles,
    fuelUnit,
    isAdding,
    setIsAdding,
    newNumber,
    setNewNumber,
    newComment,
    setNewComment,
    newFuel,
    setNewFuel,
    addError,
    setAddError,
    editingId,
    setEditingId,
    selectedOtherVehicle,
    deleteOtherVehicle,
    updateOtherVehicle,
    createOtherVehicle,
    isDeleting,
    isUpdating,
    isCreating,
}: Props) => {
    const { t } = useTranslation()
    return (
            <div className="flex flex-col gap-2">
                <FormCombobox
                    required
                    control={control}
                    label={t("form.truck_number")}
                    name="other_vehicle"
                    options={(otherVehicles ?? []).map((v) => ({
                        ...v,
                        label: `${v.number} (${fuelUnit(v.fuel)})`,
                    }))}
                    valueKey="id"
                    labelKey="label"
                    placeholder={t("form.truck_number")}
                />
                {isAdding ?
                    <div className="flex flex-col gap-2 rounded-md border p-3">
                        <Input
                            fullWidth
                            autoFocus
                            placeholder="01 777 AAA"
                            value={newNumber}
                            onChange={(event) => {
                                setNewNumber(event.target.value)
                                setAddError("")
                            }}
                        />
                        <div className="flex flex-col gap-1">
                            <span className="text-sm font-medium">
                                {t("form.fuel_type")}
                            </span>
                            <div className="flex gap-2">
                                {[
                                    { value: "methane", label: t("settings.petrol.fuel_methane") },
                                    { value: "diesel", label: t("settings.petrol.fuel_diesel") },
                                ].map((choice) => (
                                    <button
                                        key={choice.value}
                                        type="button"
                                        onClick={() =>
                                            setNewFuel(
                                                choice.value as
                                                    | "methane"
                                                    | "diesel",
                                            )
                                        }
                                        className={cn(
                                            "px-3 py-1.5 rounded-md text-sm border transition-colors",
                                            newFuel === choice.value
                                                ? "bg-primary text-primary-foreground border-primary"
                                                : "bg-background text-muted-foreground hover:text-foreground",
                                        )}
                                    >
                                        {choice.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <Input
                            fullWidth
                            placeholder={t("form.optional_comment")}
                            value={newComment}
                            onChange={(event) =>
                                setNewComment(event.target.value)
                            }
                        />
                        {!!addError && (
                            <span className="text-destructive text-xs">
                                {addError}
                            </span>
                        )}
                        <div className="flex gap-2 justify-end">
                            {!!editingId && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    loading={isDeleting}
                                    className="text-destructive mr-auto"
                                    onClick={() =>
                                        deleteOtherVehicle(
                                            `${PETROL_STATIONS_OTHER_VEHICLES}/${editingId}`,
                                        )
                                    }
                                >
                                    {t("actions.delete")}
                                </Button>
                            )}
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => {
                                    setIsAdding(false)
                                    setEditingId(null)
                                    setAddError("")
                                }}
                            >
                                {t("actions.cancel")}
                            </Button>
                            <Button
                                type="button"
                                loading={isCreating || isUpdating}
                                disabled={!newNumber.trim()}
                                onClick={() => {
                                    const payload = {
                                        number: newNumber.trim(),
                                        fuel: newFuel,
                                        ...(newComment.trim()
                                            ? { comment: newComment.trim() }
                                            : {}),
                                    }
                                    if (editingId) {
                                        updateOtherVehicle(
                                            `${PETROL_STATIONS_OTHER_VEHICLES}/${editingId}`,
                                            payload,
                                        )
                                    } else {
                                        createOtherVehicle(
                                            PETROL_STATIONS_OTHER_VEHICLES,
                                            payload,
                                        )
                                    }
                                }}
                            >
                                {editingId ? t("actions.save") : t("actions.add")}
                            </Button>
                        </div>
                    </div>
                :   <div className="flex gap-4">
                        <button
                            type="button"
                            onClick={() => {
                                setEditingId(null)
                                setNewNumber("")
                                setNewComment("")
                                setNewFuel("methane")
                                setAddError("")
                                setIsAdding(true)
                            }}
                            className="text-sm text-primary w-max hover:underline"
                        >
                            {t("settings.petrol.add_new_vehicle")}
                        </button>
                        {!!selectedOtherVehicle && (
                            <button
                                type="button"
                                onClick={() => {
                                    setEditingId(selectedOtherVehicle.id)
                                    setNewNumber(selectedOtherVehicle.number)
                                    setNewFuel(
                                        selectedOtherVehicle.fuel === "diesel"
                                            ? "diesel"
                                            : "methane",
                                    )
                                    setNewComment("")
                                    setAddError("")
                                    setIsAdding(true)
                                }}
                                className="text-sm text-muted-foreground w-max hover:underline"
                            >
                                {t("actions.edit")}
                            </button>
                        )}
                    </div>
                }
            </div>
    )
}
