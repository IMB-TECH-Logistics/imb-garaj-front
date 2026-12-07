import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { MANAGERS_ORDERS } from "@/constants/api-endpoints"
import { useTranslation } from "react-i18next"
import type { ManagerOrders } from "@/types/managers"
import AddTripOrders from "./create-reys"
import ApproveTripModal from "./approve-trip-modal"
import EmptyLegPayModal, { type EmptyLeg } from "./empty-leg-pay-modal"
import ExtraPayModal, { type ExtraPayTarget } from "./extra-pay-modal"
import MoveTripModal from "./move-trip-modal"
import { GpsMarkModal } from "./gps-mark-modal"
import { GpsRebuildModal, LogisticsImportModal } from "./reys-order-tools"
import { ReysPreviewDialog } from "./reys-preview-dialog"

export function ReysModals({ currentId, approveOrder, moveOrder, markOrder, vehicle, tripId, payLeg, extraPay, previewImages, previewIndex, setPreviewIndex }: {
    currentId: number | undefined
    approveOrder: ManagerOrders | null
    moveOrder: ManagerOrders | null
    markOrder: ManagerOrders | null
    vehicle: number | undefined
    tripId: string | undefined
    payLeg: EmptyLeg | null
    extraPay: ExtraPayTarget | null
    previewImages: { id: number; image: string }[]
    previewIndex: number | null
    setPreviewIndex: (i: number | null) => void
}) {
    const { t } = useTranslation()
    return (
        <>
            <Modal
                modalKey={MANAGERS_ORDERS}
                title={currentId ? t("trips.reys_page.edit_trip") : t("trips.reys_page.add_trip")}
            >
                <AddTripOrders />
            </Modal>

            <ApproveTripModal order={approveOrder} />
            <MoveTripModal order={moveOrder} vehicle={vehicle} />

            <GpsRebuildModal tripId={tripId} />
            <GpsMarkModal order={markOrder} />
            <LogisticsImportModal tripId={tripId} />
            <EmptyLegPayModal leg={payLeg} />
            <ExtraPayModal target={extraPay} />

            <DeleteModal
                path={MANAGERS_ORDERS}
                modalKey={`${MANAGERS_ORDERS}-delete`}
                id={currentId}
            />

            <ReysPreviewDialog previewImages={previewImages} previewIndex={previewIndex} setPreviewIndex={setPreviewIndex} />
        </>
    )
}
