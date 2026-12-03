











export type Status = {
    must_check: boolean
    agent: null | number
    card: number
    cash: number
    code: string
    comment: string
    company_code: number
    departure_point: string
    destination: string
    dispatcher_name: string
    full_name: string
    id: number
    phone_number: string
    status: string
    summa_perechisleniya: number
    trailer_type: string
    truck_id: string
    wanted_date: string
    time: {
        to_factory_time: string
        loading_time: string
        getting_location_time: string
    }
    manager_comment: string
    ttn_document_url: string
    is_commented?: boolean | undefined
    by_card: number
    is_paid: {
        cash: boolean
        card: boolean
        summa_perechisleniya: boolean
    }
    prastoy_applications: {
        amount: number
        status: "waiting" | "approved" | "canceled"
    }[]
    dispatcher?: {
        id: number
        first_name: string
        last_name: string
    } | undefined
    is_rental: boolean
    exist_images: boolean
    agent_checked_status: "new" | "waiting" | "approved" | "None"
    departure_point_f: number
    dispatcher_status: string
    contact_id: number
}















export type TruckType = {
    id: number
    name: string
    truck_type_name:string
}




