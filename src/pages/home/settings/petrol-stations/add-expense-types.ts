

export type VehicleOption = {
    id: number
    truck_number: string
    fuel: "methane" | "diesel" | string
}

// Garaj yuritmaydigan firma mashinasi: faqat raqami saqlanadi.
export type OtherVehicleOption = {
    id: number
    number: string
    fuel: "methane" | "diesel" | string
}

export type TripOption = {
    id: number
    start?: string | null | undefined
    driver_name?: string | null | undefined
}

export type OrderOption = {
    id: number
    loading_name?: string | null | undefined
    unloading_name?: string | null | undefined
}

// Har bir mashinaning yagona `fuel` turi bor — shu qiymatga qarab o'lchov birligi
// aniqlanadi, hech qachon hardcoded "litr" ishlatilmaydi.

export type FormValues = {
    vehicle: number | ""
    other_vehicle: number | ""
    amount: string | number | ""
    quantity: string | number | ""
    comment: string
    trip: number | ""
    order: number | ""
    receipt: File | null
    paid_at: string | null
}

export const LAST_KEY = (id: number) => `petrol-last-expense-${id}`
