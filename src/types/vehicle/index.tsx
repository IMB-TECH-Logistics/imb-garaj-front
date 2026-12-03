
export type VehicleRoleType = {
    id: number
    name: string
    type: string
    owner:number
    flow_type?: number | undefined
    report_line?: string | undefined
    for_trailer?: boolean | undefined
}


export type VehicleDetailType = {
    trailer_capacity_tons?: number | null | undefined
    id: number
    note?: string | undefined
    trailer_note?: string | undefined
    driver_name: string
    trailer_type_name: string
    truck_type_name: string
    truck_model_name?: string | null | undefined
    created: string
    updated: string
    truck_number: string
    truck_passport: string
    stir?: string | null | undefined
    trailer_number: string
    fuel: string
    truck_model?: number | null | undefined
    truck_type: number
    trailer_type: number
    driver: number
    owner: number
    year: number
    status: number
    registered_date: string
    consumption: number | null
    truck_front: string | File | null
    truck_back: string | File | null
    license_front: string | File | null
    license_back: string | File | null
    trailer_front: string | File | null
    trailer_back: string | File | null
}
