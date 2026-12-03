
export type Driver = {
    lat: string
    long: string
    telegram_username: string
    trailer_type: string
    truck_id: string
    user: {
        id: number
        first_name: string
        last_name: string
        username: string
    }
    timestamp: string
}




// DistrictsType

export type DistrictsType = {
    id: number
    name: string
    region: string | number
    created_at: string
}


// Hr











export type CustomersType = {
    id: number
    name: string
    phone_number: string
    code: string
    lat?: number | null | undefined
    lng?: number | null | undefined
    radius_m?: number | null | undefined
    percent?: number | string | null | undefined
    created?: string | undefined
    updated?: string | undefined
    is_deleted?: false | undefined
}

export type UserType = {
    id: number
    password: string
    is_superuser: boolean
    username: string
    first_name: string
    last_name: string
    is_staff: boolean
    is_active: boolean
    role: number
    role_name: string
    inherits_role: boolean
    actions: string[]
}

export type DriversType = {
    id: number
    dismissed_at?: string | null | undefined
    dismiss_comment?: string | undefined
    driver: DriverInfoType
    password: string
    last_login: string
    is_superuser: boolean
    username: string
    first_name: string
    last_name: string
    date_joined: string
    is_staff: boolean
    is_active: boolean
    role: number
}

export type DriverInfoType = {
    passport_serial: string
    pinfl: string
    phone: string
    relative_phone_1?: string | null | undefined
    relative_phone_2?: string | null | undefined
    relative_contact_1?: string | null | undefined
    relative_contact_2?: string | null | undefined
    driver_license: string
    driver_license_date: string
    experience: string
    hired_at?: string | null | undefined
    can_go_abroad?: boolean | undefined
    note?: string | undefined
    photo?: string | null | undefined
    middle_name?: string | undefined
    birth_date?: string | null | undefined
    marital_status?: string | undefined
    address?: string | undefined
    license_issued_date?: string | null | undefined
    license_categories?: string[] | undefined
    has_adr?: boolean | undefined
    has_international?: boolean | undefined
    previous_jobs?: { company: string; position: string; period: string; leave_reason: string }[] | undefined
    vehicle_brands?: string | undefined
    can_repair?: boolean | null | undefined
    ready_for_long_trips?: boolean | null | undefined
    had_accident?: boolean | null | undefined
    accident_note?: string | undefined
    health?: string | undefined
    health_note?: string | undefined
    convicted?: boolean | null | undefined
    convicted_note?: string | undefined
    experience_months?: number | null | undefined
}

// SETTING/LOCATION

// regions

export type RegionsType = {
    id: number
    name: string
    country: number
    parent?: number | string | null | undefined
    parent_name?: string | null | undefined
    viloyat_name?: string | undefined
    children_count?: number | undefined
    lat?: number | null | undefined
    lng?: number | null | undefined
    radius_m?: number | string | null | undefined
    address?: string | null | undefined
    has_location?: boolean | undefined
}

// district


export type DistributorType = {
    id: number
    name: string
    code: string | null
    district_id: number
    district_name: string
    region_id: number
    region_name: string
    lat?: number | null | undefined
    lng?: number | null | undefined
    radius_m?: number | null | undefined
}
