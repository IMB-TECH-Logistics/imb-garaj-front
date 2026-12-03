import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { Card, CardContent } from "@/components/ui/card"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { useQueryClient } from "@tanstack/react-query"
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
    refreshKontragent,
    usd,
} from "./rent-common"
import { RentCardHeader } from "./rent-card-header"
import { RentCardRow } from "./rent-card-row"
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
                <RentCardHeader
                    canEdit={canEdit}
                    share={share}
                    savedShare={row.dividend_share}
                    saving={savingShare}
                    onShare={setShare}
                    onSave={() => saveShare(kontragentUrl(row.id), { dividend_share: num(share) })}
                    onAdd={openAdd}
                />

                <div className="rounded-md border divide-y">
                    {rents.length === 0 && (
                        <p className="px-3 py-2 text-sm text-muted-foreground">
                            {t("fin_report.rent_card.empty")}
                        </p>
                    )}
                    {rents.map((r) => (
                        <RentCardRow
                            key={r.id}
                            rent={r}
                            canEdit={canEdit}
                            onEdit={(rent) => {
                                setPriceRent(rent)
                                openPrice()
                            }}
                            onDelete={(rent) => {
                                setToDelete(rent)
                                openDelete()
                            }}
                        />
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
