import { DataTable } from "@/components/ui/datatable"
import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import {
    VEHICLE_DOCUMENT_ALERTS,
    VEHICLE_DOCUMENTS,
    VEHICLE_DOCUMENTS_DRIVERS,
    VEHICLE_DOCUMENTS_TRUCKS,
} from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useDocumentAlerts } from "@/hooks/use-document-alerts"
import { useGet } from "@/hooks/useGet"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import AddDocumentModal from "./add-document"
import AddVehicleDocumentsModal from "./add-vehicle-documents"
import DeleteVehicleDocumentsModal from "./delete-vehicle-documents"
import {
    useColumnsDriverDocuments,
    useColumnsVehicleDocuments,
} from "./documents-cols"
import { DocumentsHead } from "./documents-head"
import { DocumentsTabs } from "./documents-tabs"
import { useDocumentsActions } from "./use-documents-actions"
import {
    DocTab,
    DriverDocumentsRow,
    VehicleDocumentsRow,
} from "./types"
import type { ListResponse } from '@/types/others'
import type { ParsedUrlSearch } from "@/lib/router-search"

const DocumentsPage = () => {
    const { t } = useTranslation()
    const hasControl = useHasAction("settings_documents_control")
    const search = useSearch({ strict: false }) as ParsedUrlSearch
    const navigate = useNavigate()
    const tab: DocTab = search.tab === "vehicles" ? "vehicles" : "drivers"
    const onlyAlerts = search.doc_alert === "1" || search.doc_alert === 1
    const { data: alerts } = useDocumentAlerts()

    const params = {
        search: search.documents_search,
        page: search.page,
        page_size: search.page_size,
        alert: onlyAlerts ? 1 : undefined,
        ordering: search.ordering,
    }
    const { data: driversData, isLoading: isLoadingDrivers } = useGet<
        ListResponse<DriverDocumentsRow>
    >(VEHICLE_DOCUMENTS_DRIVERS, { params, enabled: tab === "drivers" })
    const { data: trucksData, isLoading: isLoadingTrucks } = useGet<
        ListResponse<VehicleDocumentsRow>
    >(VEHICLE_DOCUMENTS_TRUCKS, { params, enabled: tab === "vehicles" })
    const data = tab === "drivers" ? driversData : trucksData
    const isLoading = tab === "drivers" ? isLoadingDrivers : isLoadingTrucks


    const {
        item, getData, openDriverDoc, deleteDriverDoc,
        addVehicleDocs, editVehicleDocs, deleteVehicleDocs,
    } = useDocumentsActions()

    const driverColumns = useColumnsDriverDocuments(
        hasControl,
        openDriverDoc,
        deleteDriverDoc,
    )
    const vehicleColumns = useColumnsVehicleDocuments(
        hasControl,
        editVehicleDocs,
        deleteVehicleDocs,
    )

    const toggleAlerts = () =>
        navigate({
            search: {
                ...search,
                doc_alert: onlyAlerts ? undefined : "1",
                page: undefined,
            } as never,
        })

    const modalTitle =
        item?.owner_name ?
            `${item.owner_name} — ${t(`documents_page.${item.doc_type}`)}`
        :   t("documents_page.add_title")

    const vehicleRow = getData<VehicleDocumentsRow>(VEHICLE_DOCUMENTS_TRUCKS)
    const vehicleModalTitle =
        vehicleRow?.truck_number ?
            `${vehicleRow.truck_number} — ${t("documents_page.documents_title")}`
        :   t("documents_page.add_title")

    const head = (
        <DocumentsHead
            hasControl={hasControl}
            tab={tab}
            onAdd={addVehicleDocs}
            count={data?.count}
            onlyAlerts={onlyAlerts}
            onToggleAlerts={toggleAlerts}
        />
    )

    const paginationProps = {
        totalPages: data?.total_pages,
        paramName: "page",
        pageSizeParamName: "page_size",
    }

    return (
        <>
            <DocumentsTabs alerts={alerts} />
            {tab === "drivers" ?
                <DataTable
                    loading={isLoading}
                    columns={driverColumns}
                    data={driversData?.results}
                    manualSorting
                    numeration
                    paginationProps={paginationProps}
                    head={head}
                />
            :   <DataTable
                    loading={isLoading}
                    columns={vehicleColumns}
                    data={trucksData?.results}
                    manualSorting
                    numeration
                    paginationProps={paginationProps}
                    head={head}
                />
            }

            <DeleteModal
                path={VEHICLE_DOCUMENTS}
                id={item?.id}
                refetchKeys={[
                    VEHICLE_DOCUMENTS_DRIVERS,
                    VEHICLE_DOCUMENTS_TRUCKS,
                    VEHICLE_DOCUMENT_ALERTS,
                ]}
                name={
                    item?.id && item.owner_name ?
                        `«${item.owner_name} — ${t(`documents_page.${item.doc_type}`)}» `
                    :   ""
                }
            />

            <Modal
                title={vehicleModalTitle}
                modalKey="vehicle-docs"
                size="max-w-2xl"
            >
                <AddVehicleDocumentsModal />
            </Modal>
            <DeleteVehicleDocumentsModal />

            <Modal title={modalTitle} modalKey="create" size="max-w-2xl">
                <AddDocumentModal />
            </Modal>
        </>
    )
}

export default DocumentsPage
