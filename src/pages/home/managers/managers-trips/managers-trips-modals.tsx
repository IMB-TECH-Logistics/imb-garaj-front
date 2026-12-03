import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { MANAGERS_EXPENSES, MANAGERS_TRIPS } from "@/constants/api-endpoints"
import type { TFunction } from "i18next"
import CreateManagerTrips from "./create"
import ExpensesModal, { type ExpensesManager } from "./create-expenses"
import FinishedManagerTrips from "./finished"
import VehicleAlertSettingsContent, { VEHICLE_ALERT_SETTINGS_MODAL } from "./vehicle-alert-settings"
import type { ManagerTrips } from '@/types/managers'

export const ManagersTripsModals = ({ t, item, expenses, finishTab, setFinishTab }: {
    t: TFunction
    item: ManagerTrips | undefined
    expenses: ExpensesManager[] | undefined
    finishTab: "info" | "kassa"
    setFinishTab: (v: "info" | "kassa") => void
}) => (
    <>
            <Modal
                modalKey={MANAGERS_TRIPS}
                title={item?.id ? t("trips.managers_trips.edit_turnover") : t("trips.managers_trips.start_turnover")}
            >
                <CreateManagerTrips />
            </Modal>

            <Modal modalKey={VEHICLE_ALERT_SETTINGS_MODAL} title={t("alerts.vehicle_settings.title")} size="max-w-4xl">
                <VehicleAlertSettingsContent />
            </Modal>

            <Modal modalKey={MANAGERS_EXPENSES} title={t("page.add_expense")}>
                <ExpensesModal expenses={expenses as ExpensesManager[]} />
            </Modal>
            <Modal modalKey={`${MANAGERS_TRIPS}-finished`} title={t("actions.finish")} size={finishTab === "kassa" ? "max-w-4xl" : "max-w-lg"}>
                <FinishedManagerTrips tab={finishTab} onTabChange={setFinishTab} />
            </Modal>
            <DeleteModal
                path={MANAGERS_TRIPS}
                id={item?.id}
                modalKey={`${MANAGERS_TRIPS}-delete`}
            ></DeleteModal>
    </>
)
