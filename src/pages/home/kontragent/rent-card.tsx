import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { useQueryClient } from "@tanstack/react-query"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Kontragent, kontragentUrl, num, onApiError } from "./api"
import { AddRentForm } from "./rent-add-form"
import {
    RENT_ADD,
    RENT_DELETE,
    RENT_PRICE,
    VEHICLE_RENTS,
    VehicleRent,
    dayLabel,
    refreshKontragent,
    usd,
} from "./rent-common"
import { RentEditForm } from "./rent-edit-form"
import { sumMoneyBy } from "@/lib/money-math"

export { VEHICLE_RENTS }

export const RentCard = ({ row }: { row: Kontragent }) => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const canEdit = useHasAction([
        "kontragent_control",
        "investor_control",
        "fin_report_control",
    ])
    const { data: rents = [] } = useGet<VehicleRent[]>(VEHICLE_RENTS, {
        params: { kontragent: row.id },
    })
    const [share, setShare] = useState(String(num(row.dividend_share)))
    useEffect(
        () => setShare(String(num(row.dividend_share))),
        [row.dividend_share],
    )
    const [toDelete, setToDelete] = useState<VehicleRent | null>(null)
    const [priceRent, setPriceRent] = useState<VehicleRent | null>(null)
    const { openModal: openPrice } = useModal(RENT_PRICE)
    const { openModal: openAdd } = useModal(RENT_ADD)
    const { openModal: openDelete } = useModal(RENT_DELETE)

    const { mutate: saveShare, isPending: savingShare } = usePatch({
        onSuccess: () => {
            toast.success(t("messages.success_edit"))
            refreshKontragent(qc)
        },
        onError: onApiError(t("messages.error")),
    })

    const totalUsd = sumMoneyBy(rents, (r) => num(r.monthly_usd))
    const partLabel = (p: string) => t(`fin_report.part.${p}`)

    return (
        <Card>
            <CardContent className="p-4 flex flex-col gap-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="flex flex-col">
                        <h2 className="text-base font-semibold">
                            {t("fin_report.rent_card.title")}
                        </h2>
                        <span className="text-xs text-muted-foreground">
                            {t("fin_report.rent_card.hint")}
                        </span>
                    </div>
                    <div className="flex items-end gap-2">
                        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                            {t("fin_report.rent_card.dividend_share")}
                            <Input
                                className="w-24 text-right"
                                type="number"
                                min={0}
                                max={100}
                                value={share}
                                disabled={!canEdit}
                                onChange={(e) => setShare(e.target.value)}
                            />
                        </label>
                        {canEdit && num(share) !== num(row.dividend_share) && (
                            <Button
                                size="sm"
                                loading={savingShare}
                                onClick={() =>
                                    saveShare(kontragentUrl(row.id), {
                                        dividend_share: num(share),
                                    })
                                }
                            >
                                {t("actions.save")}
                            </Button>
                        )}
                        {canEdit && (
                            <Button variant="outline" onClick={openAdd}>
                                <Plus className="w-4 h-4" />
                                {t("fin_report.rent_card.add")}
                            </Button>
                        )}
                    </div>
                </div>

                <div className="rounded-md border divide-y">
                    {rents.length === 0 && (
                        <p className="px-3 py-2 text-sm text-muted-foreground">
                            {t("fin_report.rent_card.empty")}
                        </p>
                    )}
                    {rents.map((r) => (
                        <div
                            key={r.id}
                            className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                        >
                            <span>
                                <span className="font-medium">{r.plate}</span>
                                <span className="text-muted-foreground">
                                    {" "}
                                    · {partLabel(r.part)}
                                </span>
                            </span>
                            <span className="flex items-center gap-2">
                                <span className="tabular-nums">
                                    {usd(r.monthly_usd)}
                                    {num(r.vat_percent) ?
                                        ` + ${num(r.vat_percent)}% ${t("fin_report.vat")}`
                                    :   ""}{" "}
                                    / {t("fin_report.rent_card.month")}
                                    {r.since && (
                                        <span className="text-muted-foreground">
                                            {" "}
                                            ·{" "}
                                            {t(
                                                "fin_report.rent_card.since_label",
                                                {
                                                    date: dayLabel(r.since),
                                                },
                                            )}
                                        </span>
                                    )}
                                    {num(r.price_usd) > 0 && (
                                        <span className="text-muted-foreground">
                                            {" "}
                                            ·{" "}
                                            {t(
                                                "fin_report.rent_card.price_label",
                                                { price: usd(r.price_usd) },
                                            )}
                                        </span>
                                    )}
                                </span>
                                {canEdit && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7"
                                        aria-label={t("actions.edit")}
                                        title={t("actions.edit")}
                                        onClick={() => {
                                            setPriceRent(r)
                                            openPrice()
                                        }}
                                    >
                                        <Pencil className="w-3.5 h-3.5" />
                                    </Button>
                                )}
                                {canEdit && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 text-destructive"
                                        aria-label={t("actions.delete")}
                                        onClick={() => {
                                            setToDelete(r)
                                            openDelete()
                                        }}
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                )}
                            </span>
                        </div>
                    ))}
                    {rents.length > 0 && (
                        <div className="flex items-center justify-between gap-3 px-3 py-2 text-sm font-semibold bg-muted/30">
                            <span>{t("fin_report.rent_card.total")}</span>
                            <span className="tabular-nums">
                                {usd(totalUsd)} /{" "}
                                {t("fin_report.rent_card.month")}
                            </span>
                        </div>
                    )}
                </div>

                <Modal
                    title={t("fin_report.rent_card.add_title", {
                        name: row.name,
                    })}
                    modalKey={RENT_ADD}
                    size="max-w-sm"
                >
                    <AddRentForm kontragentId={row.id} />
                </Modal>
                <Modal
                    title={
                        priceRent ?
                            `${priceRent.plate} · ${partLabel(priceRent.part)}`
                        :   ""
                    }
                    modalKey={RENT_PRICE}
                    size="max-w-sm"
                >
                    <RentEditForm
                        rent={priceRent}
                        onDone={() => setPriceRent(null)}
                    />
                </Modal>
                <DeleteModal
                    path={VEHICLE_RENTS}
                    id={toDelete?.id}
                    name={
                        toDelete ?
                            `${toDelete.plate} · ${partLabel(toDelete.part)} · ${usd(toDelete.monthly_usd)}`
                        :   ""
                    }
                    modalKey={RENT_DELETE}
                    disableRefetch
                    onSuccessAction={() => refreshKontragent(qc)}
                />
            </CardContent>
        </Card>
    )
}
