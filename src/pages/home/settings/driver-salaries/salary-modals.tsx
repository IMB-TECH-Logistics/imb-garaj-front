import Modal from "@/components/custom/modal"
import { useTranslation } from "react-i18next"
import BulkSalaryModal from "./bulk-salary-modal"
import { routeLabel, type ViloyatTariffRow } from "./cols"
import CitiesModal from "./cities-modal"
import EditSalaryModal from "./edit-salary-modal"

type Props = {
    editingRow: ViloyatTariffRow | null
    internalLabel: (name: string) => string
    hasControl: boolean
    selectedRows: ViloyatTariffRow[]
    onApplied: () => void
}

const SalaryModals = ({ editingRow, internalLabel, hasControl, selectedRows, onApplied }: Props) => {
    const { t } = useTranslation()
    return (
        <>
            <Modal
                title={t("page.vt_edit_title")}
                modalKey="edit-salary"
                size="max-w-md"
            >
                {editingRow && (
                    <EditSalaryModal
                        row={editingRow}
                        title={routeLabel(editingRow, internalLabel)}
                    />
                )}
            </Modal>
            <Modal
                title={t("page.vt_cities_title")}
                modalKey="separate-cities"
                size="max-w-lg"
            >
                <CitiesModal canEdit={hasControl} />
            </Modal>
            <Modal
                title={t("actions.give_salary_btn")}
                modalKey="bulk-salary"
                size="max-w-md"
            >
                <BulkSalaryModal
                    selected={selectedRows}
                    onApplied={onApplied}
                />
            </Modal>
        </>
    )
}

export default SalaryModals
