import { VEHICLE_DOCUMENTS, VEHICLE_DOCUMENTS_TRUCKS } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useCallback } from "react"
import type { DriverDocumentsRow, VehicleDocumentsRow, VehicleDocumentType } from "./types"

export const useDocumentsActions = () => {
    const { getData, setData, clearKey } = useGlobalStore()
    const item = getData<VehicleDocumentType & { owner_name?: string | undefined }>(
        VEHICLE_DOCUMENTS,
    )

    const { openModal: openCreateModal } = useModal("create")
    const { openModal: openDeleteModal } = useModal("delete")

    const openDriverDoc = useCallback(
        (row: DriverDocumentsRow) => {
            setData(VEHICLE_DOCUMENTS, {
                ...(row.documents.driver_license ?? {}),
                driver: row.id,
                owner_name: row.full_name,
                doc_type: "driver_license",
            })
            openCreateModal()
        },
        [setData, openCreateModal],
    )

    const deleteDriverDoc = useCallback(
        (row: DriverDocumentsRow) => {
            setData(VEHICLE_DOCUMENTS, {
                ...(row.documents.driver_license ?? {}),
                driver: row.id,
                owner_name: row.full_name,
                doc_type: "driver_license",
            })
            openDeleteModal()
        },
        [setData, openDeleteModal],
    )

    const { openModal: openVehicleDocsModal } = useModal("vehicle-docs")
    const { openModal: openDeleteVehicleDocsModal } = useModal(
        "delete-vehicle-docs",
    )

    const addVehicleDocs = useCallback(() => {
        clearKey(VEHICLE_DOCUMENTS_TRUCKS)
        openVehicleDocsModal()
    }, [clearKey, openVehicleDocsModal])

    const editVehicleDocs = useCallback(
        (row: VehicleDocumentsRow) => {
            setData(VEHICLE_DOCUMENTS_TRUCKS, row)
            openVehicleDocsModal()
        },
        [setData, openVehicleDocsModal],
    )

    const deleteVehicleDocs = useCallback(
        (row: VehicleDocumentsRow) => {
            setData(VEHICLE_DOCUMENTS_TRUCKS, row)
            openDeleteVehicleDocsModal()
        },
        [setData, openDeleteVehicleDocsModal],
    )

    return {
        item,
        getData,
        openDriverDoc,
        deleteDriverDoc,
        addVehicleDocs,
        editVehicleDocs,
        deleteVehicleDocs,
    }
}
