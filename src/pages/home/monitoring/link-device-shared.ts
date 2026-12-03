

export const LINK_MODAL = "gps-link"
export const ADD_DEVICE_MODAL = "gps-add-device"
export const PAGE_SIZE = 50

export type VehicleOption = {
    id: number
    truck_number: string
    gps_imei: string
}

export type DeviceOption = {
    imei: string
    name: string
    vehicle: number | null
    vehicle_number: string | null
}

export type LinkForm = {
    vehicle: number | null
    imei: string | null
}

export type LinkPreset = { id: number; truck_number: string } | null

export type DeviceForm = {
    imei: string
    name: string
}
